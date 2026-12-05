<script lang="ts">
	import { padOrdinal } from '$lib/utils/landing-bands';

	let { position, title, description }: { position: number; title: string; description: string } =
		$props();
</script>

<span class="font-mono text-display font-bold text-muted-foreground" aria-hidden="true"
	>{padOrdinal(position)}</span
>
<h3 class="mt-2 text-title font-semibold">{title}</h3>
{#if description}
	<p class="mt-2 text-body text-muted-foreground">{description}</p>
{/if}
