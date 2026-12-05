# Portada «vitrina de productos» — diseño corto

## Intención

La página principal no convence: un bloque grande ocupa toda la primera pantalla del teléfono y los
negocios y productos quedan abajo o no aparecen. Debe mostrar qué ofrece IISAR sin tener que
buscar, y verse bien con poco contenido.

## No entra

Rediseño de la página de negocio, de Ecuador o del panel; página de «todos los productos»; negocios
destacados; subir fotos; cambios en la base de datos.

## Enfoques

- **A. Vitrina de productos (elegido).** La más cercana a la idea original; necesita fotos para lucir.
- **B. Buscador protagonista.** Llena bien la pantalla, pero obliga a decidir a quién destacar.
- **C. Explorar por lugar.** Aprovecha las guías, pero con un solo negocio queda casi vacía.

## Diseño (mobile first, desde 320 px)

**Portada sin búsqueda**, en este orden:

1. Título «Encuentra productos y servicios de Ecuador», buscador (con las sugerencias de hoy) y
   categorías: «Todo» y una por categoría. Sin recuadro grande, etiqueta superior ni subtítulo.
2. «Productos»: los 8 más recientes, en dos columnas (cuatro en pantallas grandes), con la tarjeta
   actual.
3. «Negocios»: filas compactas con nombre, descripción corta y ciudad. El logo solo si existe; sin
   letras ni cuadros de relleno.
4. «¿Tienes un negocio?» con el botón «Publicar mi negocio».
5. «Conoce Ecuador»: las cuatro regiones en dos columnas, solo nombre e icono, y el enlace a las
   24 provincias.

**Con búsqueda o filtros:** el mismo encabezado compacto y los resultados como hoy; sin la
invitación ni las regiones.

**Si no hay productos**, la sección no aparece. Si falla su consulta en la portada sin búsqueda, se
registra y se oculta sin aviso; con búsqueda, el aviso de hoy. Si falla la de negocios, error, como
hoy.

**Barra superior** (todas las páginas): en el teléfono el acceso se ve con la palabra «Entrar».

**Textos:** fuera la palabra «landing» de lo que ve el usuario («Ver negocio», «tu página»).

Se conservan la publicidad, el botón de búsqueda que aparece al desplazarse y la dirección de las
búsquedas.

## Marca (añadido después de la primera aprobación)

La pestaña muestra el logo de SvelteKit e IISAR no tiene logo. Se crea `static/brand/` con el logo
en SVG y los iconos que salen de él (favicon, icono para el teléfono de 180 px y de 512 px). La
barra superior muestra el logo junto a «IISAR»; el favicon de plantilla se elimina. La marca de
IISAR no se usa como relleno de negocios sin logo.

Logo elegido: opción 1, un punto de mapa con una «i» sobre cuadro oscuro. No
entra: manual de marca, imagen para compartir en redes ni página pública de marca.

## Comprobación

Pruebas con vitest de la carga de la portada. Navegador a 320, 375 y 1280 px, con y sin búsqueda.
`pnpm check`, `lint`, `test`, `build`.

## Decisiones propias (corrígeme)

- Sin «Ver todos» (salía en la maqueta): no existe esa página; el resto se encuentra buscando.
- Sin el cuadro de color junto al negocio (salía en la maqueta), por la regla de «sin logo, nada».
- Rama `feat/portada-vitrina` desde `main`.
