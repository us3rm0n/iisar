/** Los agentes pasan por el SDK real de Anthropic; solo se simula la red. */
import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { entrada, ficha, producto } from '$lib/armar/fakes';
import { crearEquipo, ErrorAgente } from './agents';

function clienteCon(respuestas: { texto: string; stop?: string }[]) {
	const peticiones: { body: Record<string, any>; headers: Headers }[] = [];
	const client = new Anthropic({
		apiKey: 'clave-de-prueba',
		maxRetries: 0,
		fetch: async (_url, init) => {
			peticiones.push({
				body: JSON.parse(String(init?.body)),
				headers: new Headers(init?.headers)
			});
			const { texto, stop = 'end_turn' } = respuestas.shift()!;
			return Response.json({
				id: 'msg_1',
				type: 'message',
				role: 'assistant',
				model: 'claude-opus-5-5',
				content: [{ type: 'text', text: texto }],
				stop_reason: stop,
				stop_sequence: null,
				usage: { input_tokens: 1, output_tokens: 1 }
			});
		}
	});
	return { client, peticiones };
}

describe('equipo de agentes', () => {
	it('el catalogador envía cada foto numerada y devuelve los productos', async () => {
		const { client, peticiones } = clienteCon([
			{ texto: JSON.stringify({ productos: [producto()] }) }
		]);

		const productos = await crearEquipo(client).catalogar(entrada({ fotos: 2 }));

		expect(productos).toEqual([producto()]);
		const { body, headers } = peticiones[0];
		expect(body.model).toBe('claude-opus-5-5');
		expect(body.fallbacks).toBe('default');
		expect(headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
		expect(body.output_config.format.type).toBe('json_schema');
		const bloques = body.messages[0].content;
		expect(bloques.filter((b: any) => b.type === 'image')).toHaveLength(2);
		expect(JSON.stringify(bloques)).toContain('Foto 1');
	});

	it('el redactor recibe las correcciones y las listas válidas', async () => {
		const { client, peticiones } = clienteCon([{ texto: JSON.stringify(ficha()) }]);

		await crearEquipo(client).redactar(entrada(), [producto()], {
			ficha: ficha(),
			correcciones: ['Quita los envíos']
		});

		const enviado = JSON.stringify(peticiones[0].body.messages);
		expect(enviado).toContain('Quita los envíos');
		expect(enviado).toContain('morona-santiago');
	});

	it.each(['refusal', 'max_tokens'])('no da por buena una respuesta con %s', async (stop) => {
		const { client } = clienteCon([
			{ texto: JSON.stringify({ aprobada: true, problemas: [] }), stop }
		]);

		await expect(crearEquipo(client).revisar(entrada(), [], ficha())).rejects.toThrow(ErrorAgente);
	});
});
