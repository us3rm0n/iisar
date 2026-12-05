import { buildSearchHref } from './filters';
import type { SearchCategory } from './options';

export type CategoryChip = { label: string; href: string; active: boolean };

/** More chips than this would push the results below the first phone screen. */
const MAX_CATEGORIES = 6;

/**
 * «Todo» plus one chip per category, each a fresh search by that category alone.
 * Without categories there is nothing to choose between, so not even «Todo».
 */
export function categoryChips(categories: SearchCategory[], active: string): CategoryChip[] {
	if (categories.length === 0) return [];
	const choices = [
		{ label: 'Todo', slug: '' },
		...categories.slice(0, MAX_CATEGORIES).map((c) => ({ label: c.nombre, slug: c.slug }))
	];
	return choices.map(({ label, slug }) => ({
		label,
		href: buildSearchHref({ q: '', categoria: slug, provincia: '', ciudad: '' }),
		active: slug === active
	}));
}
