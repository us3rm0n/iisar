export type BusinessTipo = 'negocio' | 'artista' | 'lugar';
export type SubscriptionType = 'prueba' | 'mensual' | 'semestral' | 'anual';
export type SubscriptionStatus = 'pendiente' | 'aprobada' | 'rechazada' | 'vencida';
export type ProvinciaRegion = 'costa' | 'sierra' | 'amazonia' | 'insular';

export type Provincia = {
	id: string;
	slug: string;
	nombre: string;
	region: ProvinciaRegion;
	orden: number;
};

export type ProvinciaContenido = {
	provincia_id: string;
	body: string;
	updated_at: string;
	updated_by: string | null;
};

export type Business = {
	id: string;
	slug: string;
	tipo: BusinessTipo;
	nombre: string;
	descripcion: string | null;
	bio: string | null;
	vision: string | null;
	mision: string | null;
	/** Texto libre, una línea por renglón (ver `textLines`). */
	horario?: string | null;
	condiciones?: string | null;
	ciudad: string | null;
	contacto: string | null;
	estado: string;
	primary_color: string | null;
	accent_color: string | null;
	logo_url?: string | null;
	cover_url?: string | null;
	category_id: string | null;
	provincia_id: string | null;
	/**
	 * Relaciones embebidas por PostgREST. Despite being to-one embeds, the
	 * REST layer returns them as arrays — `firstRelation` normalizes the shape.
	 */
	categories?: { nombre: string; slug: string }[] | null;
	provincias?: { nombre: string; slug: string }[] | null;
};

export type Subscription = {
	id: string;
	type: SubscriptionType;
	status: SubscriptionStatus;
	total: number;
	fecha_vencimiento: string;
	fecha_maxima: string;
};

export type CatalogTipo = 'producto' | 'servicio';

export type ProductService = {
	id: string;
	tipo: CatalogTipo;
	nombre: string;
	descripcion: string | null;
	precio_estimado: number | null;
	moneda: string;
	imagen_url: string | null;
	/** Display position; only selected by the dashboard catalog. */
	orden?: number;
};

/** Métrica de la banda de estadísticas: cifra grande + rótulo. */
export type BusinessStat = {
	id: string;
	valor: string;
	etiqueta: string;
	orden: number;
};

/** Diferenciador de la banda "por qué elegirnos": número + título + descripción. */
export type BusinessHighlight = {
	id: string;
	titulo: string;
	descripcion: string;
	orden: number;
};

/** Paso para hacer un pedido: número + título + descripción. */
export type BusinessStep = {
	id: string;
	titulo: string;
	descripcion: string;
	orden: number;
};
