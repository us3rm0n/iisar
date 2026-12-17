<script lang="ts">
	import { MapPin, MessageCircle } from '@lucide/svelte';
	import LandingButton from './landing-button.svelte';

	let { whatsapp, location }: { whatsapp: string; location: string | null } = $props();
</script>

<section class="px-4 py-14 sm:px-6 sm:py-20 lg:px-8" aria-labelledby="cta-heading">
	<div
		class="relative isolate mx-auto max-w-4xl overflow-hidden rounded-3xl bg-primary px-6 py-12 text-center text-primary-foreground shadow-xl sm:py-16"
	>
		<div
			aria-hidden="true"
			class="pointer-events-none absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-white/25 blur-3xl"
		></div>
		<h2 id="cta-heading" class="text-heading font-bold tracking-tight sm:text-heading-lg">
			¿Listo para consultarnos?
		</h2>
		<p class="mx-auto mt-3 max-w-xl text-base">
			Escríbenos y te contamos disponibilidad, precios y tiempos de entrega.
		</p>
		<LandingButton
			href={whatsapp}
			tone="inverse"
			icon={MessageCircle}
			class="mt-7 h-12 px-7 text-base shadow-lg">Escribir por WhatsApp</LandingButton
		>
		{#if location}
			<p class="mt-5 flex items-center justify-center gap-1.5 text-body">
				<MapPin class="size-4" aria-hidden="true" />
				{location}
			</p>
		{/if}
	</div>
</section>
