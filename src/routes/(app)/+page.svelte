<script lang="ts">
	import AdsenseScript from '$lib/components/adsense-script.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import HomeHero from '$lib/components/home-hero.svelte';
	import RegionGrid from '$lib/components/home/region-grid.svelte';
	import BusinessCard from '$lib/components/business-card.svelte';
	import ProductResultCard from '$lib/components/product-result-card.svelte';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { Store, Plus, SearchX, AlertTriangle, X, ArrowRight } from '@lucide/svelte';
	import { activeFilterChips } from '$lib/search/chips';
	import { regionLabel } from '$lib/utils/provincias';

	let { data } = $props();

	const chips = $derived(
		activeFilterChips(
			{
				q: data.q,
				categoria: data.categoria,
				provincia: data.provincia,
				ciudad: data.ciudad
			},
			data.searchOptions
		)
	);

	// With products on screen an empty business list is noise, and «No hay resultados» would be false.
	const showBusinesses = $derived(data.businesses.length > 0 || data.products.length === 0);
</script>

<AdsenseScript />

<svelte:head>
	<title>iisar — Directorio de negocios y servicios de Ecuador</title>
	<meta
		name="description"
		content="Encuentra servicios locales, productos y guías de las 24 provincias de Ecuador. Cada negocio con su landing page."
	/>
</svelte:head>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
	<HomeHero
		categories={data.searchOptions.categories}
		provincias={data.searchOptions.provincias}
		ciudades={data.searchOptions.ciudades}
		currentQ={data.q}
		currentCategoria={data.categoria}
	/>

	{#if chips.length > 0}
		<div class="mb-6 flex flex-wrap items-center gap-2" aria-label="Filtros activos" role="group">
			{#each chips as chip (chip.key)}
				<a
					href={chip.removeHref}
					aria-label={`Quitar filtro: ${chip.label}`}
					class="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-muted px-4 text-body text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<span>{chip.label}</span>
					<X class="size-4 text-muted-foreground" aria-hidden="true" />
				</a>
			{/each}
			<a
				href="/"
				class="inline-flex min-h-11 items-center rounded-lg px-3 font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>Limpiar todo</a
			>
		</div>
	{/if}

	{#if data.guide}
		<Card class="mb-8 border border-border shadow-none">
			<CardContent class="flex flex-col gap-4">
				<div class="flex flex-col items-start gap-3">
					<Badge variant="outline">{regionLabel(data.guide.provincia.region)}</Badge>
					<h2 class="text-title font-medium text-foreground">
						Guía de {data.guide.provincia.nombre}
					</h2>
				</div>
				<p class="max-w-prose text-body text-muted-foreground">
					{data.guide.excerpt || 'Todavía no hay guía editorial de esta provincia.'}
				</p>
				<div>
					<Button
						href={`/ecuador/${data.guide.provincia.slug}`}
						variant="outline"
						class="h-11 px-4"
					>
						Ver la guía completa <ArrowRight class="size-4" aria-hidden="true" />
					</Button>
				</div>
			</CardContent>
		</Card>
	{/if}

	{#if data.provinciaProblem}
		<div
			class="mx-auto mb-8 flex max-w-3xl items-center gap-2 rounded-lg border border-border bg-muted px-4 py-3 text-body text-foreground"
			role="alert"
		>
			<AlertTriangle class="size-4 shrink-0" aria-hidden="true" />
			{#if data.provinciaProblem === 'lookup-failed'}
				<span>No se pudo aplicar el filtro de provincia. Inténtalo de nuevo más tarde.</span>
			{:else}
				<span>La provincia «{data.provincia}» no existe. No hay resultados para ese filtro.</span>
			{/if}
		</div>
	{/if}

	{#if data.productsFailed}
		<div
			class="mx-auto mb-8 flex max-w-3xl items-center gap-2 rounded-lg border border-border bg-muted px-4 py-3 text-body text-foreground"
			role="alert"
		>
			<AlertTriangle class="size-4 shrink-0" aria-hidden="true" />
			<span>No pudimos buscar productos. Inténtalo de nuevo más tarde.</span>
		</div>
	{/if}

	{#if data.products.length > 0}
		<section aria-labelledby="productos-heading" class="mb-8">
			<h2 id="productos-heading" class="mb-4 text-title font-medium text-foreground">
				Productos y servicios <span class="font-normal text-muted-foreground"
					>· {data.products.length}</span
				>
			</h2>
			<ul class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" role="list">
				{#each data.products as product (product.id)}
					<li class="min-w-0">
						<ProductResultCard {product} />
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if showBusinesses}
		<section aria-labelledby="negocios-heading">
			<div class="mb-4 flex items-center justify-between">
				<h2 id="negocios-heading" class="text-title font-medium text-foreground">
					Negocios activos <span class="font-normal text-muted-foreground"
						>· {data.businesses.length}</span
					>
				</h2>
				<Badge variant="outline" class="hidden sm:inline-flex"
					><Store aria-hidden="true" /> {data.searchOptions.categories.length} categorías</Badge
				>
			</div>

			{#if data.businesses.length === 0}
				<div class="rounded-lg border border-border bg-card py-12 text-center">
					<div class="mx-auto flex max-w-md flex-col items-center gap-3 px-6">
						<span
							class="flex size-14 items-center justify-center rounded-lg bg-primary text-primary-foreground"
							><SearchX class="size-7" aria-hidden="true" /></span
						>
						<p class="text-title font-medium">No hay resultados</p>
						<p class="text-body text-muted-foreground">
							Aún no hay negocios que coincidan con tu búsqueda. Sé el primero en crear tu landing.
						</p>
						<Button href="/dashboard" data-sveltekit-reload variant="pill" class="mt-2"
							><Plus class="size-4" aria-hidden="true" /> Crear mi negocio</Button
						>
					</div>
				</div>
			{:else}
				<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
					{#each data.businesses as b (b.id)}
						<li>
							<BusinessCard business={b} />
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}

	{#if !data.searching}
		<div class="mt-10">
			<RegionGrid />
		</div>
	{/if}
</div>
