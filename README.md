# IISAR · Arma tu página

**Sube fotos de lo que haces, cuéntalo en dos frases y recibe la página de tu negocio publicada.**

## El problema

Muchos negocios pequeños de Ecuador (una costurera, un comedor, un taller) no tienen dónde
mostrar lo que venden. Armar una página pide escribir textos, ordenar un catálogo y llenar
formularios, y ahí la mayoría abandona.

## Cómo se usa

1. Crea una cuenta y entra a `/armar`.
2. Sube hasta 6 fotos y escribe, por ejemplo: «Coso uniformes en Macas, mi WhatsApp es 099 123 4567».
3. Revisa el borrador y pon tus precios.
4. Toca «Publicar mi página». Queda en `/negocio/tu-negocio`, con catálogo y botón de WhatsApp.

## Cómo usamos agentes de IA

Tres agentes trabajan en cadena, sobre Google Gemini o sobre Claude según la clave configurada:

| Agente      | Trabajo                                                                                                                                                  |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalogador | Mira cada foto y crea el producto con nombre y descripción                                                                                               |
| Redactor    | Escribe la presentación, los pasos para pedir, el horario y las condiciones                                                                              |
| Revisor     | Compara todo con lo que la persona escribió y subió. Si hay algo inventado, el redactor corrige una vez; lo que quede en duda se le muestra a la persona |

Además, hay reglas en código que no dependen de que la IA obedezca: el precio siempre lo escribe
la persona, un teléfono solo se publica si ella lo escribió, y nada se publica sin que lo revise.

Código: [`src/lib/armar`](src/lib/armar) y [`src/lib/server/armar`](src/lib/server/armar).

## Qué existía antes

IISAR (directorio, cuentas, panel y página de negocio) ya existía. Para este reto se construyó
«Arma tu página»: los agentes, su endpoint, la pantalla `/armar` y la publicación del borrador.

## Ejecutarlo en tu computadora

Necesitas Node, pnpm y Docker.

```sh
pnpm install
npx supabase start          # base de datos local
cp .env.example .env        # completa las claves con `npx supabase status`
pnpm dev
```

Para «Arma tu página», pon `GEMINI_API_KEY` o `ANTHROPIC_API_KEY` en `.env`, o `ARMAR_DEMO=1` para probar el
recorrido con textos de ejemplo y sin clave.

```sh
pnpm test
```

Más detalles técnicos en [AGENTS.md](AGENTS.md).
