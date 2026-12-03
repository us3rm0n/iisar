# Búsqueda de productos — diseño corto

## Intención

Quien busca «ceviche» debe ver el producto con su foto, no solo el negocio. Recupera la idea
original (github.com/luserv/iisarwebsite), centrada en el producto. Hoy la búsqueda no mira el
catálogo.

## No entra

Página propia por producto, paginación, filtros por precio, productos en el inicio sin búsqueda,
cambios en el panel del dueño.

## Enfoques

- **A. Consulta directa desde la página.** Sin migración, pero respeta las tildes.
- **B. Funciones en la base de datos (elegido).** Ignora tildes y mayúsculas y prioriza el nombre.
  Cuesta una migración que debe llegar a producción antes que el código.

## Diseño

**Base de datos** (migración nueva): extensión `unaccent`; funciones `search_products` y
`search_businesses` con texto, provincia, ciudad y categoría, todos opcionales. `security invoker`
(la RLS sigue mandando) y solo negocios `activo`.

- Texto y ciudad: la frase como subcadena literal, sin tildes ni mayúsculas (`%` y `_` no son
  comodines).
- Productos: busca en nombre y descripción. Negocios: nombre, descripción y ciudad, como hoy.
- Orden: coincidencias en el nombre primero; después lo más reciente.
- Límites: 24 productos, 20 negocios.

**Inicio**

- Mobile first: se diseña primero para el teléfono; los productos van en dos columnas compactas
  desde 320 px y en tres en pantallas grandes.
- Con texto o filtros: sección «Productos y servicios» encima de «Negocios activos». Si no hay
  productos, la sección no aparece.
- Sin búsqueda: igual que hoy.
- Tarjeta: foto (o recuadro neutro), nombre, precio si existe, negocio y ciudad. Lleva a
  `/negocio/<slug>#catalogo`.
- «No hay resultados» solo cuando ambas listas están vacías.
- Si falla la consulta de productos: se registra, se muestran los negocios y un aviso de que no se
  pudieron buscar productos. Si falla la de negocios: error, como hoy.
- Provincia inexistente o filtro inutilizable: no se lista nada, como hoy.

**Publicación:** primero `supabase db push`, después el despliegue. Al revés, el inicio da error.

## Comprobación

Pruebas con vitest de la carga del inicio y la lógica nueva. Verificación en local de las funciones
con datos temporales («cafe» encuentra «Café»; un negocio no activo no aparece), porque el seed no
trae productos. `pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`.

## A criterio de quien implemente

Sin índices de texto por ahora (poco volumen). Nombres de componentes y firma exacta de las
funciones.
