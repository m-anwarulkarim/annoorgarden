<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { Heart, ShoppingBag, Eye, Star, ArrowRight, Check } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	interface Props {
		product: Product;
		onQuickView?: (product: Product) => void;
		badgeText?: string;
	}

	let { product, onQuickView, badgeText = 'BESTSELLER' }: Props = $props();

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

	function addProductToCart(): boolean {
		if (isOutOfStock) {
			toast.warning(`"${product.name}" পণ্যটি বর্তমানে স্টক আউট!`);
			return false;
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
		return true;
	}

	function handleAddToCart(e: MouseEvent) {
		e.stopPropagation();
		if (!addProductToCart()) return;
		isAdded = true;
		setTimeout(() => {
			isAdded = false;
		}, 1400);
	}

	function handleBuyNow(e: MouseEvent) {
		e.stopPropagation();
		if (!addProductToCart()) return;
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
			goto(`/products/${product.slug || product.id}`);
		}
	}

	function handleCardClick() {
		goto(`/products/${product.slug || product.id}`);
	}
</script>

<!-- Product Card 6: Notched Bento / Inverted-Corner Cutout Card (shadcn-svelte + Svelte 5) -->
<Card.Root
	role="link"
	tabindex={0}
	onclick={handleCardClick}
	onkeydown={(e) => {
		if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
			e.preventDefault();
			handleCardClick();
		}
	}}
	style="--card-surface: #fcfbf9;"
	class="group relative flex h-full w-full flex-col justify-between gap-0 rounded-[22px] sm:rounded-[28px] border border-slate-200/80 bg-[var(--card-surface)] p-2.5 sm:p-3.5 text-slate-900 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)] hover:border-slate-300/90 hover:shadow-[0_20px_44px_-12px_rgba(15,23,42,0.14)] hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none"
>
	<!-- 1. Framed 4-Corner Image + Frosted Overlays + Bottom-Right Inverted Cutout Notch -->
	<div class="relative aspect-square w-full">
		<div class="relative h-full w-full overflow-hidden rounded-[16px] sm:rounded-[20px] bg-slate-100">
			<img
				src={product.image}
				alt={product.name}
				loading="lazy"
				class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 {isOutOfStock
					? 'grayscale opacity-75'
					: ''}"
			/>

			<!-- Top-Left Frosted Split Badge -->
			{#if isOutOfStock}
				<Badge
					variant="destructive"
					class="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 rounded-full bg-rose-600/95 px-2.5 py-0.5 text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider text-white shadow-xs"
				>
					স্টক শেষ
				</Badge>
			{:else if discountPercent > 0}
				<Badge
					variant="secondary"
					class="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex items-center gap-1.5 rounded-full border border-white/55 bg-white/70 backdrop-blur-md pl-2.5 pr-1.5 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-wide text-slate-800 shadow-xs hover:bg-white/80"
				>
					<span class="hidden sm:inline">{badgeText}</span>
					<span
						class="rounded-full bg-[#0f4c3a]/15 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-[#0f4c3a]"
					>
						-{discountPercent}%
					</span>
				</Badge>
			{/if}

			<!-- Top-Right Frosted Wishlist & Quick View Icon Buttons -->
			<div class="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 flex flex-col gap-1.5">
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={handleWishlist}
					aria-label="উইশলিস্টে যোগ করুন"
					class="h-7 w-7 sm:h-[34px] sm:w-[34px] rounded-full border border-white/60 bg-white/60 hover:bg-white/90 backdrop-blur-md text-slate-800 shadow-xs transition-all cursor-pointer active:scale-90"
				>
					<Heart
						class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors {isWishlisted
							? 'fill-rose-500 text-rose-500'
							: 'text-slate-800'}"
					/>
				</Button>

				{#if onQuickView}
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onclick={handleQuickView}
						title="কুইক ভিউ"
						aria-label="কুইক ভিউ"
						class="h-7 w-7 sm:h-[34px] sm:w-[34px] rounded-full border border-white/60 bg-white/75 hover:bg-white backdrop-blur-md text-slate-800 shadow-xs opacity-0 group-hover:opacity-100 transition-all cursor-pointer active:scale-90"
					>
						<Eye class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
					</Button>
				{/if}
			</div>
		</div>

		<!-- Smooth Inverted-Corner Cutout Notch (Bottom-Right) -->
		<div
			class="
				absolute -right-px -bottom-px z-20 flex h-12 w-12 sm:h-[58px] sm:w-[58px] items-end justify-end rounded-tl-[24px] sm:rounded-tl-[28px] bg-[var(--card-surface)] pt-1.5 pl-1.5 sm:pt-2 sm:pl-2
				before:pointer-events-none before:absolute before:-top-4 before:right-px before:h-4 before:w-4 before:bg-[radial-gradient(circle_at_0_0,transparent_15.5px,var(--card-surface)_16px)]
				after:pointer-events-none after:absolute after:bottom-px after:-left-4 after:h-4 after:w-4 after:bg-[radial-gradient(circle_at_0_0,transparent_15.5px,var(--card-surface)_16px)]
			"
		>
			<Button
				type="button"
				size="icon"
				disabled={isOutOfStock}
				onclick={handleAddToCart}
				title="কার্টে যোগ করুন"
				aria-label="কার্টে যোগ করুন"
				class="h-[38px] w-[38px] sm:h-[46px] sm:w-[46px] translate-y-1 rounded-full border-0 text-white shadow-[0_8px_20px_-4px_rgba(15,76,58,0.45)] transition-all duration-200 cursor-pointer active:scale-90 {isOutOfStock
					? 'bg-slate-300 text-slate-500 shadow-none'
					: isAdded
						? 'bg-emerald-600 hover:bg-emerald-700'
						: 'bg-[#0f4c3a] hover:bg-[#0b3b2d] hover:scale-105'}"
			>
				{#if isAdded}
					<Check class="h-4 w-4 sm:h-[18px] sm:w-[18px] stroke-[2.75]" />
				{:else}
					<ShoppingBag class="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
				{/if}
			</Button>
		</div>
	</div>

	<!-- 2. Left-Aligned Editorial Details & Bottom Price + Buy Now Bar -->
	<Card.Content class="mt-3 sm:mt-3.5 flex flex-1 flex-col justify-between p-0">
		<div class="space-y-1 pr-1">
			<!-- Category Label -->
			<p
				class="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#0f4c3a] truncate"
			>
				{product.categoryLabel || 'বীজ'}
			</p>

			<!-- Product Name -->
			<h3
				class="text-xs sm:text-[15.5px] font-bold text-slate-900 group-hover:text-[#0f4c3a] transition-colors leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.4rem]"
				title={product.name}
			>
				{product.name}
			</h3>

			<!-- Rating & Live Stock Metadata Row -->
			<div class="flex items-center gap-1.5 text-[10.5px] sm:text-xs text-slate-500 pt-0.5">
				{#if product.rating}
					<span class="inline-flex items-center gap-1">
						<Star class="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-slate-500 text-slate-500" />
						<strong class="font-semibold text-slate-800">{product.rating}</strong>
						{#if product.reviewsCount !== undefined}
							<span>({product.reviewsCount})</span>
						{/if}
					</span>
					<span class="text-slate-300">•</span>
				{/if}

				{#if isOutOfStock}
					<span class="font-semibold text-rose-600">Out of Stock</span>
				{:else if product.isPreOrder}
					<span class="font-semibold text-amber-600">Pre-Order</span>
				{:else}
					<span>In Stock</span>
				{/if}
			</div>
		</div>

		<!-- Bottom Price (৳) & Buy Now Pill Button -->
		<div class="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
			<div class="flex items-baseline gap-1.5 flex-wrap min-w-0">
				<span class="text-sm sm:text-lg font-extrabold text-slate-900 tracking-tight">
					৳{formatPrice(product.price)}
				</span>
				{#if product.originalPrice > product.price}
					<span class="text-[10.5px] sm:text-xs font-medium text-slate-400 line-through">
						৳{formatPrice(product.originalPrice)}
					</span>
				{/if}
			</div>

			<Button
				type="button"
				variant="secondary"
				disabled={isOutOfStock}
				onclick={handleBuyNow}
				class="h-[30px] sm:h-9 rounded-full bg-[#ede9e1] hover:bg-[#0f4c3a] text-slate-900 hover:text-white px-2.5 sm:px-4 text-[10.5px] sm:text-xs font-semibold gap-1 sm:gap-1.5 shadow-none transition-all duration-200 cursor-pointer shrink-0 active:scale-95"
			>
				<span>{isOutOfStock ? 'Sold Out' : 'Buy Now'}</span>
				{#if !isOutOfStock}
					<ArrowRight class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
				{/if}
			</Button>
		</div>
	</Card.Content>
</Card.Root>
