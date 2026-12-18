<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import ProductCard1 from './ProductCard1.svelte';
	import ProductCard2 from './ProductCard2.svelte';
	import ProductCard3 from './ProductCard3.svelte';
	import ProductCard4 from './ProductCard4.svelte';
	import ProductCard5 from './ProductCard5.svelte';
	import ProductCard6 from './ProductCard6.svelte';
	import ProductCard7 from './ProductCard7.svelte';
	import ProductCard8 from './ProductCard8.svelte';

	interface Props {
		product: Product;
		activeCard?: string;
		onQuickView?: (product: Product) => void;
	}

	let {
		product,
		activeCard = 'product_card_3',
		onQuickView
	}: Props = $props();

	let normalized = $derived((activeCard || 'product_card_3').toLowerCase().trim());
</script>

{#if normalized === 'product_card_1'}
	<ProductCard1 {product} {onQuickView} />
{:else if normalized === 'product_card_2'}
	<ProductCard2 {product} {onQuickView} />
{:else if normalized === 'product_card_4'}
	<ProductCard4 {product} {onQuickView} />
{:else if normalized === 'product_card_5'}
	<ProductCard5 {product} {onQuickView} />
{:else if normalized === 'product_card_6'}
	<ProductCard6 {product} {onQuickView} />
{:else if normalized === 'product_card_7'}
	<ProductCard7 {product} {onQuickView} />
{:else if normalized === 'product_card_8'}
	<ProductCard8 {product} {onQuickView} />
{:else}
	<!-- Product Card 3 is Default -->
	<ProductCard3 {product} {onQuickView} />
{/if}
