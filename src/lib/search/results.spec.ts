import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { formatPrice, searchBusinesses, searchProducts } from './results';

/** Chainable PostgREST stand-in: awaiting the builder yields `state.result`. */
const state = { result: { data: null as unknown, error: null as { message: string } | null } };
const calls: { method: string; args: unknown[] }[] = [];
const chain: Record<string, unknown> = {};
for (const method of ['rpc', 'select']) {
	chain[method] = (...args: unknown[]) => {
		calls.push({ method, args });
		return chain;
	};
}
chain.then = (resolve: (value: unknown) => unknown) => resolve(state.result);
const client = { rpc: chain.rpc } as unknown as SupabaseClient;

const args = { q: 'cafe', provinciaId: 'p1', ciudad: 'Manta', categoriaId: 'c1' };
const params = { p_q: 'cafe', p_provincia: 'p1', p_ciudad: 'Manta', p_categoria: 'c1' };
const negocio = { slug: 'fonda', nombre: 'Fonda', ciudad: 'Manta' };
const row = { id: '1', nombre: 'Café', precio_estimado: 2, moneda: 'USD', imagen_url: null };

beforeEach(() => {
	calls.length = 0;
	state.result = { data: [], error: null };
	vi.restoreAllMocks();
});

describe('searchProducts', () => {
	it('calls the product function with every filter', async () => {
		await searchProducts(client, args);
		expect(calls).toEqual([
			{ method: 'rpc', args: ['search_products', params] },
			{
				method: 'select',
				args: ['id,nombre,precio_estimado,moneda,imagen_url, businesses(slug,nombre,ciudad)']
			}
		]);
	});

	it('maps the embedded business, as object or array', async () => {
		state.result = {
			data: [
				{ ...row, businesses: negocio },
				{ ...row, id: '2', businesses: [negocio] }
			],
			error: null
		};
		const { products, failed } = await searchProducts(client, args);
		expect(failed).toBe(false);
		expect(products).toEqual([
			{ ...row, negocio },
			{ ...row, id: '2', negocio }
		]);
	});

	it('drops a product without a visible business', async () => {
		state.result = { data: [{ ...row, businesses: null }], error: null };
		expect((await searchProducts(client, args)).products).toEqual([]);
	});

	it('reports a failed product search', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		state.result = { data: null, error: { message: 'boom' } };
		await expect(searchProducts(client, args)).resolves.toEqual({ products: [], failed: true });
		expect(log).toHaveBeenCalled();
	});
});

describe('searchBusinesses', () => {
	it('lists businesses with their category', async () => {
		state.result = { data: [{ id: 'b' }], error: null };
		await expect(searchBusinesses(client, args)).resolves.toEqual({
			businesses: [{ id: 'b' }],
			error: null
		});
		expect(calls).toEqual([
			{ method: 'rpc', args: ['search_businesses', params] },
			{
				method: 'select',
				args: [
					'id,nombre,slug,tipo,descripcion,ciudad,logo_url,category_id, categories(nombre,slug)'
				]
			}
		]);
	});

	it('returns the error message when the query fails', async () => {
		state.result = { data: null, error: { message: 'boom' } };
		await expect(searchBusinesses(client, args)).resolves.toEqual({
			businesses: [],
			error: 'boom'
		});
	});
});

describe('formatPrice', () => {
	it('formats dollars, zero, missing and other currencies', () => {
		expect(formatPrice(8.5, 'USD')).toBe('$8.50');
		expect(formatPrice(0, 'USD')).toBe('$0.00');
		expect(formatPrice(null, 'USD')).toBeNull();
		expect(formatPrice(3, 'EUR')).toBe('3.00 EUR');
	});
});
