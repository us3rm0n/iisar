import { describe, expect, it } from 'vitest';
import { categoryChips } from './category-chips';

const categories = [{ id: 'c1', nombre: 'Gastronomía', slug: 'gastronomia' }];

describe('categoryChips', () => {
	it('puts «Todo» first and marks it when no category is chosen', () => {
		expect(categoryChips(categories, '')).toEqual([
			{ label: 'Todo', href: '/', active: true },
			{ label: 'Gastronomía', href: '/?categoria=gastronomia', active: false }
		]);
	});

	it('marks the chosen category', () => {
		expect(categoryChips(categories, 'gastronomia').map((c) => c.active)).toEqual([false, true]);
	});

	it('offers nothing without categories', () => {
		expect(categoryChips([], '')).toEqual([]);
	});

	it('offers the first 6 categories besides «Todo»', () => {
		const many = Array.from({ length: 8 }, (_, i) => ({
			id: `c${i}`,
			nombre: `Categoría ${i}`,
			slug: `cat-${i}`
		}));
		expect(categoryChips(many, '').map((c) => c.label)).toEqual([
			'Todo',
			...many.slice(0, 6).map((c) => c.nombre)
		]);
	});
});
