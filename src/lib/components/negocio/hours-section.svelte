<script lang="ts">
	let { horario, condiciones }: { horario: string[]; condiciones: string[] } = $props();

	const blocks = $derived(
		[
			{ label: 'Horario', lines: horario },
			{ label: 'Condiciones', lines: condiciones }
		].filter((block) => block.lines.length)
	);
</script>

<section aria-labelledby="horario-heading">
	<div class="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
		<h2 id="horario-heading" class="text-center text-display font-semibold">
			Horario y condiciones
		</h2>
		<div class="mt-6 grid grid-cols-1 gap-4 sm:mt-8 md:grid-cols-2">
			{#each blocks as block (block.label)}
				<div class="rounded-lg border border-primary/20 bg-background p-5 wrap-break-word">
					<h3 class="text-caption font-semibold tracking-widest uppercase">{block.label}</h3>
					<ul class="mt-2 space-y-2 text-body text-muted-foreground" role="list">
						{#each block.lines as line, i (i)}
							<li>{line}</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</div>
</section>
