/**
 * Enlace de WhatsApp para los CTA de la landing.
 *
 * Puro. `contacto` se guarda como texto libre ("0991 234 567"), así que se
 * normaliza a dígitos antes de construir la URL. Devuelve `null` cuando no hay
 * un número usable, para que la vista pueda ocultar el CTA en vez de renderizar
 * un enlace roto. Un celular de Ecuador en formato local (09 y 8 dígitos más)
 * recibe el prefijo 593, que wa.me exige.
 *
 * @param message texto prellenado; se omite del URL si está vacío.
 */
export function waLink(contacto: string | null | undefined, message?: string): string | null {
	const digits = (contacto ?? '').replace(/\D/g, '');
	if (!digits) return null;

	const number = /^09\d{8}$/.test(digits) ? `593${digits.slice(1)}` : digits;
	const base = `https://wa.me/${number}`;
	const text = message?.trim();
	return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
