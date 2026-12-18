<script lang="ts">
	import Showcase1 from './Showcase1.svelte';
	import Showcase2 from './Showcase2.svelte';
	import Showcase3 from './Showcase3.svelte';
	import Showcase4 from './Showcase4.svelte';
	import Showcase5 from './Showcase5.svelte';
	import Showcase6 from './Showcase6.svelte';
	import Showcase7 from './Showcase7.svelte';

	interface Props {
		activeShowcase?: string;
		carousels?: any[];
	}

	let { activeShowcase = 'showcase_1', carousels = [] }: Props = $props();

	let normalized = $derived((activeShowcase || 'showcase_1').toLowerCase().trim());
</script>

{#if carousels && carousels.length > 0}
	{#if normalized === 'showcase_2'}
		<!-- Showcase 2: Split Grid (2 banners side by side) -->
		<Showcase2 {carousels} />
	{:else if normalized === 'showcase_3'}
		<!-- Showcase 3: Full Image Only Hero -->
		<Showcase3 {carousels} />
	{:else if normalized === 'showcase_4'}
		<!-- Showcase 4: Notched Cinema Stage & Interactive Bento Playlist -->
		<Showcase4 {carousels} />
	{:else if normalized === 'showcase_5'}
		<!-- Showcase 5: Panoramic Center-Stage Peek Carousel & Glass Dock -->
		<Showcase5 {carousels} />
	{:else if normalized === 'showcase_6'}
		<!-- Showcase 6: Unobstructed Split Architectural Bento & Up-Next Hero -->
		<Showcase6 {carousels} />
	{:else if normalized === 'showcase_7'}
		<!-- Showcase 7: Spatial Obsidian-Glass & Dual-Contrast Bento Hero -->
		<Showcase7 {carousels} />
	{:else}
		<!-- Showcase 1 (default): Carousel Hero with text -->
		<Showcase1 {carousels} />
	{/if}
{/if}
