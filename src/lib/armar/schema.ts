/** Lo que cada agente de «Armar mi página» recibe y entrega. */
import { z } from 'zod';

export const MAX_FOTOS = 6;
export const MAX_FOTO_BYTES = 2 * 1024 * 1024;
export const MAX_TEXTO = 2000;

export const productoSchema = z.object({
	foto: z.number().int().describe('Número de la foto (empieza en 0)'),
	tipo: z.enum(['producto', 'servicio']),
	nombre: z.string(),
	descripcion: z.string()
});

export const catalogoSchema = z.object({ productos: z.array(productoSchema) });

export const fichaSchema = z.object({
	tipo: z.enum(['negocio', 'artista']),
	nombre: z.string(),
	descripcion: z.string(),
	ciudad: z.string(),
	provincia: z.string().describe('slug de la lista, o "" si no se sabe'),
	categoria: z.string().describe('slug de la lista, o "" si ninguna encaja'),
	contacto: z.string().describe('Teléfono tal como lo escribió la persona, o ""'),
	horario: z.string().describe('Una línea por renglón; "" si la persona no lo dijo'),
	condiciones: z.string().describe('Una línea por renglón; "" si la persona no las dijo'),
	pasos: z.array(z.object({ titulo: z.string(), descripcion: z.string() }))
});

export const revisionSchema = z.object({
	aprobada: z.boolean(),
	problemas: z.array(z.string())
});

export type Producto = z.infer<typeof productoSchema>;
export type Ficha = z.infer<typeof fichaSchema>;
export type Revision = z.infer<typeof revisionSchema>;

export type Foto = { mediaType: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string };
export type Opcion = { slug: string; nombre: string };
export type Entrada = {
	texto: string;
	fotos: Foto[];
	categorias: Opcion[];
	provincias: Opcion[];
};

export interface Equipo {
	catalogar(entrada: Entrada): Promise<Producto[]>;
	redactar(
		entrada: Entrada,
		productos: Producto[],
		anterior?: { ficha: Ficha; correcciones: string[] }
	): Promise<Ficha>;
	revisar(entrada: Entrada, productos: Producto[], ficha: Ficha): Promise<Revision>;
}

/** Borrador editable. El precio nace vacío: solo lo escribe la persona. */
export type Borrador = Ficha & { productos: (Producto & { precio: string })[] };

export type Paso = 'catalogar' | 'redactar' | 'revisar';

export type ArmarEvento =
	| { tipo: 'progreso'; paso: Paso; mensaje: string }
	| { tipo: 'borrador'; borrador: Borrador; avisos: string[] }
	| { tipo: 'error'; mensaje: string };
