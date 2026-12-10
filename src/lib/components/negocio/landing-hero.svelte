<script lang="ts">
	import { MessageCircle, Phone } from '@lucide/svelte';
	import LandingButton from './landing-button.svelte';

	let {
		nombre,
		eyebrow,
		blurb,
		coverUrl,
		whatsapp,
		tel
	}: {
		nombre: string;
		eyebrow: string;
		blurb: string;
		coverUrl?: string | null;
		whatsapp: string | null;
		tel: string | null;
	} = $props();
</script>

<section id="top" class="relative isolate overflow-hidden bg-primary text-primary-foreground">
	<!-- Luces de fondo: dan profundidad con cualquier color de marca. -->
	<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10">
		<div class="absolute -top-32 -right-24 size-96 rounded-full bg-white/25 blur-3xl"></div>
		<div class="absolute -bottom-40 -left-24 size-96 rounded-full bg-black/15 blur-3xl"></div>
	</div>
	<div
		class={[
			'mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-16 lg:px-8 lg:py-20',
			coverUrl && 'md:grid-cols-2 md:gap-12'
		]}
	>
		{#if coverUrl}
			<img
				src={coverUrl}
				alt=""
				class="aspect-4/3 w-full rounded-3xl object-cover shadow-2xl ring-4 ring-white/30 md:order-2"
			/>
		{/if}
		<div>
			<p
				class="inline-block rounded-full border border-primary-foreground/25 bg-white/15 px-3 py-1 text-caption font-semibold tracking-widest uppercase"
			>
				{eyebrow}
			</p>
			<h1
				class="mt-4 text-4xl leading-tight font-extrabold tracking-tight text-balance wrap-break-word sm:text-5xl lg:text-6xl"
			>
				{nombre}
			</h1>
			<p class="mt-4 max-w-xl text-base leading-relaxed sm:text-lg">{blurb}</p>
			{#if whatsapp || tel}
				<div class="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
					{#if whatsapp}
						<LandingButton
							href={whatsapp}
							tone="inverse"
							icon={MessageCircle}
							class="h-12 px-6 text-base shadow-lg">Contactar por WhatsApp</LandingButton
						>
					{/if}
					{#if tel}
						<LandingButton
							href={tel}
							tone="inverse-outline"
							icon={Phone}
							class="h-12 px-6 text-base">Llamar</LandingButton
						>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</section>
