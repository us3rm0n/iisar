<script lang="ts">
	import { Package } from '@lucide/svelte';
	import { formatPrice, type ProductResult } from '$lib/search/results';

	let { product }: { product: ProductResult } = $props();

	const price = $derived(formatPrice(product.precio_estimado, product.moneda));
</script>

<a
	href="/negocio/{product.negocio.slug}#catalogo"
	class="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
>
	{#if product.imagen_url}
		<img src={product.imagen_url} alt="" class="aspect-4/3 w-full object-cover" loading="lazy" />
	{:else}
		<span class="flex aspect-4/3 w-full items-center justify-center bg-muted">
			<Package class="size-8 text-muted-foreground" aria-hidden="true" />
		</span>
	{/if}
	<div class="flex flex-1 flex-col gap-1 p-3 sm:gap-2 sm:p-4">
		<h3 class="line-clamp-2 text-body font-medium wrap-break-word sm:text-title">
			{product.nombre}
		</h3>
		{#if price}<p class="font-mono text-body font-semibold">{price}</p>{/if}
		<p class="mt-auto flex flex-col text-caption text-muted-foreground sm:flex-row sm:gap-1">
			<span class="truncate">{product.negocio.nombre}</span>
			{#if product.negocio.ciudad}
				<span class="hidden sm:inline" aria-hidden="true">·</span>
				<span class="truncate sm:shrink-0">{product.negocio.ciudad}</span>
			{/if}
		</p>
	</div>
</a>
