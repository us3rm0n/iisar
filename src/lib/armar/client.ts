/** Lo que la página hace en el navegador: aligerar fotos y leer el progreso. */
import { supabase } from '$lib/supabase';
import type { ArmarEvento } from './schema';

/** Las fotos del móvil pesan mucho: se reducen a 1600 px antes de usarlas. */
export async function aligerarFoto(file: File): Promise<File> {
	const img = await createImageBitmap(file);
	const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
	const lienzo = document.createElement('canvas');
	lienzo.width = Math.round(img.width * escala);
	lienzo.height = Math.round(img.height * escala);
	const ctx = lienzo.getContext('2d')!;
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, lienzo.width, lienzo.height);
	ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
	const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.85));
	if (!blob) throw new Error('No se pudo leer la foto.');
	return new File([blob], 'foto.jpg', { type: 'image/jpeg' });
}

export async function pedirBorrador(
	texto: string,
	fotos: File[],
	alRecibir: (evento: ArmarEvento) => void
): Promise<void> {
	const { data } = await supabase.auth.getSession();
	const form = new FormData();
	form.set('texto', texto);
	for (const foto of fotos) form.append('fotos', foto);
	const respuesta = await fetch('/api/armar', {
		method: 'POST',
		headers: { authorization: `Bearer ${data.session?.access_token ?? ''}` },
		body: form
	});
	if (!respuesta.ok || !respuesta.body) {
		const cuerpo = await respuesta.json().catch(() => null);
		throw new Error(cuerpo?.message ?? 'No se pudo enviar. Inténtalo otra vez.');
	}

	const lector = respuesta.body.pipeThrough(new TextDecoderStream()).getReader();
	let pendiente = '';
	let terminado = false;
	while (true) {
		const { value, done } = await lector.read();
		if (done) break;
		const lineas = (pendiente + value).split('\n');
		pendiente = lineas.pop()!;
		for (const linea of lineas.filter(Boolean)) {
			const evento = JSON.parse(linea) as ArmarEvento;
			terminado ||= evento.tipo !== 'progreso';
			alRecibir(evento);
		}
	}
	if (!terminado) throw new Error('Se cortó la conexión antes de terminar.');
}
