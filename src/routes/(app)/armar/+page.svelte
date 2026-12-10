<script lang="ts">
	import { onMount } from 'svelte';
	import { Check, Circle, LoaderCircle, Trash2 } from '@lucide/svelte';
	import FormField from '$lib/components/form-field.svelte';
	import PageHeader from '$lib/components/page-header.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { aligerarFoto, pedirBorrador } from '$lib/armar/client';
	import { publicar } from '$lib/armar/publish';
	import { MAX_FOTOS, MAX_TEXTO, type Borrador, type Paso } from '$lib/armar/schema';
	import { getCurrentUser } from '$lib/auth';
	import * as repository from '$lib/dashboard/repository';
	import type { Provincia } from '$lib/types';

	const AGENTES: { paso: Paso; nombre: string; tarea: string }[] = [
		{ paso: 'catalogar', nombre: 'Catalogador', tarea: 'mira tus fotos' },
		{ paso: 'redactar', nombre: 'Redactor', tarea: 'escribe tu página' },
		{ paso: 'revisar', nombre: 'Revisor', tarea: 'comprueba que nada sea inventado' }
	];
	const CAMPO =
		'w-full rounded-lg border border-input bg-background px-3 py-2 text-body outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

	let estado = $state<
		'cargando' | 'sin-sesion' | 'ya-tiene' | 'inicio' | 'trabajando' | 'revisar' | 'listo'
	>('cargando');
	let userId = '';
	let categorias = $state<repository.Category[]>([]);
	let provincias = $state<Provincia[]>([]);

	let texto = $state('');
	let fotos = $state<{ file: File; url: string }[]>([]);
	let paso = $state<Paso>('catalogar');
	let mensaje = $state('');
	let borrador = $state<Borrador | null>(null);
	let avisos = $state<string[]>([]);
	let error = $state('');
	let publicando = $state(false);
	let slug = $state('');
	let pendientes = $state<string[]>([]);

	const pasoActual = $derived(AGENTES.findIndex((a) => a.paso === paso));

	onMount(async () => {
		const user = await getCurrentUser();
		if (!user) return (estado = 'sin-sesion');
		userId = user.id;
		const [negocios, cats, provs] = await Promise.all([
			repository.fetchBusinesses(user.id),
			repository.fetchCategories(),
			repository.fetchProvincias()
		]);
		categorias = cats;
		provincias = provs.provincias;
		estado = negocios.length ? 'ya-tiene' : 'inicio';
	});

	async function elegirFotos(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const elegidas = [...(input.files ?? [])];
		input.value = '';
		error = '';
		for (const original of elegidas) {
			if (fotos.length >= MAX_FOTOS) {
				error = `Puedes subir hasta ${MAX_FOTOS} fotos.`;
				break;
			}
			try {
				const file = await aligerarFoto(original);
				fotos.push({ file, url: URL.createObjectURL(file) });
			} catch {
				error = `No pudimos leer «${original.name}». Usa una foto JPG o PNG.`;
			}
		}
	}

	async function armar() {
		error = '';
		paso = 'catalogar';
		mensaje = 'Enviando tus fotos…';
		estado = 'trabajando';
		try {
			await pedirBorrador(
				texto,
				fotos.map((f) => f.file),
				(evento) => {
					if (evento.tipo === 'progreso') ({ paso, mensaje } = evento);
					else if (evento.tipo === 'borrador') {
						({ borrador, avisos } = evento);
						estado = 'revisar';
					} else {
						error = evento.mensaje;
						estado = 'inicio';
					}
				}
			);
		} catch (e) {
			error = e instanceof Error ? e.message : 'No se pudo armar la página.';
			estado = 'inicio';
		}
	}

	async function publicarPagina() {
		if (!borrador) return;
		error = '';
		publicando = true;
		try {
			({ slug, pendientes } = await publicar(
				$state.snapshot(borrador),
				fotos.map((f) => f.file),
				{ userId, categorias, provincias },
				repository
			));
			estado = 'listo';
		} catch (e) {
			error = e instanceof Error ? e.message : 'No se pudo publicar.';
		} finally {
			publicando = false;
		}
	}
</script>

<svelte:head><title>Arma tu página · IISAR</title></svelte:head>

<div class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
	<PageHeader
		title="Arma tu página"
		description="Sube fotos de lo que haces, cuéntanos en dos frases y te la entregamos lista."
	/>

	{#if error}
		<p class="rounded-lg bg-destructive/10 px-3 py-2 text-body text-destructive" role="alert">
			{error}
		</p>
	{/if}

	{#if estado === 'cargando'}
		<p class="text-body text-muted-foreground">Cargando...</p>
	{:else if estado === 'sin-sesion'}
		<Card>
			<CardContent class="flex flex-col gap-3">
				<p class="text-body">Crea tu cuenta gratis para armar tu página.</p>
				<div class="flex flex-wrap gap-2">
					<Button href="/auth/register" variant="pill">Crear cuenta</Button>
					<Button href="/auth/login" variant="outline" class="h-11 px-4">Iniciar sesión</Button>
				</div>
			</CardContent>
		</Card>
	{:else if estado === 'ya-tiene'}
		<Card>
			<CardContent class="flex flex-col items-start gap-3">
				<p class="text-body">Tu cuenta ya tiene un negocio. Puedes cambiarlo desde tu panel.</p>
				<Button href="/dashboard" variant="pill">Ir a mi panel</Button>
			</CardContent>
		</Card>
	{:else if estado === 'inicio'}
		<Card>
			<CardContent class="flex flex-col gap-5">
				<div class="flex flex-col gap-2">
					<label for="fotos" class="text-body font-medium"
						>1. Fotos de tus productos o trabajos</label
					>
					<input
						id="fotos"
						type="file"
						accept="image/*"
						multiple
						onchange={elegirFotos}
						class="block w-full text-body file:mr-3 file:h-11 file:rounded-lg file:border file:border-solid file:border-input file:bg-background file:px-4 file:font-medium file:text-foreground"
					/>
					{#if fotos.length}
						<ul class="grid grid-cols-3 gap-2 sm:grid-cols-6">
							{#each fotos as foto, i (foto.url)}
								<li class="relative">
									<img
										src={foto.url}
										alt="Foto {i + 1}"
										class="aspect-square w-full rounded-lg object-cover"
									/>
									<button
										type="button"
										onclick={() => fotos.splice(i, 1)}
										aria-label="Quitar foto {i + 1}"
										class="absolute top-1 right-1 rounded-md bg-background/90 p-1.5"
									>
										<Trash2 class="size-4" aria-hidden="true" />
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
				<div class="flex flex-col gap-2">
					<label for="texto" class="text-body font-medium">2. Cuéntanos qué haces</label>
					<textarea
						id="texto"
						bind:value={texto}
						rows="4"
						maxlength={MAX_TEXTO}
						placeholder="Ej: Soy Rosa, coso uniformes y hago arreglos en Macas. Atiendo de lunes a sábado. Mi WhatsApp es 099 123 4567."
						class={CAMPO}></textarea>
					<p class="text-caption text-muted-foreground">
						Incluye tu WhatsApp y tu horario si quieres que aparezcan. Tus fotos y tu texto se
						envían a un servicio externo de inteligencia artificial para analizarlos.
					</p>
				</div>
				<Button
					variant="pill"
					onclick={armar}
					disabled={!fotos.length || !texto.trim()}
					class="self-start">Armar mi página</Button
				>
			</CardContent>
		</Card>
	{:else if estado === 'trabajando'}
		<Card>
			<CardContent class="flex flex-col gap-4" aria-live="polite">
				<ul class="flex flex-col gap-3">
					{#each AGENTES as agente, i (agente.paso)}
						<li
							class="flex items-center gap-3 text-body"
							class:text-muted-foreground={i !== pasoActual}
						>
							{#if i < pasoActual}
								<Check class="size-5" aria-hidden="true" />
							{:else if i === pasoActual}
								<LoaderCircle class="size-5 animate-spin" aria-hidden="true" />
							{:else}
								<Circle class="size-5" aria-hidden="true" />
							{/if}
							<span><strong>{agente.nombre}</strong> — {agente.tarea}</span>
						</li>
					{/each}
				</ul>
				<p class="text-caption text-muted-foreground">{mensaje} No cierres la página.</p>
			</CardContent>
		</Card>
	{:else if estado === 'revisar' && borrador}
		{#if avisos.length}
			<div class="rounded-lg border border-border bg-muted px-4 py-3 text-body">
				<p class="font-medium">Revisa esto antes de publicar:</p>
				<ul class="list-disc pl-5">
					{#each avisos as aviso (aviso)}<li>{aviso}</li>{/each}
				</ul>
			</div>
		{/if}

		<Card>
			<CardHeader><CardTitle class="text-title">Tu negocio</CardTitle></CardHeader>
			<CardContent class="flex flex-col gap-4">
				<FormField id="nombre" label="Nombre" bind:value={borrador.nombre} />
				<label class="flex flex-col gap-1.5 text-caption font-medium text-muted-foreground">
					Descripción
					<textarea bind:value={borrador.descripcion} rows="3" class="{CAMPO} text-foreground"
					></textarea>
				</label>
				<FormField id="contacto" label="WhatsApp" type="tel" bind:value={borrador.contacto} />
				<FormField id="ciudad" label="Ciudad" bind:value={borrador.ciudad} />
				<label class="flex flex-col gap-1.5 text-caption font-medium text-muted-foreground">
					Provincia
					<select bind:value={borrador.provincia} class="{CAMPO} h-11 text-foreground">
						<option value="">Sin provincia</option>
						{#each provincias as p (p.id)}<option value={p.slug}>{p.nombre}</option>{/each}
					</select>
				</label>
				<label class="flex flex-col gap-1.5 text-caption font-medium text-muted-foreground">
					Categoría
					<select bind:value={borrador.categoria} class="{CAMPO} h-11 text-foreground">
						<option value="">Sin categoría</option>
						{#each categorias as c (c.id)}<option value={c.slug}>{c.nombre}</option>{/each}
					</select>
				</label>
				<label class="flex flex-col gap-1.5 text-caption font-medium text-muted-foreground">
					Horario
					<textarea bind:value={borrador.horario} rows="2" class="{CAMPO} text-foreground"
					></textarea>
				</label>
				<label class="flex flex-col gap-1.5 text-caption font-medium text-muted-foreground">
					Condiciones (anticipos, entregas…)
					<textarea bind:value={borrador.condiciones} rows="2" class="{CAMPO} text-foreground"
					></textarea>
				</label>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle class="text-title">Tu catálogo</CardTitle>
				<p class="text-body text-muted-foreground">
					Los precios los pones tú. Si dejas uno vacío, no se muestra.
				</p>
			</CardHeader>
			<CardContent class="flex flex-col gap-5">
				{#each borrador.productos as item, i (item)}
					<div class="flex gap-3">
						<img
							src={fotos[item.foto]?.url}
							alt=""
							class="size-20 shrink-0 rounded-lg object-cover"
						/>
						<div class="flex flex-1 flex-col gap-2">
							<FormField
								id="nombre-{i}"
								label="Nombre del producto"
								hideLabel
								bind:value={item.nombre}
							/>
							<textarea
								bind:value={item.descripcion}
								aria-label="Descripción"
								rows="2"
								class={CAMPO}></textarea>
							<div class="flex items-end gap-2">
								<FormField
									id="precio-{i}"
									label="Precio en dólares"
									inputmode="decimal"
									placeholder="0.00"
									bind:value={item.precio}
									class="flex-1"
								/>
								<Button
									variant="outline"
									class="h-11 px-3"
									aria-label="Quitar {item.nombre}"
									onclick={() => borrador?.productos.splice(i, 1)}
								>
									<Trash2 aria-hidden="true" />
								</Button>
							</div>
						</div>
					</div>
				{:else}
					<p class="text-body text-muted-foreground">
						No hay productos. Podrás agregarlos desde tu panel.
					</p>
				{/each}
			</CardContent>
		</Card>

		{#if borrador.pasos.length}
			<Card>
				<CardHeader><CardTitle class="text-title">Cómo te hacen un pedido</CardTitle></CardHeader>
				<CardContent>
					<ol class="flex list-decimal flex-col gap-2 pl-5 text-body">
						{#each borrador.pasos as p, i (i)}
							<li><strong>{p.titulo}.</strong> {p.descripcion}</li>
						{/each}
					</ol>
				</CardContent>
			</Card>
		{/if}

		<div class="flex flex-wrap gap-2">
			<Button variant="pill" onclick={publicarPagina} disabled={publicando}>
				{publicando ? 'Publicando…' : 'Publicar mi página'}
			</Button>
			<Button
				variant="outline"
				class="h-11 px-4"
				disabled={publicando}
				onclick={() => (estado = 'inicio')}
			>
				Empezar de nuevo
			</Button>
		</div>
	{:else if estado === 'listo'}
		<Card>
			<CardContent class="flex flex-col items-start gap-3">
				<p class="text-title">¡Tu página ya está publicada!</p>
				<p class="text-body">Tienes 7 días de prueba gratis.</p>
				{#if pendientes.length}
					<p class="text-body">
						No pudimos guardar: {pendientes.join(', ')}. Revísalo en tu panel.
					</p>
				{/if}
				<div class="flex flex-wrap gap-2">
					<Button href="/negocio/{slug}" variant="pill">Ver mi página</Button>
					<Button href="/dashboard" variant="outline" class="h-11 px-4">Ir a mi panel</Button>
				</div>
			</CardContent>
		</Card>
	{/if}
</div>
