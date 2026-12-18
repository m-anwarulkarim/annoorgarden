<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import {
		ChevronLeft,
		ChevronRight,
		ArrowRight,
		ArrowUpRight,
		Sprout
	} from 'lucide-svelte';

	interface Props {
		categories?: any[];
		eyebrow?: string;
		title?: string;
		viewAllLabel?: string;
		/** ছবির ফিট স্টাইল: চারকোণা ছবির জন্য 'cover' (ডিফল্ট), আইকন বা ট্রান্সপারেন্ট PNG-এর জন্য 'contain' */
		imageFit?: 'cover' | 'contain';
	}

	let {
		categories = [],
		eyebrow = 'CURATED COLLECTIONS',
		title = 'Shop By Category',
		viewAllLabel = 'View All Categories',
		imageFit = 'cover'
	}: Props = $props();

	interface CategoryItem {
		id: string;
		name: string;
		slug: string;
		image: string;
		icon: string;
		countLabel: string;
		accentColor: string;
	}

	const activeCategories = $derived.by<CategoryItem[]>(() => {
		if (!categories || categories.length === 0) return [];
		return categories.map((c, idx) => ({
			id: String(c.id ?? idx),
			name: c.name || 'Category',
			slug: c.slug || c.id,
			image: c.image || '',
			icon: c.icon || '',
			countLabel:
				c.productsCount !== undefined && c.productsCount !== null && Number(c.productsCount) > 0
					? `${c.productsCount}+ Items`
					: 'Collection',
			accentColor: c.accentColor || '#0f4c3a'
		}));
	});

	let failedImages = $state<Record<string, boolean>>({});
	let scrollContainer: HTMLDivElement | null = $state(null);
	let canScrollLeft = $state(false);
	let canScrollRight = $state(false);

	function updateScrollState() {
		if (!scrollContainer) return;
		const { scrollLeft, scrollWidth, clientWidth } = scrollContainer;
		canScrollLeft = scrollLeft > 8;
		canScrollRight = scrollLeft + clientWidth < scrollWidth - 8;
	}

	function scroll(direction: 'left' | 'right') {
		if (!scrollContainer) return;
		const scrollAmount = Math.max(scrollContainer.clientWidth * 0.72, 240);
		scrollContainer.scrollBy({
			left: direction === 'right' ? scrollAmount : -scrollAmount,
			behavior: 'smooth'
		});
	}

	onMount(() => {
		updateScrollState();
		const resizeObserver = new ResizeObserver(() => updateScrollState());
		if (scrollContainer) {
			resizeObserver.observe(scrollContainer);
		}
		window.addEventListener('resize', updateScrollState);
		return () => {
			resizeObserver.disconnect();
			window.removeEventListener('resize', updateScrollState);
		};
	});
</script>

{#if activeCategories.length > 0}
	<!-- Category View 3: Arch-Top Capsule Showcase Carousel (shadcn-svelte + Svelte 5) -->
	<section
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-9 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Section Header: Eyebrow + Heading on Left, Carousel Controls + View All Pill on Right -->
		<div class="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-7 px-0.5">
			<div class="space-y-1.5 sm:space-y-2">
				{#if eyebrow}
					<Badge
						variant="secondary"
						class="rounded-full border-0 bg-[#c9eed8] hover:bg-[#c9eed8] px-3 py-0.5 text-[9.5px] sm:text-[11px] font-bold uppercase tracking-[0.09em] text-[#0f4c3a] font-['Outfit',sans-serif]"
					>
						{eyebrow}
					</Badge>
				{/if}
				<h2
					class="text-xl sm:text-3xl md:text-[34px] font-extrabold text-[#1c1d1f] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-none"
				>
					{title}
				</h2>
			</div>

			<!-- Right Controls: Prev / Next Circular Buttons + Dark View All Pill -->
			<div class="flex items-center gap-2 sm:gap-2.5">
				<div class="flex items-center gap-1.5 sm:gap-2">
					<Button
						type="button"
						variant="outline"
						size="icon"
						disabled={!canScrollLeft}
						onclick={() => scroll('left')}
						aria-label="বামে স্ক্রল করুন"
						class="h-[34px] w-[34px] sm:h-10 sm:w-10 rounded-full border-[#e2ded5] bg-[#faf8f4] hover:bg-white text-slate-800 disabled:opacity-40 shadow-2xs transition-all cursor-pointer active:scale-95"
					>
						<ChevronLeft class="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
					</Button>

					<Button
						type="button"
						variant="outline"
						size="icon"
						disabled={!canScrollRight}
						onclick={() => scroll('right')}
						aria-label="ডানে স্ক্রল করুন"
						class="h-[34px] w-[34px] sm:h-10 sm:w-10 rounded-full border-[#e2ded5] bg-[#faf8f4] hover:bg-white text-slate-800 disabled:opacity-40 shadow-2xs transition-all cursor-pointer active:scale-95"
					>
						<ChevronRight class="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
					</Button>
				</div>

				<Button
					href="/catalog/all-category"
					class="h-[34px] sm:h-10 rounded-full bg-[#22252a] hover:bg-[#0f4c3a] text-white px-3.5 sm:px-5 text-[11px] sm:text-xs font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
				>
					<span>{viewAllLabel}</span>
					<ArrowRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
				</Button>
			</div>
		</div>

		<!-- Horizontal Arch-Capsule Track -->
		<div
			bind:this={scrollContainer}
			onscroll={updateScrollState}
			class="flex items-stretch gap-3 sm:gap-4 md:gap-5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 -mx-1 px-1"
		>
			{#each activeCategories as category (category.id)}
				<a
					href="/categories/{category.slug}"
					class="group relative shrink-0 snap-start w-[162px] sm:w-[205px] md:w-[228px] aspect-[3/4.15] rounded-t-[999px] rounded-b-[24px] sm:rounded-b-[30px] bg-[#f7f5f0]/90 p-1.5 sm:p-2 border border-white/95 ring-1 ring-[#e2ddd3] shadow-[0_12px_28px_-12px_rgba(28,25,23,0.08)] hover:ring-[#cfc8ba] hover:shadow-[0_22px_42px_-12px_rgba(28,25,23,0.16)] hover:-translate-y-1.5 transition-all duration-300 cursor-pointer select-none"
				>
					<!-- Inner Arch Studio Stage -->
					<div
						class="relative h-full w-full overflow-hidden rounded-t-[999px] rounded-b-[19px] sm:rounded-b-[24px] bg-gradient-to-b from-[#eceae4] to-[#e3dfd6]"
					>
						<!-- Top-Center Floating Item Count Pill -->
						<span
							class="absolute top-3.5 sm:top-5 left-1/2 -translate-x-1/2 z-20 rounded-full border border-white/85 bg-[#f8f7f4]/90 backdrop-blur-md px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-semibold text-slate-800 font-['Outfit','Anek_Bangla',sans-serif] shadow-2xs whitespace-nowrap"
						>
							{category.countLabel}
						</span>

						<!-- Hover Top-Right Emerald Accent Circle -->
						<span
							class="absolute top-3.5 right-3 sm:top-5 sm:right-4 z-20 flex h-[26px] w-[26px] sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#0f4c3a] text-white shadow-[0_6px_16px_rgba(15,76,58,0.38)] opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300"
						>
							<ArrowRight class="h-3 w-3 sm:h-3.5 sm:w-3.5" />
						</span>

						<!-- 3-Layer Category Media Fallback: Image -> Emoji Icon -> Sprout Icon -->
						{#if category.image && !failedImages[category.id]}
							<img
								src={category.image}
								alt={category.name}
								loading="lazy"
								decoding="async"
								onerror={() => {
									failedImages[category.id] = true;
								}}
								class="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 {imageFit ===
								'contain'
									? 'object-contain pt-11 pb-16 px-4'
									: 'object-cover object-center'}"
							/>
						{:else if category.icon && category.icon.length <= 4}
							<div
								class="flex h-full w-full items-center justify-center pb-10 bg-gradient-to-b from-[#f3f1ec] to-[#e5e1d8]"
							>
								<span
									class="text-5xl sm:text-6xl drop-shadow-xs transition-transform duration-300 group-hover:scale-110"
								>
									{category.icon}
								</span>
							</div>
						{:else}
							<div
								class="flex h-full w-full items-center justify-center pb-10 bg-gradient-to-b from-[#eef5f1] to-[#dfece5]"
							>
								<div
									class="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-white/90 text-[#0f4c3a] shadow-xs border border-emerald-100 transition-transform duration-300 group-hover:scale-110"
								>
									<Sprout class="h-7 w-7 sm:h-8 sm:w-8" />
								</div>
							</div>
						{/if}

						<!-- Bottom Floating Frosted Title & Diagonal Arrow Dock -->
						<div
							class="absolute inset-x-2 bottom-2 sm:inset-x-2.5 sm:bottom-2.5 z-20 flex items-center justify-between gap-2 rounded-[14px] sm:rounded-[18px] border border-white/85 bg-[#f8f7f4]/92 group-hover:bg-white backdrop-blur-md px-2.5 py-2 sm:px-3.5 sm:py-3 shadow-[0_8px_20px_-6px_rgba(15,23,42,0.10)] transition-colors"
						>
							<h3
								class="text-xs sm:text-[14.5px] font-extrabold text-[#1c1d1f] group-hover:text-[#0f4c3a] font-['Outfit','Anek_Bangla',sans-serif] leading-tight line-clamp-2 text-left transition-colors"
								title={category.name}
							>
								{category.name}
							</h3>

							<span
								class="flex h-[26px] w-[26px] sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-800 group-hover:border-[#0f4c3a] group-hover:bg-[#0f4c3a] group-hover:text-white shadow-2xs transition-all duration-300"
							>
								<ArrowUpRight
									class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
								/>
							</span>
						</div>
					</div>
				</a>
			{/each}
		</div>
	</section>
{/if}
