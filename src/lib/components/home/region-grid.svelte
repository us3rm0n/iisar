<script lang="ts">
	import { ArrowRight, Compass, Mountain, TreePalm, Waves } from '@lucide/svelte';
	import { REGIONS, REGION_LABELS } from '$lib/utils/provincias';
	import type { ProvinciaRegion } from '$lib/types';

	const ICONS: Record<ProvinciaRegion, typeof Waves> = {
		costa: Waves,
		sierra: Mountain,
		amazonia: TreePalm,
		insular: Compass
	};

	// Visitors look for the islands by their own name, not by the region's.
	const NAMES: Record<ProvinciaRegion, string> = { ...REGION_LABELS, insular: 'Galápagos' };
</script>

<section aria-labelledby="regiones-heading">
	<div class="mb-4 flex flex-wrap items-center justify-between gap-x-4">
		<h2 id="regiones-heading" class="text-title font-medium text-foreground">Conoce Ecuador</h2>
		<a
			href="/ecuador"
			class="inline-flex min-h-11 items-center gap-1 rounded-lg text-body font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			Ver las 24 provincias <ArrowRight class="size-4" aria-hidden="true" />
		</a>
	</div>

	<ul class="grid grid-cols-2 gap-3 lg:grid-cols-4" role="list">
		{#each REGIONS as region (region)}
			{@const Icon = ICONS[region]}
			<li class="min-w-0">
				<a
					href="/ecuador#region-{region}"
					class="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-3 text-body font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<Icon class="size-4 shrink-0" aria-hidden="true" />
					{NAMES[region]}
				</a>
			</li>
		{/each}
	</ul>
</section>
