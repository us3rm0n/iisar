import { describe, expect, it } from 'vitest';
import { entrada, ficha, producto } from '$lib/armar/fakes';
import { ErrorAgente } from './agents';
import { crearEquipoGemini, MODELOS_GEMINI } from './gemini';

type Respuesta = { status?: number; texto?: string; finishReason?: string };

function red(...respuestas: Respuesta[]) {
	const peticiones: { url: string; body: any; headers: Headers }[] = [];
	const fetchFalso: typeof fetch = async (url, init) => {
		peticiones.push({
			url: String(url),
			body: JSON.parse(String(init?.body)),
			headers: new Headers(init?.headers)
		});
		const { status = 200, texto = '', finishReason = 'STOP' } = respuestas.shift()!;
		if (status !== 200) return Response.json({ error: { message: 'x' } }, { status });
		return Response.json({
			candidates: [{ content: { parts: [{ text: texto }] }, finishReason }]
		});
	};
	return { equipo: crearEquipoGemini('clave', fetchFalso), peticiones };
}

const catalogo = JSON.stringify({ productos: [producto()] });

describe('equipo con Gemini', () => {
	it('envía las fotos y pide JSON con esquema, con la clave en la cabecera', async () => {
		const { equipo, peticiones } = red({ texto: catalogo });

		expect(await equipo.catalogar(entrada({ fotos: 2 }))).toEqual([producto()]);

		const { url, body, headers } = peticiones[0];
		expect(url).toContain(`${MODELOS_GEMINI[0]}:generateContent`);
		expect(url).not.toContain('clave');
		expect(headers.get('x-goog-api-key')).toBe('clave');
		expect(body.contents[0].parts.filter((p: any) => p.inlineData)).toHaveLength(2);
		expect(body.generationConfig.responseMimeType).toBe('application/json');
		expect(body.generationConfig.responseJsonSchema.properties.productos).toBeDefined();
		expect(body.systemInstruction.parts[0].text).toContain('no inventes');
	});

	it.each([429, 503, 404, 500])(
		'si un modelo responde %i prueba con el siguiente',
		async (status) => {
			const { equipo, peticiones } = red({ status }, { texto: catalogo });

			await equipo.catalogar(entrada());

			expect(peticiones[1].url).toContain(MODELOS_GEMINI[1]);
		}
	);

	it('si un modelo se queda colgado prueba con el siguiente', async () => {
		const urls: string[] = [];
		const equipo = crearEquipoGemini('clave', async (url, init) => {
			urls.push(String(url));
			expect(init?.signal).toBeInstanceOf(AbortSignal);
			if (urls.length === 1) throw new DOMException('tardó demasiado', 'TimeoutError');
			return Response.json({
				candidates: [{ content: { parts: [{ text: catalogo }] }, finishReason: 'STOP' }]
			});
		});

		await equipo.catalogar(entrada());

		expect(urls[1]).toContain(MODELOS_GEMINI[1]);
	});

	it('cuando ningún modelo tiene cupo lo explica sin tecnicismos', async () => {
		const { equipo } = red(...MODELOS_GEMINI.map(() => ({ status: 429 })));

		await expect(equipo.catalogar(entrada())).rejects.toThrow(ErrorAgente);
	});

	it('un error de configuración no se reintenta', async () => {
		const { equipo, peticiones } = red({ status: 400 });

		await expect(equipo.catalogar(entrada())).rejects.toThrow('400');
		expect(peticiones).toHaveLength(1);
	});

	it.each([
		['cortada', { texto: JSON.stringify(ficha()), finishReason: 'MAX_TOKENS' }],
		['bloqueada', { texto: '', finishReason: 'SAFETY' }],
		['que no cumple el esquema', { texto: '{"nombre": 3}' }],
		['que no es JSON', { texto: 'hola' }]
	])('no da por buena una respuesta %s', async (_caso, respuesta) => {
		const { equipo } = red(respuesta);

		await expect(equipo.redactar(entrada(), [])).rejects.toThrow(ErrorAgente);
	});
});
