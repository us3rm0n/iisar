import { describe, expect, it } from 'vitest';
import { equipoFalso } from '$lib/armar/fakes';
import { MAX_FOTO_BYTES, MAX_FOTOS } from '$lib/armar/schema';
import { ErrorAgente } from './agents';
import { atenderArmar, type Deps } from './handler';

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

function deps(cambios: Partial<Deps> = {}): Deps {
	return {
		contexto: async (token) =>
			token === 'bueno' ? { tieneNegocio: false, categorias: [], provincias: [] } : null,
		equipo: equipoFalso(),
		...cambios
	};
}

function peticion({
	token = 'bueno',
	texto = 'Hago uniformes',
	fotos = [JPEG] as Uint8Array<ArrayBuffer>[]
} = {}) {
	const form = new FormData();
	form.set('texto', texto);
	for (const foto of fotos) form.append('fotos', new File([foto], 'foto.jpg'));
	return new Request('http://local/api/armar', {
		method: 'POST',
		headers: token ? { authorization: `Bearer ${token}` } : {},
		body: form
	});
}

const lineas = async (r: Response) =>
	(await r.text())
		.trim()
		.split('\n')
		.map((l) => JSON.parse(l));

describe('atenderArmar', () => {
	it.each(['', 'falso'])('sin una sesión válida («%s») no llama a ningún agente', async (token) => {
		const equipo = equipoFalso();
		const r = await atenderArmar(peticion({ token }), deps({ equipo }));

		expect(r.status).toBe(401);
		expect(equipo.llamadas).toEqual([]);
	});

	it('no deja armar otra página a quien ya tiene negocio', async () => {
		const r = await atenderArmar(
			peticion(),
			deps({ contexto: async () => ({ tieneNegocio: true, categorias: [], provincias: [] }) })
		);
		expect(r.status).toBe(409);
	});

	it.each([
		['sin texto', { texto: '  ' }, 400],
		['sin fotos', { fotos: [] }, 400],
		['con demasiadas fotos', { fotos: Array(MAX_FOTOS + 1).fill(JPEG) }, 400],
		['con algo que no es una imagen', { fotos: [new TextEncoder().encode('hola')] }, 415],
		['con una foto enorme', { fotos: [new Uint8Array(MAX_FOTO_BYTES + 1).fill(0xff)] }, 413]
	])('rechaza una petición %s', async (_caso, cambios, estado) => {
		const r = await atenderArmar(peticion(cambios), deps());

		expect(r.status).toBe(estado);
		expect((await r.json()).message).toBeTruthy();
	});

	it('transmite el progreso y termina con el borrador', async () => {
		const eventos = await lineas(await atenderArmar(peticion(), deps()));

		expect(eventos[0].tipo).toBe('progreso');
		expect(eventos.at(-1).tipo).toBe('borrador');
	});

	it('muestra el mensaje de un agente que falla', async () => {
		const equipo = equipoFalso();
		equipo.catalogar = async () => {
			throw new ErrorAgente('No podemos ayudar con este contenido.');
		};
		const eventos = await lineas(await atenderArmar(peticion(), deps({ equipo })));

		expect(eventos.at(-1)).toEqual({
			tipo: 'error',
			mensaje: 'No podemos ayudar con este contenido.'
		});
	});

	it('no filtra detalles internos en un fallo inesperado', async () => {
		const equipo = equipoFalso();
		equipo.catalogar = async () => {
			throw new Error('sk-secreto');
		};
		const eventos = await lineas(await atenderArmar(peticion(), deps({ equipo })));

		expect(eventos.at(-1).tipo).toBe('error');
		expect(eventos.at(-1).mensaje).not.toContain('secreto');
	});
});
