<script lang="ts">
	import './layout.css';
	import { site } from '$lib/site';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href={site.logo} />
	<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
</svelte:head>

{@render children()}
