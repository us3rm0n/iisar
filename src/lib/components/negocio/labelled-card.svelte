<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	let {
		label,
		class: className,
		children
	}: { label: string; class?: ClassValue; children: Snippet } = $props();
</script>

<div class={['rounded-lg border border-primary/20 bg-background p-5', className]}>
	<h3 class="text-caption font-semibold tracking-widest uppercase">{label}</h3>
	{@render children()}
</div>
