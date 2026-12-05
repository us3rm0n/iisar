<script lang="ts">
	import { Button } from '$lib/components/ui/button';
</script>

<section
	aria-labelledby="publicar-heading"
	class="flex flex-col items-start gap-4 rounded-xl bg-primary p-5 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:p-6"
>
	<div>
		<h2 id="publicar-heading" class="text-title font-medium">¿Tienes un negocio?</h2>
		<p class="text-body text-primary-foreground/80">Crea tu página y muestra tus productos.</p>
	</div>
	<Button
		href="/dashboard"
		data-sveltekit-reload
		variant="secondary"
		class="h-11 rounded-full px-6 focus-visible:ring-primary-foreground/60"
	>
		Publicar mi negocio
	</Button>
</section>
