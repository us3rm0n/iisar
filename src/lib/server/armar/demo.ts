/** Modo demostración (ARMAR_DEMO=1): un caso de ejemplo fijo, sin llamar a ninguna API. */
import type { Entrada, Equipo } from '$lib/armar/schema';

const pausa = () => new Promise((r) => setTimeout(r, 2500));

const EJEMPLOS = [
	['Uniforme escolar', 'Camisa y pantalón confeccionados a la medida de cada estudiante.'],
	['Falda plisada', 'Falda de uniforme con pliegues firmes y cintura ajustable.'],
	['Bolso de tela', 'Bolso resistente cosido a mano, ideal para el diario.']
];

export const equipoDemo: Equipo = {
	async catalogar({ fotos }: Entrada) {
		await pausa();
		return fotos.map((_, foto) => {
			const [nombre, descripcion] = EJEMPLOS[foto % EJEMPLOS.length];
			return { foto, tipo: 'producto' as const, nombre, descripcion };
		});
	},
	async redactar({ texto }: Entrada) {
		await pausa();
		return {
			tipo: 'negocio',
			nombre: 'Costuras Rosa',
			descripcion:
				'Confeccionamos uniformes a la medida y hacemos arreglos de ropa en Macas. Cada prenda se cose con cuidado para que te quede bien.',
			ciudad: 'Macas',
			provincia: 'morona-santiago',
			categoria: '',
			contacto: texto.match(/09[\d ]{8,10}/)?.[0].trim() ?? '',
			horario: 'Lunes a sábado',
			condiciones: '',
			pasos: [
				{ titulo: 'Escríbenos', descripcion: 'Cuéntanos por WhatsApp qué necesitas.' },
				{ titulo: 'Tomamos tus medidas', descripcion: 'Acordamos tela, talla y fecha.' },
				{ titulo: 'Recibe tu pedido', descripcion: 'Retíralo cuando esté listo.' }
			]
		};
	},
	async revisar() {
		await pausa();
		return { aprobada: true, problemas: [] };
	}
};
