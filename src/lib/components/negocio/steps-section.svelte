<script lang="ts">
	import type { BusinessStep } from '$lib/types';
	import NumberedItem from './numbered-item.svelte';

	let { steps }: { steps: BusinessStep[] } = $props();
</script>

<section aria-labelledby="pasos-heading">
	<div class="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
		<h2 id="pasos-heading" class="text-center text-display font-semibold">Cómo hacer tu pedido</h2>
		<ol
			class="mt-8 grid grid-cols-1 gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3"
			role="list"
		>
			{#each steps as step, i (step.id)}
				<li class="wrap-break-word">
					<NumberedItem position={i + 1} title={step.titulo} description={step.descripcion} />
				</li>
			{/each}
		</ol>
	</div>
</section>
