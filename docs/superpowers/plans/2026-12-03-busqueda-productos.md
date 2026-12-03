# Búsqueda de productos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la búsqueda del inicio encuentre productos y servicios y los muestre como tarjetas con foto, sin que importen tildes ni mayúsculas.

**Architecture:** Dos funciones SQL (`search_products`, `search_businesses`) hacen el filtrado y el orden bajo la RLS. Un módulo `$lib/search/results.ts` las llama por RPC; la carga del inicio lo usa y la página pinta una sección nueva.

**Tech Stack:** SvelteKit (Svelte 5), Supabase/Postgres (`unaccent`), vitest, Tailwind v4, `@lucide/svelte`.

**Spec:** `docs/superpowers/specs/2026-12-03-busqueda-productos-design.md`

## Global Constraints

- Textos de la UI en español de Ecuador, de «tú», sin jerga técnica ni nombres de tablas.
- Funciones `security invoker`; solo negocios con `estado = 'activo'`.
- Texto y ciudad: subcadena literal, sin tildes ni mayúsculas; `%` y `_` no son comodines.
- Límites: 24 productos, 20 negocios. Sin paginación.
- Sin búsqueda, el inicio se ve igual que hoy.
- Sin dependencias npm nuevas. No se modifica `supabase/seed.sql`.
- Trabajo en la rama `feat/busqueda-productos`; sin push ni `supabase db push`.

## Review Focus

- Espacios de más (`  cafe   de  `): encuentra igual que con un solo espacio (Task 1).
- `%` o `_` escritos por el usuario: se buscan como texto (Task 1).
- Producto o negocio sin descripción: aparece si coincide el nombre, sin error (Task 1).
- Texto de solo signos (`((`): no lista nada y no consulta (Task 2).
- Producto sin precio no muestra precio; precio `0` muestra `$0.00` (Task 2).

---

### Task 1: Funciones de búsqueda en la base

**Files:**

- Create: `supabase/migrations/20261203000001_search_functions.sql`
- Test: `supabase/tests/search.sql`

**Interfaces:**

- Produces:
  - `public.search_products(p_q text default '', p_provincia uuid default null, p_ciudad text default '', p_categoria uuid default null) returns setof public.products_services`
  - `public.search_businesses(` mismos parámetros `) returns setof public.businesses`

- [ ] **Step 1: Crear la rama y guardar los documentos**

```bash
git switch -c feat/busqueda-productos
git add docs/superpowers
git commit -m "docs: design and plan for product search"
```

- [ ] **Step 2: Escribir la prueba `supabase/tests/search.sql`**

Todo dentro de `begin; … rollback;`. Crea dos usuarios en `auth.users` (el trigger crea sus perfiles; un negocio por cuenta). Todos los textos llevan el prefijo `zz` para no chocar con datos locales.

Datos:

- Negocio `A`: `activo`, nombre `Zz Fonda`, ciudad `Zzmantá`, provincia `manabi`, categoría `gastronomia`, sin descripción.
- Negocio `B`: `pausado`, nombre `Zzcafé Oculto`.
- Productos de `A`: `Zzcafé de altura` (`created_at` 2026-01-01, sin descripción); `Postre` con descripción `hecho con zzcafe` (2026-02-01); `Zz100% jugo`; `Zz1000 jugo`; 30 llamados `Zzlimite <n>`.
- Producto de `B`: `Zzcafé secreto`.

Después `set local role anon;` y un bloque `do $$ … $$` con estos `assert`:

```sql
assert (select array_agg(nombre) from search_products('ZZCAFE')) = array['Zzcafé de altura','Postre'];
assert (select count(*) from search_products('  zzcafe   de  ')) = 1;
assert (select array_agg(nombre) from search_products('zz100%')) = array['Zz100% jugo'];
assert (select count(*) from search_products('zz100_')) = 0;
assert (select count(*) from search_products('zzlimite')) = 24;
assert (select count(*) from search_products('zzcafe', p_ciudad => 'zzmanta')) = 2;
assert (select count(*) from search_products('zzcafe', p_provincia => (select id from provincias where slug = 'manabi'))) = 2;
assert (select count(*) from search_products('zzcafe', p_provincia => (select id from provincias where slug = 'pichincha'))) = 0;
assert (select count(*) from search_products('zzcafe', p_categoria => (select id from categories where slug = 'salud'))) = 0;
assert (select array_agg(nombre) from search_businesses('zz fonda')) = array['Zz Fonda'];
assert (select count(*) from search_businesses('zzmanta')) = 1;
assert (select count(*) from search_businesses('zzcafe')) = 0;
```

- [ ] **Step 3: Verificar que falla**

Run: `docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/search.sql`
Expected: FAIL, `function search_products(unknown) does not exist`

- [ ] **Step 4: Escribir la migración**

- `create extension if not exists unaccent with schema extensions;`
- Auxiliar `public.search_norm(t text) returns text` (`language sql stable`): `coalesce` a `''`, colapsa espacios, `btrim`, `extensions.unaccent`, `lower`.
- Las dos funciones: `language sql stable security invoker set search_path = public, extensions`. Coincidencia con `strpos(search_norm(campo), search_norm(p_q)) > 0`; un parámetro vacío o nulo no filtra.
- `search_products` hace join con `businesses` y aplica ahí `estado`, `provincia_id`, `ciudad` y `category_id`.
- Orden: primero `strpos` en `nombre` verdadero, luego `created_at desc`. `limit 24` / `limit 20`.

- [ ] **Step 5: Aplicar y verificar que pasa**

Run: `npx supabase migration up` y después el comando del Step 3.
Expected: termina en `ROLLBACK`, sin errores.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261203000001_search_functions.sql supabase/tests/search.sql
git commit -m "feat(search): accent-insensitive search functions"
```

---

### Task 2: Datos de la búsqueda y carga del inicio

**Files:**

- Create: `src/lib/search/results.ts`
- Modify: `src/routes/(app)/+page.server.ts`
- Test: `src/lib/search/results.spec.ts`, `src/routes/(app)/page-load.spec.ts` (sin prefijo `+`: SvelteKit lo reserva)

**Interfaces:**

- Consumes: las funciones RPC de la Task 1.
- Produces, en `results.ts`:

```ts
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
export function searchBusinesses(
	client: SupabaseClient,
	args: SearchArgs
): Promise<{ businesses: Business[]; error: string | null }>;
export function searchProducts(
	client: SupabaseClient,
	args: SearchArgs
): Promise<{ products: ProductResult[]; failed: boolean }>;
export function formatPrice(precio: number | null, moneda: string): string | null;
```

- La carga devuelve además `products: ProductResult[]` y `productsFailed: boolean`.

- [ ] **Step 1: Escribir `results.spec.ts`**

Cliente falso encadenable como en `src/lib/content/provincia-contenido.spec.ts`, con `rpc(name, params)`, `select` y `then`.

- `calls the product function with every filter`: `rpc` recibe `'search_products'` y `{ p_q: 'cafe', p_provincia: 'p1', p_ciudad: 'Manta', p_categoria: 'c1' }`; `select` recibe `'id,nombre,precio_estimado,moneda,imagen_url, businesses(slug,nombre,ciudad)'`.
- `maps the embedded business, as object or array`: ambas formas dan `negocio: { slug: 'fonda', nombre: 'Fonda', ciudad: 'Manta' }`.
- `drops a product without a visible business`: `businesses: null` → `products` es `[]`.
- `reports a failed product search`: error → `{ products: [], failed: true }` y `console.error` llamado.
- `lists businesses with their category`: `rpc` recibe `'search_businesses'`; `select` recibe `'id,nombre,slug,tipo,descripcion,ciudad,category_id, categories(nombre,slug)'`; con error devuelve `{ businesses: [], error: 'boom' }`.
- `formatPrice`: `(8.5,'USD')` → `'$8.50'`; `(0,'USD')` → `'$0.00'`; `(null,'USD')` → `null`; `(3,'EUR')` → `'3.00 EUR'`.

- [ ] **Step 2: Escribir `page-load.spec.ts`**

`vi.mock('$lib/supabase/helpers')` y `vi.mock('$lib/search/results')`; llama a `load` con `url` y un `parent` que entrega `searchOptions` con una categoría `{ id: 'c1', slug: 'gastronomia' }`, `provincias: []`, `ciudades: []`.

- `/` → `searchProducts` no se llama; `products: []`, `productsFailed: false`; `searchBusinesses` sí.
- `/?q=ceviche` → ambas reciben `{ q: 'ceviche', provinciaId: null, ciudad: '', categoriaId: null }`.
- `/?categoria=gastronomia` → `searchProducts` recibe `categoriaId: 'c1'`.
- Productos fallan → `productsFailed: true` y los negocios se devuelven.
- Negocios fallan → `load` rechaza con `status: 500`.
- `/?provincia=nada` y `/?q=((` → ninguna de las dos se llama; ambas listas vacías.

- [ ] **Step 3: Verificar que fallan**

Run: `pnpm test`
Expected: FAIL solo en los dos archivos nuevos (`./results` no existe).

- [ ] **Step 4: Implementar `results.ts` y adaptar la carga**

La carga reemplaza su consulta a `businesses` por `searchBusinesses` y, si `hasActiveFilters(filters)`, llama en paralelo a `searchProducts`. Se mantienen la canonicalización de lugares, la guía de provincia y la comprobación `unusableTextFilter` con `toIlikePattern`; a las funciones se les pasa el texto tal como lo entrega `parseFilters`.

- [ ] **Step 5: Verificar que pasan**

Run: `pnpm test && pnpm check`
Expected: PASS, 0 errores.

- [ ] **Step 6: Commit**

```bash
git add src/lib/search/results.ts src/lib/search/results.spec.ts "src/routes/(app)"
git commit -m "feat(search): load matching products on the home page"
```

---

### Task 3: Tarjetas de producto en el inicio

**Files:**

- Create: `src/lib/components/product-result-card.svelte`
- Modify: `src/routes/(app)/+page.svelte`, `AGENTS.md` (párrafo «Búsqueda» y conteo de tests)

**Interfaces:**

- Consumes: `ProductResult`, `formatPrice`, `data.products`, `data.productsFailed`.

- [ ] **Step 1: Crear `product-result-card.svelte`**

Prop `product: ProductResult`. Toda la tarjeta es un enlace a `/negocio/{slug}#catalogo`, con las clases de foco de `business-card.svelte`. Foto `aspect-4/3 object-cover`, `loading="lazy"`, `alt=""`; sin foto, recuadro `bg-muted` de la misma proporción con el icono `Package`. Debajo: nombre (`line-clamp-2`), precio si `formatPrice` no es `null`, y `negocio · ciudad` (sin `·` si no hay ciudad).

- [ ] **Step 2: Añadir la sección en `+page.svelte`**

- Antes de la sección de negocios, si hay productos: encabezado `Productos y servicios · {n}` y la misma rejilla que los negocios.
- Si `productsFailed`: aviso con el estilo del de provincia, texto `No pudimos buscar productos. Inténtalo de nuevo más tarde.`
- La sección de negocios se oculta cuando hay productos y ningún negocio; así «No hay resultados» solo sale con ambas listas vacías.

- [ ] **Step 3: Actualizar `AGENTS.md`**

En «Búsqueda»: las funciones RPC, la migración, `results.ts`, la prueba SQL y su comando, y que la migración se publica antes que el código. Corregir el número de tests.

- [ ] **Step 4: Verificar todo**

Run: `pnpm format && pnpm check && pnpm lint && pnpm test && pnpm build`
Expected: todo pasa.

- [ ] **Step 5: Verificar en el navegador con datos temporales**

Con un script SQL en el directorio temporal, insertar un negocio activo con dos productos (`Café de altura` con foto y precio, `Tostado` sin foto ni precio) y arrancar `pnpm dev`. Comprobar:

- `/?q=cafe` muestra la tarjeta con foto y precio, y su enlace abre el catálogo.
- Un texto que coincide en nombre y en descripción lista primero el de nombre (confirma que el orden de la función sobrevive a la respuesta de la API).
- `/?q=tostado` muestra el recuadro sin foto y no muestra «No hay resultados».
- `/` no muestra la sección de productos.
- A 375 px de ancho no hay desborde.

Borrar los datos temporales al terminar.

- [ ] **Step 6: Commit**

```bash
git add src/lib/components/product-result-card.svelte "src/routes/(app)/+page.svelte" AGENTS.md
git commit -m "feat(search): show product cards in search results"
```

## Publicación (la hace quien mantiene el proyecto)

1. `supabase db push`
2. Desplegar el código. En orden inverso, el inicio responde con error.
