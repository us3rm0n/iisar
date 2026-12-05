import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

type Result = { data: unknown; error: unknown };
type Call = [method: string, ...args: unknown[]];

const db = vi.hoisted(() => ({
	results: {} as Record<string, Result>,
	calls: {} as Record<string, Call[]>
}));

// Cliente falso: cada tabla registra sus llamadas y resuelve con el resultado preparado.
vi.mock('$lib/supabase/helpers', () => ({
	getAnonSupabase: () => ({
		from(table: string) {
			const calls: Call[] = (db.calls[table] = []);
			const query = {
				select: (...args: unknown[]) => (calls.push(['select', ...args]), query),
				eq: (...args: unknown[]) => (calls.push(['eq', ...args]), query),
				order: (...args: unknown[]) => (calls.push(['order', ...args]), query),
				single: () => query,
				then: (resolve: (result: Result) => unknown) => resolve(db.results[table])
			};
			return query;
		}
	})
}));

const steps = [{ id: 's1', titulo: 'Escríbenos', descripcion: 'Por WhatsApp', orden: 1 }];

type Data = { steps: unknown[]; highlights: unknown[] };

async function run(): Promise<Data> {
	const event = { params: { slug: 'zz' } } as unknown as Parameters<typeof load>[0];
	return (await load(event)) as Data;
}

beforeEach(() => {
	db.calls = {};
	db.results = {
		businesses: { data: { id: 'b1' }, error: null },
		products_services: { data: [], error: null },
		business_stats: { data: [], error: null },
		business_highlights: { data: [], error: null },
		business_steps: { data: steps, error: null }
	};
});

afterEach(() => vi.restoreAllMocks());

describe('business page load', () => {
	it('returns the order steps of the business, in order', async () => {
		expect((await run()).steps).toEqual(steps);
		expect(db.calls.business_steps).toEqual([
			['select', 'id,titulo,descripcion,orden'],
			['eq', 'business_id', 'b1'],
			['order', 'orden']
		]);
	});

	it('asks for the opening hours and terms of the business', async () => {
		await run();
		expect(db.calls.businesses[0][1]).toContain('horario,condiciones');
	});

	it('renders without steps when their lookup fails', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		db.results.business_steps = { data: null, error: { message: 'boom' } };
		expect((await run()).steps).toEqual([]);
		expect(log).toHaveBeenCalledWith('landing: business_steps lookup failed', { message: 'boom' });
	});

	it('fails with 404 when the business does not exist', async () => {
		db.results.businesses = { data: null, error: null };
		await expect(run()).rejects.toMatchObject({ status: 404 });
	});
});
