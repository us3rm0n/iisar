import type { SupabaseClient } from '@supabase/supabase-js';
import { firstRelation } from '$lib/supabase/helpers';
import type { Business } from '$lib/types';

export type SearchArgs = {
	q: string;
	provinciaId: string | null;
	ciudad: string;
	categoriaId: string | null;
};

export type ProductResult = {
	id: string;
	nombre: string;
	precio_estimado: number | null;
	moneda: string;
	imagen_url: string | null;
	negocio: { slug: string; nombre: string; ciudad: string | null };
};

type ProductRow = Omit<ProductResult, 'negocio'> & {
	businesses: ProductResult['negocio'] | ProductResult['negocio'][] | null;
};

/** The SQL functions compare without accents or case and take the text literally. */
function rpcParams({ q, provinciaId, ciudad, categoriaId }: SearchArgs) {
	return { p_q: q, p_provincia: provinciaId, p_ciudad: ciudad, p_categoria: categoriaId };
}

export async function searchBusinesses(
	client: SupabaseClient,
	args: SearchArgs
): Promise<{ businesses: Business[]; error: string | null }> {
	const { data, error } = await client
		.rpc('search_businesses', rpcParams(args))
		.select('id,nombre,slug,tipo,descripcion,ciudad,logo_url,category_id, categories(nombre,slug)');
	if (error) return { businesses: [], error: error.message };
	return { businesses: (data ?? []) as unknown as Business[], error: null };
}

/** Products are secondary: a failure is logged and reported, never thrown. */
export async function searchProducts(
	client: SupabaseClient,
	args: SearchArgs
): Promise<{ products: ProductResult[]; failed: boolean }> {
	const { data, error } = await client
		.rpc('search_products', rpcParams(args))
		.select('id,nombre,precio_estimado,moneda,imagen_url, businesses(slug,nombre,ciudad)');
	if (error) {
		console.error('search: products lookup failed', error);
		return { products: [], failed: true };
	}
	const products = ((data ?? []) as unknown as ProductRow[]).flatMap(({ businesses, ...row }) => {
		const negocio = firstRelation(businesses);
		return negocio ? [{ ...row, negocio }] : [];
	});
	return { products, failed: false };
}

/** `null` when there is no price to show; a price of zero is still a price. */
export function formatPrice(precio: number | null, moneda: string): string | null {
	if (precio == null) return null;
	const amount = precio.toFixed(2);
	return moneda === 'USD' ? `$${amount}` : `${amount} ${moneda}`;
}
