import { error, redirect } from '@sveltejs/kit';
import { getAnonSupabase } from '$lib/supabase/helpers';
import { buildSearchHref, hasActiveFilters, parseFilters } from '$lib/search/filters';
import { searchBusinesses, searchProducts } from '$lib/search/results';
import { canonicalizePlaceQuery } from '$lib/search/intent';
import { toIlikePattern } from '$lib/search/ilike';
import { buildPlaceIndex } from '$lib/search/places';
import { PROVINCIAL_CAPITALS } from '$lib/search/capitals';
import { markdownExcerpt } from '$lib/search/excerpt';
import { fetchProvinceBody } from '$lib/content/provincia-contenido';
import { resolveProvinciaFilter } from '$lib/utils/provincia-filter';
import type { PageServerLoad } from './$types';

const HOME_PRODUCTS = 8;

export const load: PageServerLoad = async ({ url, parent }) => {
	// Same parsing as the header panel prefill, so both agree on what counts as a filter.
	const filters = parseFilters(url.searchParams);
	const { q, categoria, provincia, ciudad } = filters;
	const searching = hasActiveFilters(filters);

	// Categories and provinces come from the layout (header search panel): no duplicate queries.
	const {
		searchOptions: { categories, provincias, ciudades, provinciasError }
	} = await parent();

	// A query that exactly names a place becomes that place's filter; the redirect keeps the
	// URL equal to the real state (and cannot loop: `q` is empty afterwards).
	const canonical = canonicalizePlaceQuery(
		filters,
		buildPlaceIndex({
			provincias,
			capitals: PROVINCIAL_CAPITALS,
			businessCities: ciudades
		})
	);
	if (canonical) throw redirect(303, buildSearchHref(canonical));

	const supabase = getAnonSupabase();

	// Provinces are auxiliary: a failed lookup (logged by the layout loader) must not
	// break the page. Without a filter the home still lists businesses; with one we
	// cannot resolve it, so `resolveProvinciaFilter` reports the problem and we list nothing.
	const { provinciaId, problem: provinciaProblem } = resolveProvinciaFilter(
		provincias,
		provincia,
		provinciasError
	);

	// A text filter made only of punctuation cannot match anything: ignoring it would list every
	// business under a chip that says the list is filtered.
	const unusableTextFilter = [ciudad, q].some((text) => text !== '' && toIlikePattern(text) === '');

	// Slug desconocido o filtro irresoluble: no buscar como si no hubiera filtro,
	// no hay nada que listar.
	const nothingToList = Boolean(provinciaProblem) || unusableTextFilter;
	const args = {
		q,
		provinciaId,
		ciudad,
		categoriaId: categories.find((c) => c.slug === categoria)?.id ?? null
	};

	const [found, productSearch] = await Promise.all([
		nothingToList ? { businesses: [], error: null } : searchBusinesses(supabase, args),
		nothingToList ? { products: [], failed: false } : searchProducts(supabase, args)
	]);

	if (found.error) throw error(500, 'No se pudieron cargar los negocios');

	// Guide for the province card: the excerpt is best effort and never breaks the page.
	const guideProvincia = provinciaId ? provincias.find((p) => p.id === provinciaId) : undefined;
	let guide: {
		provincia: { slug: string; nombre: string; region: string };
		excerpt: string;
	} | null = null;
	if (guideProvincia && provinciaId) {
		const { body, error: bodyError } = await fetchProvinceBody(supabase, provinciaId);
		if (bodyError) console.error('search: province guide failed', bodyError);
		guide = {
			provincia: {
				slug: guideProvincia.slug,
				nombre: guideProvincia.nombre,
				region: guideProvincia.region
			},
			excerpt: bodyError ? '' : markdownExcerpt(body ?? '')
		};
	}

	// The plain home only showcases the newest products, so a failure there is not worth a warning.
	return {
		searching,
		q,
		categoria,
		provincia,
		ciudad,
		guide,
		provinciaProblem,
		businesses: found.businesses,
		products: searching ? productSearch.products : productSearch.products.slice(0, HOME_PRODUCTS),
		productsFailed: searching && productSearch.failed
	};
};
