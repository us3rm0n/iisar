<script lang="ts">
	import { MessageCircle, Tag } from '@lucide/svelte';
	import { Badge } from '$lib/components/ui/badge';
	import type { ProductService } from '$lib/types';
	import LandingButton from './landing-button.svelte';

	let { product, inquiryHref }: { product: ProductService; inquiryHref: string | null } = $props();
</script>

<article
	class="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
>
	{#if product.imagen_url}
		<div class="overflow-hidden">
			<img
				src={product.imagen_url}
				alt=""
				class="aspect-4/3 w-full object-cover transition duration-500 group-hover:scale-105"
				loading="lazy"
			/>
		</div>
	{/if}
	<div class="flex flex-1 flex-col gap-2 p-5">
		<Badge variant="secondary" class="gap-1 self-start capitalize"
			><Tag class="size-3" /> {product.tipo}</Badge
		>
		<h3 class="text-title font-semibold wrap-break-word">{product.nombre}</h3>
		{#if product.descripcion}
			<p class="text-body text-muted-foreground">{product.descripcion}</p>
		{/if}
		<div class="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
			{#if product.precio_estimado}
				<p class="text-heading font-bold tracking-tight">
					${Number(product.precio_estimado).toFixed(2)}
					<span class="text-caption font-normal text-muted-foreground">{product.moneda}</span>
				</p>
			{:else}
				<p class="text-body text-muted-foreground">Precio a consultar</p>
			{/if}
			{#if inquiryHref}
				<LandingButton href={inquiryHref} tone="brand" icon={MessageCircle} class="px-5"
					>Consultar</LandingButton
				>
			{/if}
		</div>
	</div>
</article>
