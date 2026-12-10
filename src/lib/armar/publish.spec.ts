import { describe, expect, it, vi } from 'vitest';
import { ficha, producto } from './fakes';
import { publicar, type Repo } from './publish';
import type { Borrador } from './schema';

const borrador = (cambios: Partial<Borrador> = {}): Borrador => ({
	...ficha({ horario: 'Lunes a viernes', contacto: '0991234567' }),
	productos: [{ ...producto(), precio: '12,50' }],
	...cambios
});

function repo() {
	return {
		uploadImage: vi.fn(async (folder: string) => `https://img/${folder}/a.jpg`),
		insertBusiness: vi.fn(async (p: any) => ({ id: 'neg-1', slug: p.slug as string })),
		insertTrialSubscription: vi.fn(async () => {}),
		updateBusiness: vi.fn(async () => {}),
		insertCatalogItem: vi.fn(async () => {}),
		insertSteps: vi.fn(async () => {})
	} satisfies Repo;
}

const contexto = {
	userId: 'u1',
	categorias: [{ id: 'cat-1', slug: 'moda' }],
	provincias: [{ id: 'prov-1', slug: 'morona-santiago' }]
};
const fotos = [new File(['x'], 'a.jpg', { type: 'image/jpeg' })];

describe('publicar', () => {
	it('crea el negocio con su prueba gratis, catálogo, horario y pasos', async () => {
		const r = repo();
		const resultado = await publicar(borrador(), fotos, contexto, r);

		expect(resultado).toEqual({ slug: 'costuras-rosa', pendientes: [] });
		expect(r.insertBusiness).toHaveBeenCalledWith(
			expect.objectContaining({
				owner_id: 'u1',
				nombre: 'Costuras Rosa',
				category_id: 'cat-1',
				provincia_id: 'prov-1',
				contacto: '0991234567',
				cover_url: 'https://img/branding/u1/a.jpg',
				estado: 'activo'
			})
		);
		expect(r.insertTrialSubscription).toHaveBeenCalledWith('neg-1');
		expect(r.updateBusiness).toHaveBeenCalledWith('neg-1', {
			horario: 'Lunes a viernes',
			condiciones: null
		});
		expect(r.insertCatalogItem).toHaveBeenCalledWith(
			expect.objectContaining({
				business_id: 'neg-1',
				precio_estimado: 12.5,
				imagen_url: 'https://img/catalog/neg-1/a.jpg'
			})
		);
		expect(r.insertSteps).toHaveBeenCalledWith([
			{
				business_id: 'neg-1',
				titulo: 'Escríbenos',
				descripcion: 'Cuéntanos qué necesitas.',
				orden: 0
			}
		]);
	});

	it('un precio mal escrito se avisa antes de crear nada', async () => {
		const r = repo();
		const malo = borrador({ productos: [{ ...producto(), precio: 'doce' }] });

		await expect(publicar(malo, fotos, contexto, r)).rejects.toThrow('Uniforme escolar');
		expect(r.insertBusiness).not.toHaveBeenCalled();
		expect(r.uploadImage).not.toHaveBeenCalled();
	});

	it('sin nombre no publica', async () => {
		await expect(publicar(borrador({ nombre: ' ' }), fotos, contexto, repo())).rejects.toThrow(
			'nombre'
		);
	});

	it('si otro negocio ya usa esa dirección, elige una parecida', async () => {
		const r = repo();
		r.insertBusiness.mockRejectedValueOnce(
			new Error('duplicate key value violates unique constraint "businesses_slug_key"')
		);

		const { slug } = await publicar(borrador(), fotos, contexto, r);

		expect(slug).toMatch(/^costuras-rosa-[a-z0-9]{4}$/);
	});

	it('si un producto falla, publica el resto y dice cuál faltó', async () => {
		const r = repo();
		r.insertCatalogItem.mockRejectedValueOnce(new Error('rls'));

		const { pendientes } = await publicar(borrador(), fotos, contexto, r);

		expect(pendientes).toEqual(['el producto «Uniforme escolar»']);
		expect(r.insertSteps).toHaveBeenCalled();
	});
});
