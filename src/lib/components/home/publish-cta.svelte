<script lang="ts">
	import { Sparkles } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
</script>

<section
	aria-labelledby="publicar-heading"
	class="flex flex-col items-start gap-5 rounded-3xl bg-linear-to-br from-primary to-primary-deep p-6 text-primary-foreground shadow-lg sm:flex-row sm:items-center sm:justify-between sm:p-8"
>
	<div>
		<h2 id="publicar-heading" class="text-heading font-bold tracking-tight">¿Tienes un negocio?</h2>
		<p class="mt-1 max-w-md text-lead text-primary-foreground/85">
			Sube unas fotos, cuéntanos qué haces y la inteligencia artificial arma tu página.
		</p>
	</div>
	<div class="flex flex-wrap gap-3">
		<Button
			href="/armar"
			data-sveltekit-reload
			variant="secondary"
			class="h-12 rounded-full px-6 text-lead focus-visible:ring-primary-foreground/60"
		>
			<Sparkles aria-hidden="true" /> Armar mi página
		</Button>
		<Button
			href="/dashboard"
			data-sveltekit-reload
			variant="outline"
			class="h-12 rounded-full border-primary-foreground/40 bg-transparent px-6 text-lead text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
		>
			Hacerlo a mano
		</Button>
	</div>
</section>
