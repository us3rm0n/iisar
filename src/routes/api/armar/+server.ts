import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';
import { env } from '$env/dynamic/private';
import { PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_URL } from '$env/static/public';
import { crearEquipo } from '$lib/server/armar/agents';
import { equipoDemo } from '$lib/server/armar/demo';
import { crearEquipoGemini } from '$lib/server/armar/gemini';
import { atenderArmar, type Contexto } from '$lib/server/armar/handler';
import type { Equipo } from '$lib/armar/schema';
import type { RequestHandler } from './$types';

/** Consulta con el token de la persona, así que aplican sus mismas reglas de acceso. */
async function contexto(token: string): Promise<Contexto | null> {
	const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, {
		global: { headers: { Authorization: `Bearer ${token}` } },
		auth: { persistSession: false }
	});
	const { data } = await supabase.auth.getUser(token);
	if (!data.user) return null;
	const [negocios, categorias, provincias] = await Promise.all([
		supabase.from('businesses').select('id').eq('owner_id', data.user.id).limit(1),
		supabase.from('categories').select('slug,nombre').eq('activo', true),
		supabase.from('provincias').select('slug,nombre')
	]);
	if (negocios.error) throw new Error(negocios.error.message);
	return {
		tieneNegocio: negocios.data.length > 0,
		categorias: categorias.data ?? [],
		provincias: provincias.data ?? []
	};
}

/** Claude si hay clave de Anthropic; si no, Gemini. null si no hay ninguna. */
function elegirEquipo(): Equipo | null {
	if (env.ARMAR_DEMO === '1') return equipoDemo;
	if (env.ANTHROPIC_API_KEY) {
		return crearEquipo(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY }));
	}
	return env.GEMINI_API_KEY ? crearEquipoGemini(env.GEMINI_API_KEY.trim()) : null;
}

export const POST: RequestHandler = async ({ request }) => {
	const equipo = elegirEquipo();
	if (!equipo) {
		return Response.json({ message: 'Esta función todavía no está activada.' }, { status: 503 });
	}
	return atenderArmar(request, { contexto, equipo });
};
