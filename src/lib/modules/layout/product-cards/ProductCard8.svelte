<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { Heart, ShoppingBag, Ruler, Check } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	interface Props {
		product: Product;
		onQuickView?: (product: Product) => void;
		onSizeGuide?: (product: Product) => void;
		/** পোশাকের সাইজ লিস্ট (খালি অ্যারে [] দিলে কুইক-সাইজ বার হাইড থাকবে) */
		sizes?: string[];
		/** ফেব্রিক কালার সোয়াচ ডটস */
		swatches?: string[];
		/** একাধিক লুকবুক ছবি থাকলে স্লাইডার ডটে ক্লিক করে প্রিভিউ বদলানো যাবে */
		images?: string[];
		seasonLabel?: string;
	}

	let {
		product,
		onQuickView,
		onSizeGuide,
		sizes,
		swatches = ['#7a8468', '#bfa582', '#3f3f3f'],
		images,
		seasonLabel = 'NEW SEASON'
	}: Props = $props();

	const resolvedSizes = $derived<string[]>(
		sizes ??
			(Array.isArray((product as Record<string, unknown>).sizes)
				? ((product as Record<string, unknown>).sizes as string[])
				: ['S', 'M', 'L', 'XL'])
	);

	const galleryImages = $derived<string[]>(
		images && images.length > 0
			? images
			: Array.isArray((product as Record<string, unknown>).images) &&
				  ((product as Record<string, unknown>).images as string[]).length > 0
				? ((product as Record<string, unknown>).images as string[])
				: [product.image]
	);

	let selectedSizeIdx = $state(1);
	let selectedSwatchIdx = $state(0);
	let activeImageIdx = $state(0);
	let isWishlisted = $state(false);
	let isAdded = $state(false);

	const currentImage = $derived(galleryImages[activeImageIdx] || product.image);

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

	function handleSizeGuide(e: MouseEvent) {
		e.stopPropagation();
		if (onSizeGuide) {
			onSizeGuide(product);
		} else if (onQuickView) {
			onQuickView(product);
		} else {
			handleCardClick();
		}
	}

	function handleAddToCart(e: MouseEvent) {
		e.stopPropagation();
		if (isOutOfStock) {
			toast.warning(`"${product.name}" পোশাকটি বর্তমানে স্টক আউট!`);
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

<!-- Product Card 8: Luxury Fashion Editorial Lookbook Card (shadcn-svelte + Svelte 5) -->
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
	class="group relative flex h-full w-full flex-col justify-between gap-0 rounded-[22px] sm:rounded-[28px] border border-[#ebe6dd] bg-[#faf8f4] p-2 sm:p-3 text-[#1d1916] shadow-[0_14px_38px_-12px_rgba(36,30,24,0.09)] hover:border-[#dcd5c9] hover:shadow-[0_22px_48px_-12px_rgba(36,30,24,0.15)] hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none"
>
	<!-- 1. 4:5 Portrait Lookbook Image Frame + Season Pill + Frosted Quick-Size Overlay -->
	<div
		class="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] sm:rounded-[20px] bg-[#eae5dc]"
	>
		<img
			src={currentImage}
			alt={product.name}
			loading="lazy"
			class="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105 {isOutOfStock
				? 'grayscale opacity-75'
				: ''}"
		/>

		<!-- Top-Left Ivory Editorial Season / Discount Pill -->
		{#if isOutOfStock}
			<Badge
				variant="destructive"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-20 rounded-full bg-[#261f1b]/90 px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.07em] text-white shadow-xs"
			>
				SOLD OUT
			</Badge>
		{:else if discountPercent > 0}
			<Badge
				variant="secondary"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-20 rounded-full border border-white/90 bg-[#fbf9f5]/95 hover:bg-white backdrop-blur-md px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#1d1916] shadow-xs"
			>
				<span class="hidden sm:inline">{seasonLabel} • </span>-{discountPercent}%
			</Badge>
		{:else}
			<Badge
				variant="secondary"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-20 rounded-full border border-white/90 bg-[#fbf9f5]/95 backdrop-blur-md px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#1d1916] shadow-xs"
			>
				{product.isPreOrder ? 'PRE-ORDER' : seasonLabel}
			</Badge>
		{/if}

		<!-- Top-Right Frosted Circular Wishlist Button -->
		<Button
			type="button"
			variant="ghost"
			size="icon"
			onclick={handleWishlist}
			aria-label="উইশলিস্টে যোগ করুন"
			class="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-20 h-[30px] w-[30px] sm:h-9 sm:w-9 rounded-full border border-white/65 bg-white/55 hover:bg-white/90 backdrop-blur-md text-[#1d1916] shadow-xs transition-all cursor-pointer active:scale-90"
		>
			<Heart
				class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors {isWishlisted
					? 'fill-rose-500 text-rose-500'
					: 'text-[#1d1916]'}"
			/>
		</Button>

		<!-- Bottom Floating Frosted-Glass Quick-Size & Lookbook Dots Bar -->
		{#if resolvedSizes.length > 0}
			<div
				class="absolute inset-x-2 bottom-2 sm:inset-x-3.5 sm:bottom-3.5 z-20 rounded-[13px] sm:rounded-[17px] border border-white/65 bg-white/55 backdrop-blur-md px-2 py-1.5 sm:px-3 sm:py-2.5 shadow-[0_8px_24px_-6px_rgba(28,24,20,0.16)]"
			>
				<!-- Lookbook Indicator Dots -->
				<div class="mb-1.5 sm:mb-2 flex items-center justify-center gap-1 sm:gap-1.5">
					{#if galleryImages.length > 1}
						{#each galleryImages as _, imgIdx}
							<button
								type="button"
								aria-label="ছবি {imgIdx + 1}"
								onclick={(e) => {
									e.stopPropagation();
									activeImageIdx = imgIdx;
								}}
								class="h-1 rounded-full transition-all cursor-pointer {activeImageIdx === imgIdx
									? 'w-3.5 sm:w-4 bg-[#261f1b]'
									: 'w-1 bg-[#261f1b]/30 hover:bg-[#261f1b]/55'}"
							></button>
						{/each}
					{:else}
						<span class="h-1 w-3.5 sm:w-4 rounded-full bg-[#261f1b]"></span>
						<span class="h-1 w-1 rounded-full bg-[#261f1b]/30"></span>
						<span class="h-1 w-1 rounded-full bg-[#261f1b]/30"></span>
						<span class="h-1 w-1 rounded-full bg-[#261f1b]/30"></span>
					{/if}
				</div>

				<!-- Size Selector Buttons + Size Guide Ruler Icon -->
				<div class="flex items-center justify-between gap-0.5 sm:gap-1">
					{#each resolvedSizes as size, idx}
						<button
							type="button"
							onclick={(e) => {
								e.stopPropagation();
								selectedSizeIdx = idx;
							}}
							class="h-6 sm:h-[30px] min-w-[1.5rem] sm:min-w-[2rem] flex-1 rounded-md sm:rounded-lg px-1 text-[10px] sm:text-xs font-semibold transition-all cursor-pointer {selectedSizeIdx ===
							idx
								? 'bg-[#261f1b] text-white shadow-2xs'
								: 'text-[#1d1916] hover:bg-white/60'}"
						>
							{size}
						</button>
					{/each}

					<button
						type="button"
						onclick={handleSizeGuide}
						title="সাইজ গাইড ও কুইক ভিউ"
						aria-label="সাইজ গাইড"
						class="ml-0.5 flex h-6 w-6 sm:h-[30px] sm:w-[30px] shrink-0 items-center justify-center rounded-md sm:rounded-lg text-[#261f1b]/80 hover:bg-white/60 hover:text-[#1d1916] transition-colors cursor-pointer"
					>
						<Ruler class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
					</button>
				</div>
			</div>
		{/if}
	</div>

	<!-- 2. Boutique Editorial Footer: Fabric Label, Color Swatches, Serif Title & Price/Bag Bar -->
	<Card.Content class="mt-2.5 sm:mt-3.5 flex flex-1 flex-col justify-between p-0 px-0.5">
		<div>
			<!-- Fabric / Category Label + Color Swatches Row -->
			<div class="flex items-center justify-between gap-2">
				<span
					class="text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#575049] truncate"
				>
					{product.categoryLabel || 'PREMIUM APPAREL'}
				</span>

				{#if swatches.length > 0}
					<div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
						{#each swatches as color, idx}
							<button
								type="button"
								aria-label="কালার {idx + 1}"
								onclick={(e) => {
									e.stopPropagation();
									selectedSwatchIdx = idx;
								}}
								style="background-color: {color};"
								class="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full transition-all cursor-pointer {selectedSwatchIdx ===
								idx
									? 'ring-1 ring-[#261f1b] ring-offset-2 ring-offset-[#faf8f4] scale-105'
									: 'opacity-85 hover:opacity-100'}"
							></button>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Luxury Editorial Serif Product Title -->
			<h3
				class="mt-1 sm:mt-1.5 font-serif text-[13px] sm:text-[17.5px] font-semibold tracking-[-0.01em] text-[#1d1916] group-hover:text-[#5c4938] transition-colors leading-snug line-clamp-2 min-h-[2.1rem] sm:min-h-[2.6rem]"
				title={product.name}
			>
				{product.name}
			</h3>
		</div>

		<!-- Bottom Price (৳) & Espresso Add-to-Bag Pill Button -->
		<div class="mt-2.5 sm:mt-3.5 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-0.5">
			<div class="flex items-baseline gap-1.5 flex-wrap min-w-0">
				<span class="text-sm sm:text-[19px] font-extrabold text-[#1d1916] tracking-tight">
					৳{formatPrice(product.price)}
				</span>
				{#if product.originalPrice > product.price}
					<span class="text-[10.5px] sm:text-xs font-medium text-[#8c857d] line-through">
						৳{formatPrice(product.originalPrice)}
					</span>
				{/if}
			</div>

			<Button
				type="button"
				disabled={isOutOfStock}
				onclick={handleAddToCart}
				title="ব্যাগে যোগ করুন"
				class="h-8 sm:h-[38px] rounded-full border-0 px-3 sm:px-4 text-[10.5px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 shadow-xs transition-all duration-200 cursor-pointer shrink-0 active:scale-95 {isOutOfStock
					? 'bg-[#e3ded6] text-[#8c857d] cursor-not-allowed shadow-none'
					: isAdded
						? 'bg-emerald-700 hover:bg-emerald-800 text-white'
						: 'bg-[#261f1b] hover:bg-[#3b312b] text-white'}"
			>
				{#if isOutOfStock}
					<span>Sold Out</span>
				{:else if isAdded}
					<Check class="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
					<span>Added</span>
				{:else}
					<span>Add<span class="hidden sm:inline"> to Bag</span></span>
					<ShoppingBag class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
				{/if}
			</Button>
		</div>
	</Card.Content>
</Card.Root>
