<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import { Heart, ShoppingBag, Eye, Star, Check } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	interface Props {
		product: Product;
		onQuickView?: (product: Product) => void;
		/** ট্রান্সপারেন্ট PNG ছবির ক্ষেত্রে true দিলে ছবিটি কার্ডের বর্ডার ছাড়িয়ে ৩ডি পপ-আউট হবে */
		popOutImage?: boolean;
		/** অপশনাল কালার সোয়াচ ডটস (না দিলে ডিফল্ট ৩টি প্রিমিয়াম টোন দেখাবে) */
		swatches?: string[];
	}

	let {
		product,
		onQuickView,
		popOutImage = false,
		swatches = ['#222629', '#cbb595', '#889b82']
	}: Props = $props();

	let selectedSwatch = $state(0);
	let isWishlisted = $state(false);
	let isAdded = $state(false);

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
		return Number(value || 0).toLocaleString('en-IN');
	}

	function handleCardClick() {
		goto(`/products/${product.slug || product.id}`);
	}

	function handleWishlist(e: MouseEvent) {
		e.stopPropagation();
		isWishlisted = !isWishlisted;
	}

	function handleQuickView(e: MouseEvent) {
		e.stopPropagation();
		if (onQuickView) {
			onQuickView(product);
		} else {
			handleCardClick();
		}
	}

	function handleAddToCart(e: MouseEvent) {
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
		isAdded = true;
		setTimeout(() => {
			isAdded = false;
		}, 1400);
	}
</script>

<!-- Product Card 5: Glassmorphic Studio Showcase Card (Supports 4-Corner & Transparent PNG Images) -->
<div
	role="link"
	tabindex="0"
	onclick={handleCardClick}
	onkeydown={(e) => {
		if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
			e.preventDefault();
			handleCardClick();
		}
	}}
	class="group relative h-full w-full rounded-[24px] sm:rounded-[30px] bg-white/65 p-1.5 sm:p-2 backdrop-blur-md border border-white/95 ring-1 ring-slate-200/75 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)] hover:shadow-[0_22px_44px_-12px_rgba(15,23,42,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none"
>
	<!-- Inner Soft Studio Surface -->
	<div
		class="relative flex h-full flex-col justify-between rounded-[19px] sm:rounded-[23px] bg-[#f8f8f6] border border-white/80 p-2.5 sm:p-4"
	>
		<!-- 1. Image Area + Floating Top Pill & Circular Action Buttons -->
		<div
			class="relative w-full aspect-square rounded-2xl {popOutImage
				? 'overflow-visible'
				: 'overflow-hidden bg-white shadow-[inset_0_0_24px_rgba(15,23,42,0.03)]'}"
		>
			<!-- Top-Left Discount / Stock Pill -->
			{#if isOutOfStock}
				<span
					class="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-20 rounded-full bg-slate-900/90 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-bold uppercase tracking-wider text-white shadow-xs"
				>
					SOLD OUT
				</span>
			{:else if discountPercent > 0}
				<span
					class="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-20 rounded-full bg-[#ea5b3e] px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-bold uppercase tracking-wide text-white shadow-xs"
				>
					-{discountPercent}% LIMITED
				</span>
			{/if}

			<!-- Top-Right Wishlist & Optional Quick View Circles -->
			<div class="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20 flex flex-col gap-1.5">
				<button
					type="button"
					onclick={handleWishlist}
					aria-label="Add to wishlist"
					class="flex h-7 w-7 sm:h-[34px] sm:w-[34px] items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-slate-100 hover:scale-105 active:scale-95 transition-all cursor-pointer"
				>
					<Heart
						class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors {isWishlisted
							? 'fill-rose-500 text-rose-500'
							: 'text-slate-700'}"
					/>
				</button>

				{#if onQuickView}
					<button
						type="button"
						onclick={handleQuickView}
						title="Quick View"
						aria-label="Quick view"
						class="flex h-7 w-7 sm:h-[34px] sm:w-[34px] items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-[0_4px_12px_rgba(15,23,42,0.08)] border border-slate-100 opacity-0 group-hover:opacity-100 hover:text-slate-900 hover:scale-105 active:scale-95 transition-all cursor-pointer"
					>
						<Eye class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
					</button>
				{/if}
			</div>

			<!-- Product Image -->
			<img
				src={product.image}
				alt={product.name}
				loading="lazy"
				class="h-full w-full transition-transform duration-500 ease-out {popOutImage
					? '-mt-4 sm:-mt-6 object-contain drop-shadow-[0_18px_22px_rgba(15,23,42,0.18)] group-hover:-translate-y-1 group-hover:scale-105'
					: 'object-cover group-hover:scale-105'} {isOutOfStock ? 'grayscale opacity-70' : ''}"
			/>
		</div>

		<!-- 2. Swatch Dots + Centered Category, Title, Rating & BDT Price -->
		<div class="mt-3 sm:mt-3.5 flex flex-1 flex-col justify-between text-center">
			<div>
				<!-- Interactive Swatch Dots -->
				{#if swatches.length > 0}
					<div class="mb-2.5 sm:mb-3 flex items-center justify-center gap-2 sm:gap-2.5">
						{#each swatches as color, idx}
							<button
								type="button"
								aria-label="Select variant {idx + 1}"
								onclick={(e) => {
									e.stopPropagation();
									selectedSwatch = idx;
								}}
								style="background-color: {color};"
								class="h-4 w-4 sm:h-5 sm:w-5 rounded-full transition-all cursor-pointer {selectedSwatch ===
								idx
									? 'ring-2 ring-slate-800 ring-offset-2 ring-offset-[#f8f8f6] scale-105'
									: 'opacity-85 hover:opacity-100'}"
							></button>
						{/each}
					</div>
				{/if}

				<!-- Category -->
				<p
					class="text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500 truncate"
				>
					{product.categoryLabel || 'PREMIUM ITEM'}
				</p>

				<!-- Product Name -->
				<h3
					class="mt-0.5 text-xs sm:text-[16px] font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem]"
					title={product.name}
				>
					{product.name}
				</h3>

				<!-- Rating Row -->
				{#if product.rating}
					<div
						class="mt-1 flex items-center justify-center gap-1 text-[10.5px] sm:text-xs text-slate-500"
					>
						<Star class="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-slate-900 text-slate-900" />
						<span class="font-bold text-slate-900">{product.rating}</span>
						{#if product.reviewsCount !== undefined}
							<span>({product.reviewsCount} reviews)</span>
						{/if}
					</div>
				{/if}
			</div>

			<!-- Price & Pill CTA Button -->
			<div class="mt-2.5 sm:mt-3 space-y-2.5 sm:space-y-3">
				<div class="flex items-baseline justify-center gap-1.5 sm:gap-2 flex-wrap">
					<span class="text-sm sm:text-lg font-extrabold text-slate-900 tracking-tight">
						৳{formatPrice(product.price)}
					</span>
					{#if product.originalPrice > product.price}
						<span class="text-[11px] sm:text-sm font-medium text-slate-400 line-through">
							৳{formatPrice(product.originalPrice)}
						</span>
					{/if}
				</div>

				<button
					type="button"
					disabled={isOutOfStock}
					onclick={handleAddToCart}
					class="w-full h-9 sm:h-11 rounded-full px-4 text-[11px] sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-all duration-200 cursor-pointer shadow-xs active:scale-[0.98] {isOutOfStock
						? 'bg-slate-200 text-slate-500 cursor-not-allowed'
						: isAdded
							? 'bg-emerald-600 text-white'
							: 'bg-[#202428] hover:bg-slate-800 text-white'}"
				>
					{#if isOutOfStock}
						<span>Out of Stock</span>
					{:else if isAdded}
						<Check class="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
						<span>Added to Cart</span>
					{:else}
						<ShoppingBag class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
						<span>Add to Cart</span>
					{/if}
				</button>
			</div>
		</div>
	</div>
</div>
