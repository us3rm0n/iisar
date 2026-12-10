import { describe, expect, it } from 'vitest';
import { armarPagina } from './pipeline';
import { equipoFalso, entrada, ficha, producto } from './fakes';
import type { ArmarEvento } from './schema';

async function correr(equipo = equipoFalso(), input = entrada()) {
	const eventos: ArmarEvento[] = [];
	for await (const e of armarPagina(equipo, input)) eventos.push(e);
	const final = eventos.at(-1)!;
	return { eventos, final };
}

async function borrador(...args: Parameters<typeof correr>) {
	const { final } = await correr(...args);
	if (final.tipo !== 'borrador') throw new Error(`esperaba borrador, llegó ${final.tipo}`);
	return final;
}

describe('armarPagina', () => {
	it('pasa por catálogo, redactor y revisor y entrega el borrador', async () => {
		const equipo = equipoFalso();
		const { eventos, final } = await correr(equipo);

		expect(equipo.llamadas).toEqual(['catalogar', 'redactar', 'revisar']);
		expect(eventos.slice(0, -1).map((e) => e.tipo === 'progreso' && e.paso)).toEqual([
			'catalogar',
			'redactar',
			'revisar'
		]);
		expect(final.tipo).toBe('borrador');
	});

	it('deja que el redactor corrija una vez lo que señala el revisor', async () => {
		const equipo = equipoFalso({
			revisiones: [
				{ aprobada: false, problemas: ['Inventaste que hay envíos'] },
				{ aprobada: true, problemas: [] }
			]
		});
		const final = await borrador(equipo);

		expect(equipo.correcciones).toEqual(['Inventaste que hay envíos']);
		expect(final.avisos).toEqual([]);
	});

	it('avisa a la persona de lo que quedó sin corregir', async () => {
		const mal = { aprobada: false, problemas: ['El horario no está confirmado'] };
		const final = await borrador(equipoFalso({ revisiones: [mal, mal] }));

		expect(final.avisos).toEqual(['El horario no está confirmado']);
	});

	it('conserva el teléfono que la persona escribió, aunque cambie el formato', async () => {
		const final = await borrador(
			equipoFalso({ ficha: ficha({ contacto: '0991234567' }) }),
			entrada({ texto: 'Mi whatsapp es 099 123 4567' })
		);
		expect(final.borrador.contacto).toBe('0991234567');
	});

	it('borra un teléfono que la persona nunca escribió', async () => {
		const final = await borrador(
			equipoFalso({ ficha: ficha({ contacto: '0987654321' }) }),
			entrada({ texto: 'Hago uniformes en Macas' })
		);
		expect(final.borrador.contacto).toBe('');
	});

	it('descarta categorías y provincias que no existen en IISAR', async () => {
		const final = await borrador(
			equipoFalso({ ficha: ficha({ categoria: 'inventada', provincia: 'narnia' }) })
		);
		expect(final.borrador.categoria).toBe('');
		expect(final.borrador.provincia).toBe('');
	});

	it('nunca pone precio: lo escribe la persona', async () => {
		const final = await borrador();
		expect(final.borrador.productos.map((p) => p.precio)).toEqual(['']);
	});

	it('ignora productos que apuntan a una foto que no se subió', async () => {
		const final = await borrador(
			equipoFalso({ productos: [producto({ foto: 0 }), producto({ foto: 7 })] }),
			entrada({ fotos: 1 })
		);
		expect(final.borrador.productos.map((p) => p.foto)).toEqual([0]);
	});

	it('a un artista solo le publica servicios', async () => {
		const final = await borrador(
			equipoFalso({
				ficha: ficha({ tipo: 'artista' }),
				productos: [producto({ tipo: 'producto' })]
			})
		);
		expect(final.borrador.productos[0].tipo).toBe('servicio');
	});
});
