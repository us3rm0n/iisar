# Costurería Dianita Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Renombrar Dianisport Macas a Costurería Dianita con contenido de su plan de negocio y añadir a la página de negocio las secciones de pasos del pedido y de horario y condiciones.

**Architecture:** Una migración añade `business_steps` y dos columnas de texto en `businesses`. La carga de `/negocio/[slug]` las lee y dos componentes nuevos las pintan solo si hay datos. El contenido llega por un script SQL repetible.

**Tech Stack:** SvelteKit (Svelte 5), Supabase/Postgres, vitest, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-04-costureria-dianita-design.md` (los textos del apartado «Contenido» se copian tal cual).

## Global Constraints

- Mobile first: estilos base para teléfono desde 320 px; ampliar con `sm:` y `lg:`.
- Textos en español de Ecuador, de «tú», con tildes, sin jerga técnica.
- Color `#ea580c`; las secciones actuales no cambian de aspecto.
- Nada de cédula, sueldos, balances ni otros datos privados de los documentos.
- Sin dependencias nuevas. No se modifica `supabase/seed.sql` ni se ejecuta `db reset`.
- Rama `feat/costureria-dianita` desde `feat/busqueda-productos`; sin push ni comandos contra producción.
- Migraciones locales con `docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 --single-transaction < archivo` (`supabase migration up` falla en esta máquina).

## Review Focus

- Número con guiones o paréntesis (`(099) 610-2656`): se enlaza con `593` (Task 1).
- Fijo local (`072700123`) o número ya con `+593`: no se altera (Task 1).
- Horario o condiciones con líneas vacías, espacios o saltos `\r\n`: sin viñetas vacías (Task 2).
- Negocio sin datos nuevos: la página se ve como antes, sin títulos huérfanos (Task 3).
- Ejecutar el script de datos dos veces: no duplica nada (Task 4).

---

### Task 1: WhatsApp con celulares en formato local

**Files:**

- Modify: `src/lib/utils/whatsapp.ts`
- Test: `src/lib/utils/whatsapp.spec.ts`

**Interfaces:**

- Produces: `waLink(contacto: string | null | undefined, message?: string): string | null` (misma firma).

- [ ] **Step 1: Crear la rama y guardar los documentos**

```bash
git switch -c feat/costureria-dianita
git add docs/superpowers
git commit -m "docs: design and plan for Costurería Dianita"
```

- [ ] **Step 2: Escribir las pruebas**

Añadir:

```ts
it('adds the Ecuador prefix to a local mobile number', () => {
	expect(waLink('0996102656')).toBe('https://wa.me/593996102656');
	expect(waLink('(099) 610-2656')).toBe('https://wa.me/593996102656');
});

it('leaves landlines and already prefixed numbers alone', () => {
	expect(waLink('072700123')).toBe('https://wa.me/072700123');
	expect(waLink('+593 99 610 2656')).toBe('https://wa.me/593996102656');
});
```

Las pruebas actuales que esperan `https://wa.me/0991234567` pasan a esperar `https://wa.me/593991234567`; revisar igual las de `landing.spec.ts`.

- [ ] **Step 3: Verificar que fallan** — Run: `pnpm test`. Expected: FAIL por el prefijo.

- [ ] **Step 4: Implementar** — si los dígitos cumplen `^09\d{8}$`, sustituir el `0` inicial por `593`.

- [ ] **Step 5: Verificar** — Run: `pnpm test`. Expected: PASS.

- [ ] **Step 6: Commit** — `git commit -am "fix(whatsapp): add country code to local mobile numbers"`

---

### Task 2: Datos de pasos, horario y condiciones

**Files:**

- Create: `supabase/migrations/20261204000001_business_steps_hours.sql`, `supabase/tests/business-steps.sql`
- Modify: `src/lib/types.ts`, `src/lib/utils/landing.ts`, `src/routes/(negocio)/negocio/[slug]/+page.server.ts`
- Test: `src/lib/utils/landing.spec.ts`, `src/routes/(negocio)/negocio/[slug]/page-load.spec.ts`

**Interfaces:**

- Produces:
  - tabla `public.business_steps(id uuid, business_id uuid, titulo text not null, descripcion text not null, orden int not null default 0)`
  - columnas `businesses.horario text`, `businesses.condiciones text`
  - `export type BusinessStep = { id: string; titulo: string; descripcion: string; orden: number }`
  - `Business.horario?: string | null`, `Business.condiciones?: string | null`
  - `textLines(text: string | null | undefined): string[]` en `landing.ts`
  - la carga devuelve además `steps`

- [ ] **Step 1: Escribir la prueba SQL**

`begin; … rollback;`, con la estructura de `supabase/tests/search.sql`: dos usuarios, un negocio `activo` y uno `pausado` (prefijo `zz`), un paso en cada uno, creados como `postgres`. Después comprobar:

- como `anon`: se ve 1 de los dos pasos `zz`; un `insert` falla.
- como `authenticated` con `set local request.jwt.claims` del dueño del negocio activo, sin suscripción: `insert` falla.
- con una suscripción `aprobada` vigente (insertada como `postgres`): el mismo `insert` funciona.

Cada fallo esperado se captura con un bloque `begin … exception when insufficient_privilege then null; end` y un `raise exception` si el `insert` pasó.

- [ ] **Step 2: Verificar que falla** — Run: `docker exec -i supabase_db_iisar psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/business-steps.sql`. Expected: FAIL, `relation "public.business_steps" does not exist`.

- [ ] **Step 3: Escribir y aplicar la migración**

Copiar de `20250831000006_landing_bands.sql` la forma de `business_highlights` (índice `(business_id, orden)`, RLS, políticas `business_steps_select` y `business_steps_write_gated`). `alter table public.businesses add column if not exists horario text, add column if not exists condiciones text;`

- [ ] **Step 4: Verificar** — Run: el comando del Step 2. Expected: `ROLLBACK` sin errores.

- [ ] **Step 5: Escribir las pruebas de vitest**

En `landing.spec.ts`:

```ts
expect(textLines(' Lunes a viernes \r\n\n  Sábados  \n')).toEqual(['Lunes a viernes', 'Sábados']);
expect(textLines(null)).toEqual([]);
expect(textLines('   ')).toEqual([]);
```

`page-load.spec.ts` (con `vi.mock('$lib/supabase/helpers')` y un cliente encadenable falso por tabla):

- devuelve `steps` leídos de `business_steps` con `select('id,titulo,descripcion,orden')`, filtrados por `business_id` y ordenados por `orden`.
- el `select` de `businesses` incluye `horario,condiciones`.
- si falla `business_steps`: `steps: []`, `console.error` llamado, sin lanzar.
- negocio inexistente: rechaza con `status: 404`.

- [ ] **Step 6: Verificar que fallan** — Run: `pnpm test`. Expected: FAIL (`textLines` no existe, `steps` indefinido).

- [ ] **Step 7: Implementar** tipos, `textLines` y la carga (la consulta de pasos va en el `Promise.all` junto a las bandas, con su mismo manejo de error).

- [ ] **Step 8: Verificar** — Run: `pnpm test && pnpm check`. Expected: PASS, 0 errores.

- [ ] **Step 9: Commit** — `git add supabase src && git commit -m "feat(negocio): order steps, opening hours and terms data"`

---

### Task 3: Secciones nuevas en la página de negocio

**Files:**

- Create: `src/lib/components/negocio/steps-section.svelte`, `src/lib/components/negocio/hours-section.svelte`
- Modify: `src/routes/(negocio)/negocio/[slug]/+page.svelte`, `AGENTS.md`

**Interfaces:**

- Consumes: `data.steps: BusinessStep[]`, `business.horario`, `business.condiciones`, `textLines`, `padOrdinal`.
- Produces: `StepsSection` (prop `steps: BusinessStep[]`), `HoursSection` (props `horario: string[]`, `condiciones: string[]`).

- [ ] **Step 1: Crear `steps-section.svelte`** — encabezado `Cómo hacer tu pedido`; lista `<ol>` con número `padOrdinal(i + 1)`, título y descripción; una columna, `sm:grid-cols-2`, `lg:grid-cols-3`; contenedor y tipografía como `highlights-band.svelte`.

- [ ] **Step 2: Crear `hours-section.svelte`** — encabezado `Horario y condiciones`; bloques `Horario` y `Condiciones` en tarjetas como las de `story-section.svelte`, una columna y `md:grid-cols-2`; cada bloque solo si tiene líneas.

- [ ] **Step 3: Integrar en la página** — orden: historia, catálogo, pasos, «Por qué elegirnos», horario, contacto. `StepsSection` solo con pasos; `HoursSection` solo si alguna lista tiene líneas.

- [ ] **Step 4: Actualizar `AGENTS.md`** — secciones, tabla, columnas, conversión de WhatsApp, script de datos, orden de publicación, número de pruebas.

- [ ] **Step 5: Verificar** — Run: `pnpm format && pnpm check && pnpm lint && pnpm test && pnpm build`. Expected: todo pasa.

- [ ] **Step 6: Commit** — `git add src AGENTS.md docs && git commit -m "feat(negocio): show order steps, opening hours and terms"`

---

### Task 4: Contenido de Costurería Dianita

**Files:**

- Create: `supabase/data/costureria-dianita.sql`

**Interfaces:**

- Consumes: la tabla y columnas de la Task 2.

- [ ] **Step 1: Escribir el script**

Una transacción. Busca el negocio por `slug in ('dianisport-macas','costureria-dianita')` y falla con `raise exception` si no existe. Actualiza nombre, `slug = 'costureria-dianita'`, descripción, misión, visión, ciudad, contacto `+593 99 610 2656`, horario y condiciones. Reemplaza `business_stats`, `business_highlights` y `business_steps`. Inserta cada producto solo si no existe otro con ese nombre en el negocio. No toca dueño, estado, colores, categoría ni provincia.

Textos: los del spec. Descripciones que el spec no fija:

| Elemento                    | Descripción                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------- |
| Uniforme de fútbol          | Confeccionado a medida, con nombres, números y escudo de tu equipo.                 |
| Uniforme de básquet         | Prendas a la medida de tu equipo, con tus colores y numeración.                     |
| Uniforme de vóley           | Diseño personalizado con los colores y la identidad de tu equipo.                   |
| Uniforme de atletismo       | Prendas ligeras confeccionadas según tus tallas y colores.                          |
| Uniforme corporativo        | Uniformes deportivos para empresas e instituciones, con tu logo.                    |
| Personalización total       | Cada uniforme se diseña a medida y refleja la identidad de tu equipo o institución. |
| Calidad artesanal           | Supervisamos cada etapa para asegurar durabilidad y buen acabado.                   |
| Asesoría en diseño          | Te orientamos en colores, tipografías y escudos sin costo adicional.                |
| Entrega en 7 a 10 días      | Planificamos tu pedido para entregarlo a tiempo.                                    |
| Precios accesibles          | Entre $25 y $45 según el diseño, con descuentos desde 10 unidades.                  |
| Calificación artesanal JNDA | La Junta Nacional de Defensa del Artesano avala nuestro trabajo.                    |

Los cinco productos: `tipo = 'producto'`, sin precio ni imagen, `orden` 1–5.

- [ ] **Step 2: Aplicar dos veces y contar**

Run: el comando de migraciones locales con este archivo, dos veces; luego contar por negocio.
Expected: 4 cifras, 6 ventajas, 6 pasos, 5 productos; slug `costureria-dianita`.

- [ ] **Step 3: Verificar en el navegador**

Con `pnpm dev`, a 320, 375 y 1280 px en `/negocio/costureria-dianita`: sin desborde horizontal; se ven las secciones en el orden de la Task 3; los enlaces de WhatsApp apuntan a `wa.me/593996102656`. `/negocio/demo-cafeteria` (sin datos nuevos) no muestra las secciones nuevas. `/?q=futbol` muestra el producto.

- [ ] **Step 4: Verificar todo** — Run: `pnpm check && pnpm lint && pnpm test && pnpm build`. Expected: todo pasa.

- [ ] **Step 5: Commit** — `git add supabase/data AGENTS.md && git commit -m "content: Costurería Dianita data script"`

## Publicación (la hace quien mantiene el proyecto)

1. `supabase db push`
2. Desplegar el código.
3. Ejecutar `supabase/data/costureria-dianita.sql` en el editor SQL de producción.
