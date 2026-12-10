/** Datos de ejemplo y un equipo de agentes de mentira para las pruebas. */
import type { Entrada, Equipo, Ficha, Producto, Revision } from './schema';

export function producto(cambios: Partial<Producto> = {}): Producto {
	return {
		foto: 0,
		tipo: 'producto',
		nombre: 'Uniforme escolar',
		descripcion: 'Camisa y falda a medida.',
		...cambios
	};
}

export function ficha(cambios: Partial<Ficha> = {}): Ficha {
	return {
		tipo: 'negocio',
		nombre: 'Costuras Rosa',
		descripcion: 'Uniformes y arreglos en Macas.',
		ciudad: 'Macas',
		provincia: 'morona-santiago',
		categoria: 'moda',
		contacto: '',
		horario: '',
		condiciones: '',
		pasos: [{ titulo: 'Escríbenos', descripcion: 'Cuéntanos qué necesitas.' }],
		...cambios
	};
}

export function entrada(cambios: { texto?: string; fotos?: number } = {}): Entrada {
	return {
		texto: cambios.texto ?? 'Hago uniformes en Macas',
		fotos: Array.from({ length: cambios.fotos ?? 1 }, () => ({
			mediaType: 'image/jpeg' as const,
			base64: 'eA=='
		})),
		categorias: [{ slug: 'moda', nombre: 'Moda' }],
		provincias: [{ slug: 'morona-santiago', nombre: 'Morona Santiago' }]
	};
}

export function equipoFalso(
	opciones: { ficha?: Ficha; productos?: Producto[]; revisiones?: Revision[] } = {}
) {
	const revisiones = [...(opciones.revisiones ?? [{ aprobada: true, problemas: [] }])];
	const equipo = {
		llamadas: [] as string[],
		correcciones: undefined as string[] | undefined,
		async catalogar() {
			equipo.llamadas.push('catalogar');
			return opciones.productos ?? [producto()];
		},
		async redactar(_e: Entrada, _p: Producto[], anterior?: { correcciones: string[] }) {
			equipo.llamadas.push('redactar');
			if (anterior) equipo.correcciones = anterior.correcciones;
			return opciones.ficha ?? ficha();
		},
		async revisar() {
			equipo.llamadas.push('revisar');
			return revisiones.shift()!;
		}
	} satisfies Equipo & Record<string, unknown>;
	return equipo;
}
