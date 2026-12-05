<script lang="ts">
	import { Plus, SearchX, Store } from '@lucide/svelte';
	import BusinessCard from '$lib/components/business-card.svelte';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import type { Business } from '$lib/types';

	type Props = { businesses: Business[]; categoryCount: number };

	let { businesses, categoryCount }: Props = $props();
</script>

<section aria-labelledby="negocios-heading">
	<div class="mb-4 flex items-center justify-between">
		<h2 id="negocios-heading" class="text-title font-medium text-foreground">
			Negocios activos <span class="font-normal text-muted-foreground">· {businesses.length}</span>
		</h2>
		<Badge variant="outline" class="hidden sm:inline-flex"
			><Store aria-hidden="true" /> {categoryCount} categorías</Badge
		>
	</div>

	{#if businesses.length === 0}
		<div class="rounded-lg border border-border bg-card py-12 text-center">
			<div class="mx-auto flex max-w-md flex-col items-center gap-3 px-6">
				<span
					class="flex size-14 items-center justify-center rounded-lg bg-primary text-primary-foreground"
					><SearchX class="size-7" aria-hidden="true" /></span
				>
				<p class="text-title font-medium">No hay resultados</p>
				<p class="text-body text-muted-foreground">
					Aún no hay negocios que coincidan con tu búsqueda. Sé el primero en publicar el tuyo.
				</p>
				<Button href="/dashboard" data-sveltekit-reload variant="pill" class="mt-2"
					><Plus class="size-4" aria-hidden="true" /> Crear mi negocio</Button
				>
			</div>
		</div>
	{:else}
		<ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
			{#each businesses as business (business.id)}
				<li>
					<BusinessCard {business} />
				</li>
			{/each}
		</ul>
	{/if}
</section>
