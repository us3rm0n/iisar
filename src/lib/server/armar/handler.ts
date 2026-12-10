/** Valida la petición y transmite el trabajo de los agentes, una línea JSON por evento. */
import { armarPagina } from '$lib/armar/pipeline';
import {
	MAX_FOTO_BYTES,
	MAX_FOTOS,
	MAX_TEXTO,
	type ArmarEvento,
	type Entrada,
	type Equipo,
	type Foto,
	type Opcion
} from '$lib/armar/schema';
import { ErrorAgente } from './agents';

export type Contexto = { tieneNegocio: boolean; categorias: Opcion[]; provincias: Opcion[] };

export type Deps = {
	/** Devuelve null si el token no es de una sesión válida. */
	contexto: (token: string) => Promise<Contexto | null>;
	equipo: Equipo;
};

const rechazo = (status: number, message: string) => Response.json({ message }, { status });

/** El tipo se decide por el contenido, no por el nombre ni por lo que diga el navegador. */
function tipoDeImagen(b: Uint8Array): Foto['mediaType'] | null {
	if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
	if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
	const ascii = String.fromCharCode(...b.slice(0, 12));
	if (ascii.startsWith('RIFF') && ascii.endsWith('WEBP')) return 'image/webp';
	return null;
}

function aBase64(bytes: Uint8Array): string {
	let binario = '';
	for (let i = 0; i < bytes.length; i += 0x8000) {
		binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	}
	return btoa(binario);
}

export async function atenderArmar(request: Request, deps: Deps): Promise<Response> {
	const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
	const contexto = token ? await deps.contexto(token) : null;
	if (!contexto) return rechazo(401, 'Inicia sesión para armar tu página.');
	if (contexto.tieneNegocio) return rechazo(409, 'Tu cuenta ya tiene un negocio publicado.');

	const form = await request.formData().catch(() => null);
	const texto = String(form?.get('texto') ?? '').trim();
	const archivos = (form?.getAll('fotos') ?? []).filter((f): f is File => typeof f !== 'string');
	if (!texto) return rechazo(400, 'Cuéntanos en un par de frases qué haces.');
	if (texto.length > MAX_TEXTO) return rechazo(400, 'El texto es demasiado largo.');
	if (!archivos.length) return rechazo(400, 'Sube al menos una foto.');
	if (archivos.length > MAX_FOTOS) return rechazo(400, `Sube como máximo ${MAX_FOTOS} fotos.`);

	const fotos: Foto[] = [];
	for (const archivo of archivos) {
		if (archivo.size > MAX_FOTO_BYTES) return rechazo(413, 'Una de las fotos pesa más de 2 MB.');
		const bytes = new Uint8Array(await archivo.arrayBuffer());
		const mediaType = tipoDeImagen(bytes);
		if (!mediaType) return rechazo(415, 'Las fotos deben ser JPG, PNG o WebP.');
		fotos.push({ mediaType, base64: aBase64(bytes) });
	}

	const { categorias, provincias } = contexto;
	return transmitir(deps.equipo, { texto, fotos, categorias, provincias });
}

function transmitir(equipo: Equipo, entrada: Entrada): Response {
	const encoder = new TextEncoder();
	const body = new ReadableStream({
		async start(controller) {
			const enviar = (e: ArmarEvento) =>
				controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'));
			try {
				for await (const evento of armarPagina(equipo, entrada)) enviar(evento);
			} catch (error) {
				if (!(error instanceof ErrorAgente)) console.error('Fallo al armar una página', error);
				enviar({
					tipo: 'error',
					mensaje:
						error instanceof ErrorAgente
							? error.message
							: 'Algo falló por nuestro lado. Inténtalo otra vez.'
				});
			}
			controller.close();
		}
	});
	return new Response(body, { headers: { 'content-type': 'application/x-ndjson' } });
}
