/** Publica el borrador con las mismas funciones (y reglas de seguridad) que usa el panel. */
import { buildBusinessPayload, emptyBusinessForm, resolveSlug } from '$lib/utils/business-form';
import {
	buildCatalogPayload,
	emptyCatalogForm,
	validateCatalogForm,
	type CatalogFormValues
} from '$lib/utils/catalog-form';
import type { Borrador } from './schema';

export type Repo = {
	uploadImage: (folder: string, file: File) => Promise<string>;
	insertBusiness: (payload: object) => Promise<{ id: string; slug: string }>;
	insertTrialSubscription: (businessId: string) => Promise<void>;
	updateBusiness: (id: string, payload: object) => Promise<void>;
	insertCatalogItem: (payload: object) => Promise<void>;
	insertSteps: (rows: object[]) => Promise<void>;
};

type Ref = { id: string; slug: string };
export type ContextoPublicar = { userId: string; categorias: Ref[]; provincias: Ref[] };

const idDe = (lista: Ref[], slug: string) => lista.find((r) => r.slug === slug)?.id ?? '';

export async function publicar(
	borrador: Borrador,
	fotos: File[],
	{ userId, categorias, provincias }: ContextoPublicar,
	repo: Repo
): Promise<{ slug: string; pendientes: string[] }> {
	if (!borrador.nombre.trim()) throw new Error('Ponle un nombre a tu negocio.');

	const productos = borrador.productos.map((p, orden) => {
		const form: CatalogFormValues = {
			...emptyCatalogForm(borrador.tipo),
			tipo: p.tipo,
			nombre: p.nombre,
			descripcion: p.descripcion,
			precio: p.precio,
			orden: String(orden)
		};
		const error = validateCatalogForm(form, borrador.tipo);
		if (error) throw new Error(`${p.nombre || 'Un producto'}: ${error}`);
		return { form, foto: fotos[p.foto] };
	});

	const pendientes: string[] = [];
	const intentar = async (que: string, tarea: () => Promise<unknown>) => {
		try {
			await tarea();
		} catch (e) {
			console.error(`No se pudo guardar ${que}`, e);
			pendientes.push(que);
		}
	};

	let portada = '';
	if (fotos[0]) {
		await intentar('la foto de portada', async () => {
			portada = await repo.uploadImage(`branding/${userId}`, fotos[0]);
		});
	}

	const form = {
		...emptyBusinessForm(),
		tipo: borrador.tipo,
		nombre: borrador.nombre,
		descripcion: borrador.descripcion,
		ciudad: borrador.ciudad,
		contacto: borrador.contacto,
		categoryId: idDe(categorias, borrador.categoria),
		provinciaId: idDe(provincias, borrador.provincia),
		coverUrl: portada
	};
	let negocio: { id: string; slug: string };
	try {
		negocio = await repo.insertBusiness(buildBusinessPayload(form, userId));
	} catch (e) {
		if (!(e instanceof Error && e.message.includes('businesses_slug_key'))) throw e;
		const sufijo = crypto.randomUUID().slice(0, 4);
		const slug = `${resolveSlug(form).slice(0, 35)}-${sufijo}`;
		negocio = await repo.insertBusiness(buildBusinessPayload({ ...form, slug }, userId));
	}
	const { id } = negocio;

	// La prueba gratis va primero: sin ella las reglas no dejan escribir el catálogo.
	await intentar('la prueba gratis', () => repo.insertTrialSubscription(id));
	await intentar('el horario y las condiciones', () =>
		repo.updateBusiness(id, {
			horario: borrador.horario.trim() || null,
			condiciones: borrador.condiciones.trim() || null
		})
	);
	for (const { form, foto } of productos) {
		await intentar(`el producto «${form.nombre}»`, async () => {
			const imagenUrl = foto ? await repo.uploadImage(`catalog/${id}`, foto) : '';
			await repo.insertCatalogItem(buildCatalogPayload({ ...form, imagenUrl }, id));
		});
	}
	if (borrador.pasos.length) {
		await intentar('los pasos para pedir', () =>
			repo.insertSteps(borrador.pasos.map((p, orden) => ({ business_id: id, ...p, orden })))
		);
	}

	return { slug: negocio.slug, pendientes };
}
