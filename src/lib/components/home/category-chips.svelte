<script lang="ts">
	import { categoryChips } from '$lib/search/category-chips';
	import type { SearchCategory } from '$lib/search/options';

	type Props = { categories: SearchCategory[]; active: string };

	let { categories, active }: Props = $props();

	const chips = $derived(categoryChips(categories, active));
</script>

{#if chips.length > 0}
	<nav aria-label="Categorías">
		<ul class="flex flex-wrap gap-2 sm:justify-center" role="list">
			{#each chips as chip (chip.href)}
				<li class="max-w-full">
					<a
						href={chip.href}
						aria-current={chip.active ? 'true' : undefined}
						class="inline-flex min-h-11 max-w-full items-center rounded-full border border-border bg-background px-4 text-body wrap-anywhere text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:border-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground"
					>
						{chip.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/if}
