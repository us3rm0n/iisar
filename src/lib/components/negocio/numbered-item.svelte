<script lang="ts">
	let { position, title, description }: { position: number; title: string; description: string } =
		$props();
</script>

<span
	class="flex size-11 items-center justify-center rounded-full bg-primary text-title font-bold text-primary-foreground shadow-md"
	aria-hidden="true">{position}</span
>
<h3 class="mt-4 text-title font-semibold">{title}</h3>
{#if description}
	<p class="mt-2 text-body text-muted-foreground">{description}</p>
{/if}
