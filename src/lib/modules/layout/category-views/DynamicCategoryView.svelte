<script lang="ts">
	import CategoryView1 from './CategoryView1.svelte';
	import CategoryView2 from './CategoryView2.svelte';
	import CategoryView3 from './CategoryView3.svelte';
	import CategoryView4 from './CategoryView4.svelte';
	import CategoryView5 from './CategoryView5.svelte';
	import CategoryView6 from './CategoryView6.svelte';

	interface Props {
		activeCategory?: string;
		categories?: any[];
	}

	let { activeCategory = 'category_1', categories = [] }: Props = $props();

	let normalized = $derived((activeCategory || 'category_1').toLowerCase().trim());
</script>

{#if normalized === 'none'}
	<!-- Admin selected 'None': category section hidden -->
{:else if normalized === 'category_2'}
	<CategoryView2 {categories} />
{:else if normalized === 'category_3'}
	<CategoryView3 {categories} />
{:else if normalized === 'category_4'}
	<CategoryView4 {categories} />
{:else if normalized === 'category_5'}
	<CategoryView5 {categories} />
{:else if normalized === 'category_6'}
	<CategoryView6 {categories} />
{:else}
	<!-- Category View 1 is Default -->
	<CategoryView1 {categories} />
{/if}
