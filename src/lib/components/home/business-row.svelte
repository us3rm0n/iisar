<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import type { Business } from '$lib/types';

	type Props = {
		business: Pick<Business, 'slug' | 'nombre' | 'descripcion' | 'ciudad' | 'logo_url'>;
	};

	let { business }: Props = $props();
</script>

<a
	href="/negocio/{business.slug}"
	class="flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
>
	{#if business.logo_url}
		<img
			src={business.logo_url}
			alt=""
			class="size-12 shrink-0 rounded-md border border-border object-cover"
			loading="lazy"
		/>
	{/if}
	<div class="min-w-0 flex-1">
		<h3 class="text-body font-medium wrap-anywhere">{business.nombre}</h3>
		{#if business.descripcion}
			<p class="truncate text-body text-muted-foreground">{business.descripcion}</p>
		{/if}
		{#if business.ciudad}
			<p class="truncate text-caption text-muted-foreground">{business.ciudad}</p>
		{/if}
	</div>
	<ChevronRight class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
</a>
