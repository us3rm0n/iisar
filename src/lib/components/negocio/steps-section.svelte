<script lang="ts">
	import type { BusinessStep } from '$lib/types';
	import { padOrdinal } from '$lib/utils/landing-bands';

	let { steps }: { steps: BusinessStep[] } = $props();
</script>

<section aria-labelledby="pasos-heading">
	<div class="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
		<h2 id="pasos-heading" class="text-center text-display font-semibold">Cómo hacer tu pedido</h2>
		<ol class="mt-8 grid grid-cols-1 gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
			{#each steps as step, i (step.id)}
				<li class="wrap-break-word">
					<span class="font-mono text-display font-bold text-muted-foreground" aria-hidden="true"
						>{padOrdinal(i + 1)}</span
					>
					<h3 class="mt-2 text-title font-semibold">{step.titulo}</h3>
					<p class="mt-2 text-body text-muted-foreground">{step.descripcion}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>
