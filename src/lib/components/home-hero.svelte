<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { heroSearch } from '$lib/search/hero-search.svelte';
	import { Search, MapPin } from '@lucide/svelte';
	import { Button } from '$lib/components/ui/button';
	import CategoryChips from '$lib/components/home/category-chips.svelte';
	import { PROVINCIAL_CAPITALS } from '$lib/search/capitals';
	import { buildPlaceIndex, matchPlaces, normalizeText } from '$lib/search/places';
	import { hrefForPlace } from '$lib/search/place-href';
	import { buildSearchHref } from '$lib/search/filters';
	import type { SearchCategory, SearchProvincia, SearchCiudad } from '$lib/search/options';

	type Props = {
		categories: SearchCategory[];
		provincias: SearchProvincia[];
		ciudades?: SearchCiudad[];
		currentQ?: string;
		currentCategoria?: string;
	};

	let {
		categories = [],
		provincias = [],
		ciudades = [],
		currentQ = '',
		currentCategoria = ''
	}: Props = $props();

	// Follows the URL query on navigation; typing overrides it until the next one.
	let q = $derived(currentQ);
	let listOpen = $state(false);
	let activeIndex = $state(-1);

	const places = $derived(
		buildPlaceIndex({
			provincias,
			capitals: PROVINCIAL_CAPITALS,
			businessCities: ciudades
		})
	);

	const matches = $derived(matchPlaces(places, q, 5));
	const queryText = $derived(q.trim());
	const suggesting = $derived(listOpen && normalizeText(q).length >= 2);
	const optionCount = $derived(matches.length + 1);
	const LIST_ID = 'hero-suggestions-list';

	let searchBox = $state<HTMLElement | null>(null);

	// Tells the header when this search box leaves the screen, so it can show its own button.
	onMount(() => {
		if (!searchBox) return;
		// The sticky header (56px) covers the top of the viewport.
		const observer = new IntersectionObserver(
			([entry]) => (heroSearch.visible = entry.isIntersecting),
			{ rootMargin: '-56px 0px 0px 0px' }
		);
		observer.observe(searchBox);
		return () => {
			observer.disconnect();
			heroSearch.visible = true;
		};
	});
	// Announces the highlighted suggestion to screen readers while focus stays in the input.
	const activeId = $derived(
		suggesting && activeIndex >= 0 && activeIndex < optionCount
			? `hero-option-${activeIndex}`
			: undefined
	);

	async function go(href: string) {
		listOpen = false;
		activeIndex = -1;
		await goto(href);
	}

	function choose(index: number) {
		const place = matches[index];
		if (place) {
			go(hrefForPlace(place, { q: '', categoria: '', provincia: '', ciudad: '' }));
		} else {
			go(buildSearchHref({ q: queryText, categoria: '', provincia: '', ciudad: '' }));
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (suggesting && activeIndex >= 0) {
			choose(activeIndex);
		} else {
			await go(buildSearchHref({ q: queryText, categoria: '', provincia: '', ciudad: '' }));
		}
	}

	function onInput() {
		listOpen = true;
		activeIndex = -1;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			if (!suggesting) {
				if (normalizeText(q).length < 2) return;
				listOpen = true;
			}
			event.preventDefault();
			if (event.key === 'ArrowDown') activeIndex = (activeIndex + 1) % optionCount;
			else activeIndex = activeIndex <= 0 ? optionCount - 1 : activeIndex - 1;
		} else if (event.key === 'Enter') {
			if (suggesting && activeIndex >= 0) {
				event.preventDefault();
				choose(activeIndex);
			}
		} else if (event.key === 'Escape' && suggesting) {
			event.preventDefault();
			listOpen = false;
			activeIndex = -1;
		}
	}
</script>

<div class="mb-8 flex flex-col items-center gap-4">
	<!-- Sin overflow-hidden: la lista de sugerencias sobresale del panel. -->
	<div
		class="flex w-full flex-col items-center gap-4 rounded-3xl bg-linear-to-br from-primary to-primary-deep px-4 py-9 text-center text-primary-foreground shadow-lg sm:px-8 sm:py-14"
	>
		<h1
			class="max-w-2xl text-heading-lg leading-tight font-extrabold tracking-tight text-balance sm:text-5xl"
		>
			Encuentra productos y servicios de Ecuador
		</h1>
		<p class="max-w-md text-lead text-primary-foreground/85">
			Negocios locales a un mensaje de WhatsApp.
		</p>

		<!-- Unified Smart Search Bar -->
		<div bind:this={searchBox} class="relative mt-1 w-full max-w-xl text-left">
			<form
				method="GET"
				action="/"
				role="search"
				aria-label="Búsqueda inteligente"
				onsubmit={submit}
				class="flex w-full items-center gap-2 rounded-full border border-border bg-background p-1.5 shadow-xl transition-shadow focus-within:ring-4 focus-within:ring-white/50"
			>
				<div class="relative flex flex-1 items-center">
					<label for="hero-q" class="sr-only">Buscar negocios o lugares</label>
					<Search
						class="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
						aria-hidden="true"
					/>
					<input
						id="hero-q"
						name="q"
						bind:value={q}
						oninput={onInput}
						onkeydown={onKeydown}
						onblur={() => (listOpen = false)}
						placeholder="Ej.: Cuenca, pizza, dentista"
						autocomplete="off"
						role="combobox"
						aria-expanded={suggesting}
						aria-autocomplete="list"
						aria-controls={suggesting ? LIST_ID : undefined}
						aria-activedescendant={activeId}
						class="h-11 w-full rounded-full border-0 bg-transparent pr-3 pl-10 text-lead text-foreground outline-none placeholder:text-muted-foreground sm:text-body"
					/>
				</div>

				<Button type="submit" variant="pill" class="h-11 shrink-0 px-5 font-medium">
					<Search class="size-4" aria-hidden="true" />
					<span>Buscar</span>
				</Button>
			</form>

			<!-- Suggestions popover -->
			{#if suggesting}
				<ul
					id={LIST_ID}
					role="listbox"
					aria-label="Sugerencias de búsqueda"
					class="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-border bg-card p-1 text-left shadow-lg"
					onmousedown={(event) => event.preventDefault()}
				>
					{#each matches as place, index (place.kind + place.name)}
						<li
							id="hero-option-{index}"
							role="option"
							aria-selected={index === activeIndex}
							class="flex min-h-11 cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-body text-card-foreground transition-colors hover:bg-muted aria-selected:bg-muted"
							onclick={() => choose(index)}
							onkeydown={() => {}}
						>
							<div class="flex items-center gap-2.5">
								<MapPin class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
								<span class="font-medium text-foreground">{place.name}</span>
							</div>
							<span class="text-caption text-muted-foreground">
								{place.kind === 'provincia'
									? 'Provincia'
									: `Ciudad${place.provinciaNombre ? ` · ${place.provinciaNombre}` : ''}`}
							</span>
						</li>
					{/each}

					<li
						id="hero-option-{matches.length}"
						role="option"
						aria-selected={matches.length === activeIndex}
						class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-body text-foreground transition-colors hover:bg-muted aria-selected:bg-muted {matches.length >
						0
							? 'border-t border-border/60'
							: ''}"
						onclick={() => choose(matches.length)}
						onkeydown={() => {}}
					>
						<Search class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
						<span class="min-w-0"
							>Buscar «<strong class="font-semibold">{queryText}</strong>» en negocios y servicios</span
						>
					</li>
				</ul>
			{/if}
		</div>
	</div>

	<CategoryChips {categories} active={currentCategoria} />
</div>
