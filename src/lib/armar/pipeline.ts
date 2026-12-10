/** Coordina a los agentes y aplica las reglas que no dependen de que la IA obedezca. */
import type { ArmarEvento, Borrador, Entrada, Equipo, Ficha, Paso, Producto } from './schema';

const progreso = (paso: Paso, mensaje: string): ArmarEvento => ({
	tipo: 'progreso',
	paso,
	mensaje
});

const digitos = (texto: string) => texto.replace(/\D/g, '');

/** Solo vale un teléfono que esté escrito en el texto de la persona. */
function contactoReal(contacto: string, texto: string): string {
	const numero = digitos(contacto);
	return numero.length >= 7 && digitos(texto).includes(numero) ? contacto : '';
}

function armarBorrador(entrada: Entrada, productos: Producto[], ficha: Ficha): Borrador {
	const existe = (lista: { slug: string }[], slug: string) =>
		lista.some((o) => o.slug === slug) ? slug : '';
	return {
		...ficha,
		contacto: contactoReal(ficha.contacto, entrada.texto),
		categoria: existe(entrada.categorias, ficha.categoria),
		provincia: existe(entrada.provincias, ficha.provincia),
		productos: productos
			.filter((p) => p.foto >= 0 && p.foto < entrada.fotos.length)
			.map((p) => ({
				...p,
				tipo: ficha.tipo === 'artista' ? 'servicio' : p.tipo,
				precio: ''
			}))
	};
}

export async function* armarPagina(equipo: Equipo, entrada: Entrada): AsyncGenerator<ArmarEvento> {
	yield progreso('catalogar', 'Mirando tus fotos…');
	const productos = await equipo.catalogar(entrada);

	yield progreso('redactar', 'Escribiendo tu página…');
	let ficha = await equipo.redactar(entrada, productos);

	yield progreso('revisar', 'Revisando que no haya nada inventado…');
	let revision = await equipo.revisar(entrada, productos, ficha);

	if (!revision.aprobada) {
		yield progreso('redactar', 'El revisor pidió cambios. Corrigiendo…');
		ficha = await equipo.redactar(entrada, productos, {
			ficha,
			correcciones: revision.problemas
		});
		yield progreso('revisar', 'Revisando la versión corregida…');
		revision = await equipo.revisar(entrada, productos, ficha);
	}

	yield {
		tipo: 'borrador',
		borrador: armarBorrador(entrada, productos, ficha),
		avisos: revision.aprobada ? [] : revision.problemas
	};
}
