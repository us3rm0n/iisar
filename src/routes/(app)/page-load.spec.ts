import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchBusinesses, searchProducts } from '$lib/search/results';
import { load } from './+page.server';

vi.mock('$lib/supabase/helpers', () => ({ getAnonSupabase: () => ({}) }));
vi.mock('$lib/search/results', () => ({ searchBusinesses: vi.fn(), searchProducts: vi.fn() }));

const businesses = [{ id: 'b' }];
const searchOptions = {
	categories: [{ id: 'c1', nombre: 'Gastronomía', slug: 'gastronomia' }],
	provincias: [],
	ciudades: [],
	provinciasError: false
};

type Data = {
	businesses: unknown[];
	products: unknown[];
	productsFailed: boolean;
	searching: boolean;
};

async function run(path: string): Promise<Data> {
	const event = {
		url: new URL(`http://localhost${path}`),
		parent: async () => ({ searchOptions })
	} as unknown as Parameters<typeof load>[0];
	return (await load(event)) as Data;
}

const noFilters = { q: '', provinciaId: null, ciudad: '', categoriaId: null };
const manyProducts = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }));

beforeEach(() => {
	vi.mocked(searchBusinesses)
		.mockReset()
		.mockResolvedValue({ businesses: businesses as never, error: null });
	vi.mocked(searchProducts).mockReset().mockResolvedValue({ products: [], failed: false });
});

describe('home load', () => {
	it('shows the 8 newest products without a search', async () => {
		vi.mocked(searchProducts).mockResolvedValue({ products: manyProducts as never, failed: false });
		const data = await run('/');
		expect(searchProducts).toHaveBeenCalledWith(expect.anything(), noFilters);
		expect(data.products).toEqual(manyProducts.slice(0, 8));
		expect(data.searching).toBe(false);
	});

	it('keeps every product found by a search', async () => {
		vi.mocked(searchProducts).mockResolvedValue({ products: manyProducts as never, failed: false });
		const data = await run('/?q=uniforme');
		expect(data.products).toHaveLength(12);
		expect(data.searching).toBe(true);
	});

	it('hides a product failure on the plain home', async () => {
		vi.mocked(searchProducts).mockResolvedValue({ products: [], failed: true });
		expect(await run('/')).toMatchObject({ businesses, products: [], productsFailed: false });
	});

	it('searches products and businesses with the text', async () => {
		await run('/?q=ceviche');
		const expected = { ...noFilters, q: 'ceviche' };
		expect(searchProducts).toHaveBeenCalledWith(expect.anything(), expected);
		expect(searchBusinesses).toHaveBeenCalledWith(expect.anything(), expected);
	});

	it('passes the category id', async () => {
		await run('/?categoria=gastronomia');
		expect(searchProducts).toHaveBeenCalledWith(expect.anything(), {
			...noFilters,
			categoriaId: 'c1'
		});
	});

	it('keeps the businesses when the product search fails', async () => {
		vi.mocked(searchProducts).mockResolvedValue({ products: [], failed: true });
		expect(await run('/?q=ceviche')).toMatchObject({ businesses, productsFailed: true });
	});

	it('fails with 500 when the business search fails', async () => {
		vi.mocked(searchBusinesses).mockResolvedValue({ businesses: [], error: 'boom' });
		await expect(run('/?q=ceviche')).rejects.toMatchObject({ status: 500 });
	});

	it.each(['/?provincia=nada', '/?q=(('])('lists nothing for %s', async (path) => {
		const data = await run(path);
		expect(searchProducts).not.toHaveBeenCalled();
		expect(searchBusinesses).not.toHaveBeenCalled();
		expect(data).toMatchObject({ businesses: [], products: [] });
		expect(data.searching).toBe(true);
	});
});
