<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	let {
		label,
		class: className,
		children
	}: { label: string; class?: ClassValue; children: Snippet } = $props();
</script>

<div class={['rounded-2xl border border-t-4 border-t-primary! bg-card p-6 shadow-sm', className]}>
	<h3 class="text-caption font-semibold tracking-widest uppercase">{label}</h3>
	{@render children()}
</div>
