<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	interface Props {
		product: Product;
		onQuickView?: (product: Product) => void;
	}

	let { product, onQuickView }: Props = $props();

	const isOutOfStock = $derived(
		!product.isPreOrder &&
			(product.inStock === false || (product.totalStock !== undefined && product.totalStock <= 0))
	);

	const discountPercent = $derived.by(() => {
		if (product.discountPercent) return product.discountPercent;
		if (product.originalPrice > product.price) {
			return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
		}
		return 0;
	});

	function formatPrice(value: number): string {
		return Number(value || 0).toLocaleString('en-US', {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		});
	}

	function handleQuickView(e: MouseEvent) {
		e.stopPropagation();
		if (onQuickView) {
			onQuickView(product);
		} else {
			goto(`/products/${product.slug}`);
		}
	}

	function handleBuyNow(e: MouseEvent) {
		e.stopPropagation();
		if (isOutOfStock) {
			toast.warning(`"${product.name}" পণ্যটি বর্তমানে স্টক আউট!`);
			return;
		}
		cart.addItem({
			id: product.id,
			name: product.name,
			price: product.price,
			originalPrice: product.originalPrice,
			image: product.image,
			category: product.categoryLabel,
			inStock: product.inStock,
			totalStock: product.totalStock,
			isPreOrder: product.isPreOrder
		});
		goto(`/products/${product.slug}`);
	}

	function handleCardClick() {
		goto(`/products/${product.slug}`);
	}
</script>

<!-- Product Card 4: Boutique Emerald Quick-View & Buy Now Card -->
<div
	onclick={handleCardClick}
	onkeydown={(e) => {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			handleCardClick();
		}
	}}
	role="button"
	tabindex="0"
	class="group bg-white border border-slate-200/90 hover:border-slate-300 transition-all duration-200 flex flex-col justify-between overflow-hidden cursor-pointer shadow-2xs hover:shadow-md h-full"
>
	<!-- 1. Square Image Area + Circular Discount Badge + Hover Quick View Bar -->
	<div class="relative aspect-square w-full bg-slate-50 overflow-hidden">
		{#if discountPercent > 0}
			<span
				class="absolute top-2.5 left-2.5 z-10 w-10 h-10 rounded-full bg-[#0f4c3a] text-white text-[11px] font-bold flex items-center justify-center shadow-sm"
			>
				-{discountPercent}%
			</span>
		{/if}

		{#if isOutOfStock}
			<span
				class="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 bg-slate-900/80 text-white text-[10px] font-bold uppercase tracking-wider"
			>
				Sold Out
			</span>
		{/if}

		<img
			src={product.image}
			alt={product.name}
			loading="lazy"
			class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
		/>

		<!-- Hover Quick View Bar -->
		<button
			type="button"
			onclick={handleQuickView}
			class="absolute inset-x-0 bottom-0 z-10 bg-[#0f4c3a]/90 hover:bg-[#0b3b2d] text-white text-[11px] font-bold uppercase tracking-[0.08em] py-2 text-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 cursor-pointer"
		>
			QUICK VIEW
		</button>
	</div>

	<!-- 2. Centered Title, Price & Full-Width BUY NOW Button -->
	<div class="p-3 sm:p-3.5 flex flex-col flex-1 justify-between text-center space-y-2.5">
		<div class="space-y-1.5">
			<h3
				class="text-xs sm:text-[13px] font-medium text-slate-700 group-hover:text-[#0f4c3a] transition-colors line-clamp-2 leading-snug min-h-[2.25rem]"
			>
				{product.name}
			</h3>

			<div class="flex items-center justify-center gap-2 flex-wrap text-xs sm:text-[13px]">
				{#if product.originalPrice > product.price}
					<span class="text-slate-400 line-through font-normal">
						৳ {formatPrice(product.originalPrice)}
					</span>
				{/if}
				<span class="font-bold text-slate-900">
					৳ {formatPrice(product.price)}
				</span>
			</div>
		</div>

		<button
			type="button"
			disabled={isOutOfStock}
			onclick={handleBuyNow}
			class="w-full py-2.5 px-3 bg-[#0f4c3a] hover:bg-[#0b3b2d] disabled:bg-slate-300 disabled:text-slate-500 text-white text-[11px] font-bold uppercase tracking-[0.08em] transition-colors cursor-pointer active:scale-[0.99]"
		>
			{isOutOfStock ? 'OUT OF STOCK' : 'BUY NOW'}
		</button>
	</div>
</div>
