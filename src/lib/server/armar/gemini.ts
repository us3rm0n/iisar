/** Los mismos agentes sobre la API de Google Gemini, que tiene un nivel gratuito. */
import { z } from 'zod';
import type { Equipo } from '$lib/armar/schema';
import { crearAgentes, ErrorAgente, type Parte } from './agents';

/**
 * Primero los rápidos: en el nivel gratuito los grandes tardan medio minuto por llamada.
 * Si uno está saturado, sin cupo o no contesta a tiempo, se usa el siguiente.
 */
export const MODELOS_GEMINI = [
	'gemini-3.5-flash-lite',
	'gemini-3.1-flash-lite',
	'gemini-3.5-flash',
	'gemini-3.8-flash'
];

const ESPERA_MS = 45_000;

const PROBAR_OTRO = new Set([404, 429, 500, 503]);

const aGemini = (p: Parte) =>
	'texto' in p
		? { text: p.texto }
		: { inlineData: { mimeType: p.foto.mediaType, data: p.foto.base64 } };

const incompleta = () => new ErrorAgente('Uno de los agentes no terminó. Inténtalo otra vez.');

export function crearEquipoGemini(apiKey: string, fetchFn: typeof fetch = fetch): Equipo {
	async function generar(cuerpo: string): Promise<Response> {
		for (const modelo of MODELOS_GEMINI) {
			let respuesta: Response;
			try {
				respuesta = await fetchFn(
					`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
					{
						method: 'POST',
						headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
						body: cuerpo,
						signal: AbortSignal.timeout(ESPERA_MS)
					}
				);
			} catch (error) {
				if (!(error instanceof DOMException && error.name === 'TimeoutError')) throw error;
				console.warn(`Gemini ${modelo} no contestó a tiempo`);
				continue;
			}
			if (respuesta.ok) return respuesta;
			const detalle = await respuesta.text();
			console.warn(`Gemini ${modelo} respondió ${respuesta.status}`);
			if (!PROBAR_OTRO.has(respuesta.status)) {
				throw new Error(`Gemini respondió ${respuesta.status}: ${detalle.slice(0, 500)}`);
			}
		}
		throw new ErrorAgente(
			'El servicio está saturado o llegó a su límite de hoy. Inténtalo en unos minutos.'
		);
	}

	return crearAgentes(async (sistema, partes, schema) => {
		const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
		delete jsonSchema.$schema;
		const respuesta = await generar(
			JSON.stringify({
				systemInstruction: { parts: [{ text: sistema }] },
				contents: [{ role: 'user', parts: partes.map(aGemini) }],
				generationConfig: {
					responseMimeType: 'application/json',
					responseJsonSchema: jsonSchema
				}
			})
		);
		const datos = (await respuesta.json()) as {
			candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
		};
		const candidato = datos.candidates?.[0];
		if (candidato?.finishReason !== 'STOP') throw incompleta();
		const texto = candidato.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
		let json: unknown;
		try {
			json = JSON.parse(texto);
		} catch {
			throw incompleta();
		}
		const validado = schema.safeParse(json);
		if (!validado.success) throw incompleta();
		return validado.data;
	});
}
