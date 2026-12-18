<script lang="ts">
	import type { Product } from '#lib/modules/products/types';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { Heart, ShoppingBag, Eye, Star, Check } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';

	interface Props {
		product: Product;
		onQuickView?: (product: Product) => void;
		/** প্রোডাক্টের সাইজ বা ওজনের ভ্যারিয়েন্ট পিল (খালি অ্যারে [] দিলে হাইড থাকবে) */
		options?: string[];
		/** টপ-লেফট ব্যাজের টেক্সট (যেমন: HOT, NEW) */
		badgeLabel?: string;
	}

	let {
		product,
		onQuickView,
		options,
		badgeLabel = 'HOT'
	}: Props = $props();

	const resolvedOptions = $derived<string[]>(
		options ??
			(Array.isArray((product as Record<string, unknown>).sizes)
				? ((product as Record<string, unknown>).sizes as string[])
				: ['40', '41', '42', '43'])
	);

	let selectedOptionIdx = $state(1);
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

<!-- Product Card 7: Floating Info Island & Recessed Split Price Dock (shadcn-svelte + Svelte 5) -->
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
	class="group relative flex h-full w-full flex-col justify-between gap-0 rounded-[24px] sm:rounded-[32px] border border-white/95 bg-[#f4f5f7]/90 p-1.5 sm:p-2 text-slate-900 ring-1 ring-slate-200/80 backdrop-blur-md shadow-[0_16px_38px_-12px_rgba(15,23,42,0.10)] hover:shadow-[0_24px_48px_-12px_rgba(15,23,42,0.16)] hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none"
>
	<!-- 1. Upper 4-Corner Product Image Stage + Dark-Frosted Badge + Stacked Glass Action Circles -->
	<div
		class="relative aspect-[4/4.3] w-full overflow-hidden rounded-[19px] sm:rounded-[25px] bg-slate-200"
	>
		<img
			src={product.image}
			alt={product.name}
			loading="lazy"
			class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 {isOutOfStock
				? 'grayscale opacity-75'
				: ''}"
		/>

		<!-- Top-Left Dark Frosted Discount / Stock Pill -->
		{#if isOutOfStock}
			<Badge
				variant="destructive"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-10 rounded-full bg-rose-600/95 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-bold uppercase tracking-wider text-white shadow-sm"
			>
				স্টক শেষ
			</Badge>
		{:else if discountPercent > 0}
			<Badge
				variant="secondary"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-10 rounded-full border border-white/20 bg-slate-900/55 hover:bg-slate-900/65 backdrop-blur-md px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-semibold tracking-wide text-white shadow-sm"
			>
				{badgeLabel} • -{discountPercent}%
			</Badge>
		{:else if product.isPreOrder}
			<Badge
				variant="secondary"
				class="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-10 rounded-full border border-white/20 bg-slate-900/55 backdrop-blur-md px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-wide text-white shadow-sm"
			>
				PRE-ORDER
			</Badge>
		{/if}

		<!-- Top-Right Stacked Frosted Glass Buttons (Wishlist + Quick View) -->
		<div class="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-10 flex flex-col gap-1.5 sm:gap-2">
			<Button
				type="button"
				variant="ghost"
				size="icon"
				onclick={handleWishlist}
				aria-label="উইশলিস্টে যোগ করুন"
				class="h-[30px] w-[30px] sm:h-9 sm:w-9 rounded-full border border-white/45 bg-white/50 hover:bg-white/85 backdrop-blur-md text-slate-900 shadow-xs transition-all cursor-pointer active:scale-90"
			>
				<Heart
					class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors {isWishlisted
						? 'fill-rose-500 text-rose-500'
						: 'text-slate-900'}"
				/>
			</Button>

			<Button
				type="button"
				variant="ghost"
				size="icon"
				onclick={handleQuickView}
				title="কুইক ভিউ"
				aria-label="কুইক ভিউ"
				class="h-[30px] w-[30px] sm:h-9 sm:w-9 rounded-full border border-white/45 bg-white/50 hover:bg-white/85 backdrop-blur-md text-slate-900 shadow-xs transition-all cursor-pointer active:scale-90"
			>
				<Eye class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-900" />
			</Button>
		</div>
	</div>

	<!-- 2. Overlapping Pure-White Floating Info Island -->
	<Card.Content
		class="relative z-10 -mt-7 sm:-mt-9 flex flex-1 flex-col justify-between rounded-[18px] sm:rounded-[24px] border border-slate-100 bg-white p-2.5 sm:p-4 shadow-[0_-8px_24px_-8px_rgba(15,23,42,0.12),0_6px_16px_-6px_rgba(15,23,42,0.05)]"
	>
		<div>
			<!-- Category + Warm Rating / Stock Pill Row -->
			<div class="flex items-center justify-between gap-1.5">
				<span
					class="text-[9px] sm:text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-500 truncate"
				>
					{product.categoryLabel || 'বীজ'}
				</span>

				{#if product.rating}
					<span
						class="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fceee8] px-2 py-0.5 text-[9.5px] sm:text-[11px] font-bold text-[#9a4220]"
					>
						<Star class="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-[#c85a32] text-[#c85a32]" />
						<span>{product.rating}</span>
						{#if product.reviewsCount !== undefined}
							<span class="font-medium text-[#9a4220]/80">({product.reviewsCount})</span>
						{/if}
					</span>
				{:else}
					<span
						class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[9px] sm:text-[10px] font-bold {isOutOfStock
							? 'bg-rose-50 text-rose-600'
							: 'bg-[#fceee8] text-[#9a4220]'}"
					>
						{isOutOfStock ? 'Out of Stock' : product.isPreOrder ? 'Pre-Order' : 'In Stock'}
					</span>
				{/if}
			</div>

			<!-- Product Name -->
			<h3
				class="mt-1 text-xs sm:text-[16.5px] font-extrabold text-slate-900 group-hover:text-[#c85a32] transition-colors leading-snug line-clamp-2 min-h-[2rem] sm:min-h-[2.45rem]"
				title={product.name}
			>
				{product.name}
			</h3>

			<!-- Selectable Variant / Size / Pack Pills -->
			{#if resolvedOptions.length > 0}
				<div class="mt-2 sm:mt-2.5 flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
					{#each resolvedOptions as opt, idx}
						<button
							type="button"
							onclick={(e) => {
								e.stopPropagation();
								selectedOptionIdx = idx;
							}}
							class="h-6 sm:h-7 min-w-[2.1rem] sm:min-w-[2.6rem] flex-1 rounded-full px-2 text-[10px] sm:text-xs font-semibold transition-all cursor-pointer {selectedOptionIdx ===
							idx
								? 'bg-[#22252a] text-white shadow-2xs'
								: 'bg-[#eff1f4] text-slate-700 hover:bg-slate-200/80'}"
						>
							{opt}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- 3. Recessed Split Price (৳) & Terracotta Add-to-Cart Dock -->
		<div
			class="mt-2.5 sm:mt-3.5 flex items-center justify-between gap-1.5 sm:gap-2 rounded-[14px] sm:rounded-[18px] bg-[#f1f2f5] p-1.5 sm:p-2 pl-2.5 sm:pl-3.5"
		>
			<div class="flex flex-col min-w-0 leading-tight">
				{#if product.originalPrice > product.price}
					<span class="text-[9.5px] sm:text-[11px] font-medium text-slate-400 line-through">
						৳{formatPrice(product.originalPrice)}
					</span>
				{/if}
				<span class="text-xs sm:text-[17px] font-extrabold text-slate-900 tracking-tight truncate">
					৳{formatPrice(product.price)}
				</span>
			</div>

			<Button
				type="button"
				disabled={isOutOfStock}
				onclick={handleAddToCart}
				title="কার্টে যোগ করুন"
				class="h-8 sm:h-10 rounded-full border-0 px-2.5 sm:px-4 text-[10.5px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 shadow-xs transition-all duration-200 cursor-pointer shrink-0 active:scale-95 {isOutOfStock
					? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
					: isAdded
						? 'bg-emerald-600 hover:bg-emerald-700 text-white'
						: 'bg-[#c85a32] hover:bg-[#b04b26] text-white'}"
			>
				{#if isOutOfStock}
					<span>Sold Out</span>
				{:else if isAdded}
					<Check class="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
					<span>Added</span>
				{:else}
					<span>Add<span class="hidden sm:inline"> to Cart</span></span>
					<ShoppingBag class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
				{/if}
			</Button>
		</div>
	</Card.Content>
</Card.Root>
