# Portada «vitrina de productos» Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La página principal muestra productos y negocios sin tener que buscar, con un encabezado compacto en el teléfono.

**Architecture:** La carga del inicio pide productos también sin filtros (la función `search_products` ya devuelve los más recientes con texto vacío) y entrega un indicador `searching`. La vista se arma con componentes pequeños; las decisiones que se pueden probar van en funciones puras.

**Tech Stack:** SvelteKit (Svelte 5 runes), Supabase, Tailwind v4, shadcn-svelte, `@lucide/svelte`, vitest (solo entorno node).

**Spec:** `docs/superpowers/specs/2026-12-05-portada-vitrina-design.md`

## Global Constraints

- Mobile first: se diseña desde 320 px, sin desborde horizontal; objetivos táctiles de al menos 44 px (`min-h-11`).
- Clean code: componentes pequeños con una sola función, sin duplicar marcado ni lógica; comentarios solo para el porqué.
- Textos en español de Ecuador, de «tú», sin jerga; la palabra «landing» no aparece en nada que vea el usuario.
- Sin logo no se muestra nada en su lugar: ni letras ni cuadros de relleno.
- Sin cambios en la base de datos. Nunca `supabase db reset` ni `db push`; nada contra producción.
- Se conservan: publicidad (`AdsenseScript`), `data-sveltekit-reload` en enlaces a páginas sin contenido, el aviso al encabezado vía `heroSearch`, y las direcciones de búsqueda.
- Rama `feat/portada-vitrina` desde `main`. Mensajes de commit **sin** `Co-Authored-By` ni mención a Claude (pedido del usuario; prevalece sobre cualquier guía de atribución).
- No incluir en los commits `docs/superpowers/specs/2026-12-05-skeletons-carga-design.md` (sin aprobar). No hacer push.

## Review Focus

- Falla la consulta de productos en la portada sin búsqueda: la página carga, sin sección ni aviso (Task 1).
- Hay más de 8 productos: la portada muestra 8; una búsqueda los muestra todos (Task 1).
- No hay ningún negocio activo en la portada: no aparece «No hay resultados»; queda la invitación a publicar (Task 3).
- No hay categorías (falló su consulta): no se muestra un «Todo» suelto (Task 2).
- Nombre largo sin espacios, o negocio sin descripción ni ciudad, a 320 px: la fila no desborda ni deja huecos (Task 3, navegador).

---

### Task 1: Productos en la portada

**Files:**

- Modify: `src/routes/(app)/+page.server.ts`
- Modify: `src/lib/search/results.ts` (añadir `logo_url` al `select` de `searchBusinesses`)
- Test: `src/routes/(app)/page-load.spec.ts`

**Interfaces:**

- Produces: `data.searching: boolean` (`hasActiveFilters(filters)`); `data.products` (sin búsqueda: máximo 8); `data.productsFailed` (siempre `false` sin búsqueda); cada negocio trae `logo_url`.

- [ ] **Step 1: Cambiar las pruebas.** Sustituir `does not search products without filters` por las siguientes (añadir `searching: boolean` al tipo `Data`):

```ts
const manyProducts = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }));

it('shows the 8 newest products without a search', async () => {
	vi.mocked(searchProducts).mockResolvedValue({ products: manyProducts as never, failed: false });
	const data = await run('/');
	expect(searchProducts).toHaveBeenCalledWith(expect.anything(), noFilters);
	expect(data.products).toEqual(manyProducts.slice(0, 8));
	expect(data.searching).toBe(false);
});

it('keeps every product found by a search', async () => {
	vi.mocked(searchProducts).mockResolvedValue({ products: manyProducts as never, failed: false });
	const data = await run('/?q=uniforme');
	expect(data.products).toHaveLength(12);
	expect(data.searching).toBe(true);
});

it('hides a product failure on the plain home', async () => {
	vi.mocked(searchProducts).mockResolvedValue({ products: [], failed: true });
	expect(await run('/')).toMatchObject({ businesses, products: [], productsFailed: false });
});
```

En `lists nothing for %s` añadir `expect(data.searching).toBe(true);`.

- [ ] **Step 2:** Run `pnpm test -- page-load` — Expected: FAIL (`searchProducts` no se llama sin filtros; falta `searching`).
- [ ] **Step 3:** En `+page.server.ts`: buscar productos salvo `nothingToList`; constante `HOME_PRODUCTS = 8` para recortar cuando no hay búsqueda; `productsFailed` solo si `searching` (el error ya lo registra `searchProducts`). Reemplazar el comentario «Products only show up for a search…». Añadir `logo_url` al select de negocios.
- [ ] **Step 4:** Run `pnpm test` — Expected: todo PASS.
- [ ] **Step 5:** Commit `feat(home): load the newest products without a search`.

### Task 2: Encabezado compacto, categorías y regiones

**Files:**

- Create: `src/lib/search/category-chips.ts`, `src/lib/search/category-chips.spec.ts`
- Create: `src/lib/components/home/category-chips.svelte`, `src/lib/components/home/region-grid.svelte`
- Modify: `src/lib/components/home-hero.svelte`, `src/routes/(app)/+page.svelte`

**Interfaces:**

- Produces: `categoryChips(categories: SearchCategory[], active: string): { label: string; href: string; active: boolean }[]`
- Produces: `<CategoryChips {categories} active={string} />`, `<RegionGrid />` (sin props).
- `HomeHero` props quedan: `categories`, `provincias`, `ciudades?`, `currentQ?`, `currentCategoria?` (se elimina `hasActiveFilters`).

- [ ] **Step 1: Prueba**

```ts
const categories = [{ id: 'c1', nombre: 'Gastronomía', slug: 'gastronomia' }];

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
```

- [ ] **Step 2:** Run `pnpm test -- category-chips` — Expected: FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar `categoryChips` (href con `buildSearchHref`).
- [ ] **Step 4:** Run `pnpm test -- category-chips` — Expected: PASS.
- [ ] **Step 5:** `category-chips.svelte`: enlaces en forma de píldora que envuelven línea, la activa rellena y con `aria-current="true"`, `min-h-11`. Todas las categorías (hoy se cortan en 6; mantener ese tope sin contar «Todo»).
- [ ] **Step 6:** `region-grid.svelte`: sección «Conoce Ecuador» con enlace «Ver las 24 provincias» a `/ecuador`; las cuatro regiones en `grid-cols-2` (`lg:grid-cols-4`), solo icono y nombre, enlace `/ecuador#region-<id>`. Nombres desde `REGIONS`/`REGION_LABELS` (`$lib/utils/provincias`), salvo `insular`, que aquí se llama «Galápagos»; iconos `Waves`, `Mountain`, `TreePalm`, `Compass`.
- [ ] **Step 7:** `home-hero.svelte`: quitar recuadro, etiqueta, subtítulo y regiones; título exacto «Encuentra productos y servicios de Ecuador» alineado a la izquierda en el teléfono; conservar buscador, sugerencias y observador; categorías con `CategoryChips`. En `+page.svelte` ajustar las props y mostrar `<RegionGrid />` al final solo si `!data.searching`.
- [ ] **Step 8:** Run `pnpm check && pnpm test` — Expected: 0 errores, PASS.
- [ ] **Step 9:** Commit `feat(home): compact header, category chips and region grid`.

### Task 3: Secciones de la portada, barra superior y textos

**Files:**

- Create: `src/lib/components/home/business-row.svelte`, `src/lib/components/home/publish-cta.svelte`
- Modify: `src/routes/(app)/+page.svelte`, `src/lib/utils/nav.ts`, `src/lib/utils/nav.spec.ts`, `src/routes/(app)/+layout.svelte`, `src/lib/components/business-card.svelte`, `src/lib/components/dashboard/catalog-section.svelte`, `AGENTS.md`

**Interfaces:**

- Consumes: `data.searching`, `data.products`, negocios con `logo_url` (Task 1); `RegionGrid` (Task 2).
- Produces: `NavItem.shortLabel?: string`.

- [ ] **Step 1: Prueba** (dentro de `describe('navItemsFor')`):

```ts
it('shortens the login entry for phones', () => {
	const items = navItemsFor({ user: null, role: null });
	expect(items.find((i) => i.href === '/auth/login')?.shortLabel).toBe('Entrar');
});
```

- [ ] **Step 2:** Run `pnpm test -- nav` — Expected: FAIL (`undefined`).
- [ ] **Step 3:** Añadir `shortLabel` y en el layout mostrarlo bajo `sm`, `label` desde `sm`; los demás elementos quedan igual.
- [ ] **Step 4:** Run `pnpm test -- nav` — Expected: PASS.
- [ ] **Step 5:** `business-row.svelte` (`business: Pick<Business,'slug'|'nombre'|'descripcion'|'ciudad'|'logo_url'>`): enlace a `/negocio/<slug>` con logo solo si hay `logo_url`, nombre, descripción en una línea y ciudad (cada uno solo si existe), y flecha `ChevronRight` decorativa.
- [ ] **Step 6:** `publish-cta.svelte`: banda oscura (`bg-primary`) con «¿Tienes un negocio?», «Crea tu página y muestra tus productos.» y botón «Publicar mi negocio» a `/dashboard` con `data-sveltekit-reload`.
- [ ] **Step 7:** `+page.svelte`:
  - Sin búsqueda: «Productos» (sin contador, `grid-cols-2`, `lg:grid-cols-4`, `ProductResultCard`), «Negocios» (lista de `BusinessRow`, solo si hay alguno; sin insignia de categorías ni estado vacío), `PublishCta`, `RegionGrid`.
  - Con búsqueda: como hoy («Productos y servicios · n», «Negocios activos · n», `BusinessCard`, estado vacío), sin invitación ni regiones.
  - No duplicar la lista de productos entre ambos casos: cambian título y columnas.
- [ ] **Step 8:** Textos: «Ver landing» → «Ver negocio»; meta descripción termina «Cada negocio con su propia página.»; estado vacío «Aún no hay negocios que coincidan con tu búsqueda. Sé el primero en publicar el tuyo.»; en el panel «…en tu landing.» → «…en tu página.» (las dos). Verificar: `grep -rn "tu landing\|su landing\|Ver landing" src` no devuelve nada.
- [ ] **Step 9:** `AGENTS.md`: actualizar el punto «Búsqueda» (portada compacta, productos sin búsqueda, componentes en `src/lib/components/home/`) y el número de pruebas.
- [ ] **Step 10:** Run `pnpm format && pnpm check && pnpm lint && pnpm test && pnpm build` — Expected: todo pasa.
- [ ] **Step 11:** Navegador (chrome-headless-shell, servidor en `http://localhost:5173`) a 320, 375 y 1280 px en `/`, `/?q=uniforme` y `/?q=zzzz`: sin desborde horizontal; en 375×812 se ve al menos el inicio de «Productos» sin desplazarse; «Entrar» visible en el teléfono. Revisar la fila de negocio con un nombre largo sin espacios, editando el texto en el DOM, sin tocar la base.
- [ ] **Step 12:** Commit `feat(home): product showcase layout and plain wording`.

### Task 4: Marca de IISAR

**Files:**

- Create: `static/brand/logo.svg`, `static/brand/apple-touch-icon.png` (180×180), `static/brand/icon-512.png`, `static/favicon.ico` (16, 32 y 48 px; los navegadores lo piden en esa ruta)
- Modify: `src/routes/+layout.svelte`, `src/routes/(app)/+layout.svelte`, `AGENTS.md`
- Delete: `src/lib/assets/favicon.svg`

**Interfaces:**

- Produces: `site.logo = '/brand/logo.svg'` en `src/lib/site.ts`.

- [ ] **Step 1:** Crear `static/brand/logo.svg` con la opción 1, elegida por el usuario: `viewBox="0 0 64 64"`, cuadro `<rect width="64" height="64" rx="15" fill="#18181b"/>` y, para la opción 1, `<path fill="#fff" d="M32 10c-10.5 0-18 7.8-18 17.8C14 40 32 55 32 55s18-15 18-27.2C50 17.8 42.5 10 32 10z"/><circle cx="32" cy="21" r="4.2" fill="#18181b"/><rect x="28.5" y="28" width="7" height="15" rx="3.5" fill="#18181b"/>`.
- [ ] **Step 2:** Generar los PNG con `rsvg-convert -w N -h N` y el `.ico` con `magick`. El icono de 180 y 512 va sin esquinas transparentes (fondo `#18181b` completo: el teléfono recorta solo).
- [ ] **Step 3:** En el layout raíz enlazar `rel="icon"` (SVG) y `rel="apple-touch-icon"` desde `static/brand/`; borrar el favicon de plantilla.
- [ ] **Step 4:** En la barra superior, logo de 28 px (`alt=""`) junto al texto «IISAR».
- [ ] **Step 5:** `AGENTS.md`: una línea sobre `static/brand/` y cómo regenerar los iconos.
- [ ] **Step 6:** Run `pnpm format && pnpm check && pnpm lint && pnpm test && pnpm build` — Expected: todo pasa. `curl -s -o /dev/null -w '%{http_code}'` devuelve 200 para `/brand/logo.svg`, `/brand/apple-touch-icon.png` y `/favicon.ico`; a 320 px la barra no desborda.
- [ ] **Step 7:** Commit `feat(brand): IISAR logo and icons`.
