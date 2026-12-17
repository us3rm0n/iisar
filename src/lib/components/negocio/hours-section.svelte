<script lang="ts">
	import LabelledCard from './labelled-card.svelte';

	let { horario, condiciones }: { horario: string[]; condiciones: string[] } = $props();

	const blocks = $derived(
		[
			{ label: 'Horario', lines: horario },
			{ label: 'Condiciones', lines: condiciones }
		].filter((block) => block.lines.length)
	);
</script>

<section class="bg-primary/5" aria-labelledby="horario-heading">
	<div class="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
		<h2
			id="horario-heading"
			class="text-center text-heading font-bold tracking-tight sm:text-heading-lg"
		>
			Horario y condiciones
		</h2>
		<div
			class={[
				'mx-auto mt-6 grid grid-cols-1 gap-4 sm:mt-8',
				blocks.length > 1 ? 'md:grid-cols-2' : 'max-w-xl'
			]}
		>
			{#each blocks as block (block.label)}
				<LabelledCard label={block.label} class="wrap-break-word">
					<ul class="mt-2 space-y-2 text-body text-muted-foreground" role="list">
						{#each block.lines as line, i (i)}
							<li>{line}</li>
						{/each}
					</ul>
				</LabelledCard>
			{/each}
		</div>
	</div>
</section>
