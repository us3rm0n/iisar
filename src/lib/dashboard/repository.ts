import { supabase } from '$lib/supabase';
import type { Business, ProductService, Provincia, Subscription } from '$lib/types';
import { imagePath } from '$lib/utils/image-upload';

export type Category = { id: string; nombre: string; slug: string };

const BUSINESS_COLUMNS =
	'id,nombre,slug,tipo,descripcion,contacto,ciudad,estado,primary_color,logo_url,cover_url,vision,mision,category_id,categories(nombre),provincia_id,provincias(nombre,slug)';

export async function fetchCategories(): Promise<Category[]> {
	const { data } = await supabase
		.from('categories')
		.select('id,nombre,slug')
		.eq('activo', true)
		.order('nombre');
	return data ?? [];
}

export async function fetchProvincias(): Promise<{
	provincias: Provincia[];
	error: string | null;
}> {
	const { data, error } = await supabase
		.from('provincias')
		.select('id,slug,nombre,region,orden')
		.order('orden');
	return {
		provincias: error ? [] : ((data as Provincia[]) ?? []),
		error: error ? `No se pudieron cargar las provincias: ${error.message}` : null
	};
}

export async function fetchBusinesses(ownerId: string): Promise<Business[]> {
	const { data } = await supabase
		.from('businesses')
		.select(BUSINESS_COLUMNS)
		.eq('owner_id', ownerId)
		.order('created_at');
	return (data as unknown as Business[]) ?? [];
}

/** Latest subscription per business, keyed by business id. Businesses without one are omitted. */
export async function fetchLatestSubscriptions(
	businesses: Business[]
): Promise<Record<string, Subscription>> {
	const rows = await Promise.all(
		businesses.map(async ({ id }) => {
			const { data } = await supabase
				.from('subscriptions')
				.select('id,type,status,fecha_vencimiento,fecha_maxima,total')
				.eq('business_id', id)
				.order('fecha_maxima', { ascending: false })
				.limit(1)
				.maybeSingle();
			return [id, data as Subscription | null] as const;
		})
	);
	return Object.fromEntries(rows.filter((row): row is [string, Subscription] => row[1] !== null));
}

export async function insertBusiness(payload: object): Promise<{ id: string; slug: string }> {
	const { data, error } = await supabase
		.from('businesses')
		.insert(payload)
		.select('id,slug')
		.single();
	if (error) throw new Error(error.message);
	return data as { id: string; slug: string };
}

export async function insertTrialSubscription(businessId: string): Promise<void> {
	const { error } = await supabase.from('subscriptions').insert({
		business_id: businessId,
		type: 'prueba',
		total: 0,
		medio_pago: 'trial',
		status: 'aprobada'
	});
	if (error) throw new Error(`Negocio creado pero trial falló: ${error.message}`);
}

export async function updateBusiness(id: string, payload: object): Promise<void> {
	const { error } = await supabase.from('businesses').update(payload).eq('id', id);
	if (error) throw new Error(error.message);
}

/** Returns the error message, or null when the update succeeded. */
export async function setBusinessProvincia(
	businessId: string,
	provinciaId: string | null
): Promise<string | null> {
	const { error } = await supabase
		.from('businesses')
		.update({ provincia_id: provinciaId })
		.eq('id', businessId);
	return error?.message ?? null;
}

const CATALOG_COLUMNS = 'id,tipo,nombre,descripcion,precio_estimado,moneda,imagen_url,orden';

/** RLS filters rows instead of failing, so a write that matches nothing is reported here. */
const SUBSCRIPTION_HINT = 'revisa que tu suscripción esté vigente';

export async function fetchCatalog(businessId: string): Promise<ProductService[]> {
	const { data, error } = await supabase
		.from('products_services')
		.select(CATALOG_COLUMNS)
		.eq('business_id', businessId)
		.order('orden')
		.order('created_at');
	if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`);
	return (data as ProductService[]) ?? [];
}

/**
 * Uploads an image to the public `business-assets` bucket and returns its public URL.
 * `folder` is `catalog/<business id>` for catalog photos and `branding/<user id>` for logo and cover.
 */
export async function uploadImage(folder: string, file: File): Promise<string> {
	const path = imagePath(folder, file.type, crypto.randomUUID());
	const bucket = supabase.storage.from('business-assets');
	const { error } = await bucket.upload(path, file, { contentType: file.type });
	if (error) throw new Error('No se pudo subir la imagen. Inténtalo de nuevo.');
	return bucket.getPublicUrl(path).data.publicUrl;
}

export async function insertCatalogItem(payload: object): Promise<void> {
	const { error } = await supabase.from('products_services').insert(payload);
	if (error) throw new Error(error.message);
}

export async function updateCatalogItem(id: string, payload: object): Promise<void> {
	const { data, error } = await supabase
		.from('products_services')
		.update(payload)
		.eq('id', id)
		.select('id');
	if (error) throw new Error(error.message);
	if (!data?.length) throw new Error(`No se pudo guardar: ${SUBSCRIPTION_HINT}`);
}

export async function deleteCatalogItem(id: string): Promise<void> {
	const { data, error } = await supabase
		.from('products_services')
		.delete()
		.eq('id', id)
		.select('id');
	if (error) throw new Error(error.message);
	if (!data?.length) throw new Error(`No se pudo eliminar: ${SUBSCRIPTION_HINT}`);
}

export async function signOut(): Promise<void> {
	await supabase.auth.signOut();
}

export async function insertSteps(rows: object[]): Promise<void> {
	const { error } = await supabase.from('business_steps').insert(rows);
	if (error) throw new Error(error.message);
}
