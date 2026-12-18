<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowRight, ArrowUpRight, Sprout } from 'lucide-svelte';

	interface Props {
		categories?: any[];
		eyebrow?: string;
		title?: string;
		viewAllLabel?: string;
		/** প্যানোরামিক অ্যাকর্ডিয়নে সর্বোচ্চ কয়টি ক্যাটাগরি দেখাবে (৫টি সবচেয়ে ব্যালেন্সড দেখায়) */
		maxItems?: number;
	}

	let {
		categories = [],
		eyebrow = 'EXPLORE COLLECTIONS',
		title = 'Shop By Category',
		viewAllLabel = 'View All Categories',
		maxItems = 5
	}: Props = $props();

	interface CategoryPanel {
		id: string;
		name: string;
		slug: string;
		image: string;
		icon: string;
		countLabel: string;
		isFeaturedFirst: boolean;
	}

	const displayCategories = $derived.by<CategoryPanel[]>(() => {
		if (!categories || categories.length === 0) return [];
		return categories.slice(0, maxItems).map((cat, idx) => {
			const hasCount =
				cat.productsCount !== undefined &&
				cat.productsCount !== null &&
				Number(cat.productsCount) > 0;

			return {
				id: String(cat.id ?? idx),
				name: cat.name || 'Collection',
				slug: cat.slug || cat.id,
				image: cat.image || '',
				icon: cat.icon || '',
				countLabel: hasCount
					? `${cat.productsCount}+ ${idx === 0 ? 'Products' : 'Items'}`
					: 'Collection',
				isFeaturedFirst: idx === 0
			};
		});
	});

	let activeIdx = $state(0);
	let failedImages = $state<Record<string, boolean>>({});
	let mobileTrack: HTMLDivElement | null = $state(null);
	let mobileScrollIdx = $state(0);

	const safeActiveIdx = $derived(
		displayCategories.length > 0 ? Math.min(activeIdx, displayCategories.length - 1) : 0
	);

	function handleMobileScroll() {
		if (!mobileTrack || displayCategories.length <= 1) return;
		const maxScroll = mobileTrack.scrollWidth - mobileTrack.clientWidth;
		if (maxScroll <= 0) return;
		const ratio = mobileTrack.scrollLeft / maxScroll;
		mobileScrollIdx = Math.round(ratio * (displayCategories.length - 1));
	}

	const FALLBACK_BACKDROPS = [
		'from-[#dcd5c7] to-[#c7beae]',
		'from-[#e5e2dc] to-[#d5d0c7]',
		'from-[#d8dfd8] to-[#c3cec4]',
		'from-[#e6dfd7] to-[#d6cbc0]',
		'from-[#e4e5e7] to-[#d2d5d9]'
	];
</script>

{#if displayCategories.length > 0}
	<!-- Category View 5: Interactive Expanding Accordion Showcase (shadcn-svelte + Svelte 5) -->
	<section
		aria-labelledby="expanding-category-heading"
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Section Header -->
		<div class="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-7">
			<div class="space-y-1.5 sm:space-y-2">
				{#if eyebrow}
					<Badge
						variant="secondary"
						class="rounded-full border-0 bg-[#c9eed8] hover:bg-[#c9eed8] px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-bold uppercase tracking-[0.09em] text-[#0f4c3a] font-['Outfit',sans-serif]"
					>
						{eyebrow}
					</Badge>
				{/if}
				<h2
					id="expanding-category-heading"
					class="text-2xl sm:text-3xl md:text-[36px] font-extrabold text-[#1c1d1f] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-none"
				>
					{title}
				</h2>
			</div>

			<Button
				href="/catalog/all-category"
				class="h-[34px] sm:h-[42px] rounded-full bg-[#22252a] hover:bg-[#0f4c3a] text-white px-4 sm:px-5 text-[11px] sm:text-xs font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
			>
				<span>{viewAllLabel}</span>
				<ArrowUpRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
			</Button>
		</div>

		<!-- Mobile: Smooth Snap Carousel | Desktop (lg+): Interactive Hover-Expanding Accordion -->
		<div
			bind:this={mobileTrack}
			onscroll={handleMobileScroll}
			class="flex items-stretch gap-3 sm:gap-3.5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory lg:snap-none pb-2 lg:pb-0 -mx-3 px-3 sm:mx-0 sm:px-0 lg:h-[430px]"
		>
			{#each displayCategories as cat, idx (cat.id)}
				{@const isExpanded = safeActiveIdx === idx}
				{@const backdropTone = FALLBACK_BACKDROPS[idx % FALLBACK_BACKDROPS.length]}

				<a
					href="/categories/{cat.slug}"
					data-sveltekit-preload-data="hover"
					onmouseenter={() => {
						activeIdx = idx;
					}}
					onfocus={() => {
						activeIdx = idx;
					}}
					class="group relative shrink-0 lg:shrink lg:min-w-0 snap-start h-[340px] sm:h-[385px] lg:h-full {idx ===
					0
						? 'w-[78vw] max-w-[310px] sm:w-[300px]'
						: 'w-[64vw] max-w-[250px] sm:w-[245px]'} lg:w-auto lg:max-w-none {isExpanded
						? 'lg:flex-[2.35]'
						: 'lg:flex-[1]'} rounded-[24px] sm:rounded-[28px] bg-white/85 p-1.5 sm:p-2 border border-white/95 ring-1 ring-slate-200/80 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.09)] hover:shadow-[0_22px_46px_-12px_rgba(15,23,42,0.16)] transition-[flex-grow,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[#0f4c3a] focus-visible:outline-none cursor-pointer select-none"
				>
					<!-- Inner Rounded Studio Stage -->
					<div
						class="relative h-full w-full overflow-hidden rounded-[19px] sm:rounded-[22px] bg-gradient-to-b {backdropTone}"
					>
						<!-- 3-Layer Category Media Fallback -->
						{#if cat.image && !failedImages[cat.id]}
							<img
								src={cat.image}
								alt={cat.name}
								loading={idx === 0 ? 'eager' : 'lazy'}
								decoding="async"
								onerror={() => {
									failedImages[cat.id] = true;
								}}
								class="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
							/>
							<div
								class="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20"
							></div>
						{:else if cat.icon && cat.icon.length <= 4}
							<div class="flex h-full w-full items-center justify-center pb-14">
								<span
									class="text-6xl sm:text-7xl drop-shadow-xs transition-transform duration-500 group-hover:scale-110"
								>
									{cat.icon}
								</span>
							</div>
						{:else}
							<div class="flex h-full w-full items-center justify-center pb-14">
								<div
									class="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-[#0f4c3a] shadow-xs backdrop-blur-xs transition-transform duration-500 group-hover:scale-110"
								>
									<Sprout class="h-8 w-8" />
								</div>
							</div>
						{/if}

						<!-- Top Pill Row -->
						<div
							class="absolute inset-x-2.5 top-2.5 sm:inset-x-3.5 sm:top-3.5 z-20 flex items-center justify-between gap-2 pointer-events-none"
						>
							<span
								class="{idx === 0 ? 'inline-flex' : 'hidden'} {isExpanded
									? 'lg:inline-flex'
									: 'lg:hidden'} rounded-full border border-white/75 bg-[#f4f1ea]/88 backdrop-blur-md px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.06em] text-slate-900 font-['Outfit',sans-serif] shadow-2xs transition-all duration-300"
							>
								{cat.isFeaturedFirst ? 'FEATURED' : 'POPULAR'}
							</span>

							<span
								class="ml-auto rounded-full border border-white/75 bg-[#f4f1ea]/88 backdrop-blur-md px-2.5 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-slate-900 font-['Outfit','Anek_Bangla',sans-serif] shadow-2xs whitespace-nowrap"
							>
								{cat.countLabel}
							</span>
						</div>

						<!-- Bottom Floating Frosted-Glass Info Dock -->
						<div
							class="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 z-20 flex items-center justify-between gap-2.5 rounded-[15px] sm:rounded-[18px] border border-white/85 bg-[#f6f4ef]/90 group-hover:bg-white/95 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3.5 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.14)] transition-colors duration-300"
						>
							<h3
								class="min-w-0 flex-1 font-extrabold text-[#181716] font-['Outfit','Anek_Bangla',sans-serif] leading-[1.18] tracking-tight line-clamp-2 text-sm sm:text-[16px] {isExpanded
									? 'lg:text-[19px]'
									: 'lg:text-[15px]'} transition-[font-size,color] duration-300 group-hover:text-[#0f4c3a]"
								title={cat.name}
							>
								{cat.name}
							</h3>

							<!-- Expanded: Emerald 'Explore Now' Pill -->
							<span
								class="{idx === 0 ? 'inline-flex' : 'hidden'} {isExpanded
									? 'lg:inline-flex'
									: 'lg:hidden'} h-8 sm:h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#0f684b] group-hover:bg-[#0b523b] px-3 sm:px-4 text-[10.5px] sm:text-xs font-semibold text-white font-['Outfit','Anek_Bangla',sans-serif] shadow-xs transition-colors"
							>
								<span>Explore<span class="hidden sm:inline"> Now</span></span>
								<ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
							</span>

							<!-- Collapsed: Circular Diagonal-Arrow Button -->
							<span
								class="{idx === 0 ? 'hidden' : 'inline-flex'} {isExpanded
									? 'lg:hidden'
									: 'lg:inline-flex'} h-[30px] w-[30px] sm:h-[34px] sm:w-[34px] shrink-0 items-center justify-center rounded-full border border-slate-200/85 bg-white/95 text-slate-800 group-hover:border-[#0f684b] group-hover:bg-[#0f684b] group-hover:text-white shadow-2xs transition-all duration-300"
							>
								<ArrowUpRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</span>
						</div>
					</div>
				</a>
			{/each}
		</div>

		<!-- Mobile Swipe Pagination Dots -->
		{#if displayCategories.length > 1}
			<div class="mt-3 flex items-center justify-center gap-1.5 lg:hidden" aria-hidden="true">
				{#each displayCategories as _, dotIdx}
					<span
						class="h-1.5 rounded-full transition-all duration-300 {mobileScrollIdx === dotIdx
							? 'w-5 bg-[#0f684b]'
							: 'w-1.5 bg-slate-300'}"
					></span>
				{/each}
			</div>
		{/if}
	</section>
{/if}
