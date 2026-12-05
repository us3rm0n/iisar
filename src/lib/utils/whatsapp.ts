/**
 * Enlace de WhatsApp para los CTA de la landing.
 *
 * Puro. `contacto` se guarda como texto libre ("0991 234 567"), así que se
 * normaliza a dígitos antes de construir la URL. Devuelve `null` cuando no hay
 * un número usable, para que la vista pueda ocultar el CTA en vez de renderizar
 * un enlace roto. Un celular de Ecuador en formato local (09 y 8 dígitos más),
 * o con el 0 local escrito tras el 593, queda con el prefijo 593 que wa.me exige.
 *
 * @param message texto prellenado; se omite del URL si está vacío.
 */
export function waLink(contacto: string | null | undefined, message?: string): string | null {
	const digits = (contacto ?? '').replace(/\D/g, '');
	if (!digits) return null;

	const number = digits.replace(/^(?:5930|0)(?=9\d{8}$)/, '593');
	const base = `https://wa.me/${number}`;
	const text = message?.trim();
	return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
