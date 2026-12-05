# Costurería Dianita y mejoras a la página de negocio — diseño corto

## Intención

Dianisport Macas pasa a llamarse **Costurería Dianita**. Ofrece lo mismo; su página debe reflejar
el plan de negocio (misión, visión, proceso, horario), corregir errores y verse rediseñada.

## No entra

Rediseño visual de las secciones actuales, formularios en el panel para los campos nuevos, fotos o
logo, cambio de color (sigue `#ea580c`), cédula, sueldos, balances u otro dato privado de los
documentos.

## Enfoques

- **A. Solo contenido.** Rápido, pero se ve casi igual y no hay lugar para proceso ni horario.
- **B. Contenido y dos secciones nuevas en la plantilla (elegido).** Sirven a todos los negocios;
  requiere migración.
- **C. Página a medida.** Plantilla aparte que mantener; contraria a un directorio.

## Diseño

**Base de datos** (migración nueva): tabla `business_steps` (título, descripción, orden) con las
mismas reglas de acceso que `business_highlights`; columnas de texto `horario` y `condiciones` en
`businesses`, un punto por línea.

**Página de negocio** (mobile first, desde 320 px):

1. Portada, cifras, misión y visión, catálogo (como hoy).
2. **«Cómo hacer tu pedido»** (nuevo): pasos numerados.
3. «Por qué elegirnos» (como hoy).
4. **«Horario y condiciones»** (nuevo).
5. Contacto y pie (como hoy).

Las secciones nuevas solo aparecen si hay datos. Si falla la consulta de pasos, la página carga sin
esa sección.

**WhatsApp:** un celular ecuatoriano en formato local (10 dígitos que empiezan en `09`) se enlaza
con `593`. Los demás números quedan igual.

**Datos:** un script SQL en `supabase/data/costureria-dianita.sql`, repetible sin duplicar, que
renombra el negocio actual (dirección `/negocio/costureria-dianita`; la antigua deja de funcionar)
y carga el contenido de abajo. Se aplica en local; en producción lo ejecuta quien mantiene el
proyecto.

**Publicación:** primero la migración, después el código (al revés, las páginas de negocio dan
«no encontrado»), y por último el script de datos.

## Contenido

- **Contacto:** +593 99 610 2656. Ciudad: Macas.
- **Descripción:** Confección artesanal de uniformes deportivos personalizados para equipos
  barriales, instituciones educativas y empresas en Macas y Morona Santiago.
- **Misión:** Costurería Dianita confecciona uniformes deportivos de calidad, combinando técnica
  artesanal y materiales de alto rendimiento, para satisfacer las necesidades de equipos
  deportivos, instituciones educativas y empresas, ofreciendo productos personalizados que
  fortalecen la identidad y el espíritu de equipo de nuestros clientes.
- **Visión:** Para el año 2030, Costurería Dianita será reconocida como la empresa artesanal de
  confección deportiva de mayor confianza en Macas, distinguida por la calidad de sus productos, la
  puntualidad en sus entregas y la capacidad de innovar en diseño, expandiendo su presencia a nivel
  nacional y convirtiéndose en referente del emprendimiento artesanal ecuatoriano.
- **Cifras:** `$25–$45` precio por uniforme · `5` líneas de uniformes · `7–10` días de entrega ·
  `100%` personalizado.
- **Catálogo** (sin foto ni precio individual): uniformes de fútbol, básquet, vóley, atletismo y
  corporativos.
- **Pasos:** Cuéntanos tu pedido (deporte, cantidad, tallas, colores) · Aprueba el diseño
  (propuesta digital y orden de trabajo firmada) · Confirma con el 50 % de anticipo · Confección y
  personalización (corte, costura, bordado, sublimación y estampado) · Control de calidad · Entrega
  (pagas el saldo y recibes factura electrónica).
- **Por qué elegirnos:** Personalización total · Calidad artesanal · Asesoría en diseño sin costo
  adicional · Entrega en 7 a 10 días · Precios accesibles, con descuentos desde 10 unidades ·
  Calificación artesanal JNDA.
- **Horario:** Lunes a viernes de 8h00 a 17h00 · Sábados de 9h00 a 13h00.
- **Condiciones:** Anticipo del 50 % al confirmar · Los cambios a un diseño aprobado tienen costo
  adicional · Reemplazo sin costo de prendas defectuosas dentro de 15 días · Descuento si la
  entrega se retrasa · Tus diseños son tuyos: no se reproducen sin tu autorización.

## Comprobación

Pruebas con vitest para WhatsApp, la carga de la página y la lógica de las secciones; prueba SQL
de acceso a `business_steps`; navegador a 320, 375 y 1280 px. `pnpm check`, `lint`, `test`,
`build`.

## A criterio de quien implemente

Rama `feat/costureria-dianita` a partir de `feat/busqueda-productos`. Nombres y aspecto de los
componentes, siguiendo las bandas actuales.
