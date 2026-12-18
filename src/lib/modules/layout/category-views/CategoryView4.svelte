<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowRight, ArrowUpRight, Sprout } from 'lucide-svelte';

	interface Props {
		categories?: any[];
		eyebrow?: string;
		title?: string;
		viewAllLabel?: string;
		/** বেনটো গ্রিডে সর্বোচ্চ কয়টি ক্যাটাগরি দেখাবে (ডিফল্ট: ৫টি ফ্ল্যাগশিপ মোজাইক) */
		maxItems?: number;
		/** ক্যাটাগরির ছবিগুলো ব্যাকগ্রাউন্ড ছাড়া ট্রান্সপারেন্ট PNG হলে true দিন */
		cutoutImages?: boolean;
	}

	let {
		categories = [],
		eyebrow = 'FEATURED DEPARTMENTS',
		title = 'Explore By Category',
		viewAllLabel = 'All Categories',
		maxItems = 5,
		cutoutImages = false
	}: Props = $props();

	interface BentoTheme {
		surface: string;
		border: string;
		pillBg: string;
		pillText: string;
		titleText: string;
		actionBtn: string;
		isSolidAction?: boolean;
	}

	interface MappedCategory {
		id: string;
		name: string;
		slug: string;
		image: string;
		icon: string;
		countLabel: string;
		theme: BentoTheme;
	}

	const BENTO_THEMES: BentoTheme[] = [
		{
			surface: 'bg-[#f4ead9]',
			border: 'border-[#e6d9c3]',
			pillBg: 'bg-[#e5d8c3]/85',
			pillText: 'text-[#3b332a]',
			titleText: 'text-[#181615]',
			actionBtn:
				'border border-[#cbbda6] bg-transparent text-[#181615] group-hover:bg-[#181615] group-hover:text-white group-hover:border-[#181615]'
		},
		{
			surface: 'bg-[#dfe8e0]',
			border: 'border-[#cedbd0]',
			pillBg: 'bg-[#cedbd0]/90',
			pillText: 'text-[#243328]',
			titleText: 'text-[#161c18]',
			actionBtn:
				'border border-[#b5c6b8] bg-transparent text-[#161c18] group-hover:bg-[#0f4c3a] group-hover:text-white group-hover:border-[#0f4c3a]'
		},
		{
			surface: 'bg-[#e7ecef]',
			border: 'border-[#d5dde2]',
			pillBg: 'bg-[#d6dfe4]/90',
			pillText: 'text-[#283238]',
			titleText: 'text-[#161a1d]',
			actionBtn:
				'border border-[#bcc7ce] bg-transparent text-[#161a1d] group-hover:bg-[#161a1d] group-hover:text-white group-hover:border-[#161a1d]'
		},
		{
			surface: 'bg-[#f3dfd1]',
			border: 'border-[#e5cbb9]',
			pillBg: 'bg-[#e4ccb9]/90',
			pillText: 'text-[#3d2b20]',
			titleText: 'text-[#1c1613]',
			actionBtn: 'border-0 bg-[#1c1917] text-white group-hover:bg-[#0f4c3a] shadow-xs',
			isSolidAction: true
		}
	];

	const displayCategories = $derived.by<MappedCategory[]>(() => {
		if (!categories || categories.length === 0) return [];
		return categories.slice(0, maxItems).map((cat, idx) => {
			const theme = BENTO_THEMES[Math.max(0, idx - 1) % BENTO_THEMES.length];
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
				countLabel: hasCount ? `${cat.productsCount}+ Products` : 'Explore',
				theme
			};
		});
	});

	let failedImages = $state<Record<string, boolean>>({});

	function getGridSpanClass(idx: number, total: number): string {
		if (total === 1) return 'sm:col-span-2 lg:col-span-12 lg:row-span-2';
		if (total === 2) return 'sm:col-span-1 lg:col-span-6 lg:row-span-2';
		if (total === 3) {
			if (idx === 0) return 'sm:col-span-2 lg:col-span-5 lg:row-span-2';
			return 'sm:col-span-1 lg:col-span-7 lg:row-span-1';
		}
		if (total === 4) {
			if (idx === 0) return 'sm:col-span-2 lg:col-span-5 lg:row-span-2';
			if (idx === 1) return 'sm:col-span-2 lg:col-span-7 lg:row-span-1';
			if (idx === 2) return 'sm:col-span-1 lg:col-span-3 lg:row-span-1';
			return 'sm:col-span-1 lg:col-span-4 lg:row-span-1';
		}

		if (idx === 0) return 'sm:col-span-2 lg:col-span-4 lg:row-span-2';
		if (idx === 1) return 'sm:col-span-2 lg:col-span-5 lg:row-span-1';
		if (idx === 2) return 'sm:col-span-1 lg:col-span-3 lg:row-span-1';
		if (idx === 3) return 'sm:col-span-1 lg:col-span-3 lg:row-span-1';
		if (idx === 4) return 'sm:col-span-2 lg:col-span-5 lg:row-span-1';

		return 'sm:col-span-1 lg:col-span-4 lg:row-span-1';
	}

	function isWideHorizontalSlot(idx: number, total: number): boolean {
		if (idx === 0) return false;
		if (total >= 5) return idx === 1 || idx === 4;
		if (total === 3) return true;
		if (total === 4) return idx === 1;
		return total === 2;
	}
</script>

{#if displayCategories.length > 0}
	<!-- Category View 4: Flagship Asymmetric Bento Mosaic Grid (shadcn-svelte + Svelte 5) -->
	<section
		aria-labelledby="bento-category-heading"
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Section Header -->
		<div class="flex flex-wrap items-end justify-between gap-4 mb-5 sm:mb-7">
			<div class="space-y-2">
				{#if eyebrow}
					<Badge
						variant="default"
						class="rounded-full bg-[#1e1d1b] hover:bg-[#1e1d1b] px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-white font-['Outfit',sans-serif]"
					>
						{eyebrow}
					</Badge>
				{/if}
				<h2
					id="bento-category-heading"
					class="text-2xl sm:text-3xl md:text-[36px] font-extrabold text-[#181716] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-none"
				>
					{title}
				</h2>
			</div>

			<Button
				href="/catalog/all-category"
				variant="outline"
				class="h-[34px] sm:h-10 rounded-full border-slate-300/90 bg-white/80 hover:bg-[#181716] hover:text-white hover:border-[#181716] text-slate-900 px-3.5 sm:px-5 text-[11px] sm:text-xs font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
			>
				<span>{viewAllLabel}</span>
				<ArrowUpRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
			</Button>
		</div>

		<!-- 12-Column Asymmetric Bento Grid -->
		<div
			class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[218px] gap-3.5 sm:gap-4"
		>
			{#each displayCategories as cat, idx (cat.id)}
				{@const total = displayCategories.length}
				{@const isHero = idx === 0}
				{@const isWide = isWideHorizontalSlot(idx, total)}

				{#if isHero}
					<!-- Slot 0: Left Tall Dark Luxury Hero Card (Spans 2 Rows on Desktop) -->
					<a
						href="/categories/{cat.slug}"
						class="{getGridSpanClass(
							idx,
							total
						)} group relative min-h-[300px] sm:min-h-[340px] lg:min-h-0 overflow-hidden rounded-[22px] sm:rounded-[26px] border border-slate-800/80 bg-[#181716] p-5 sm:p-6 flex flex-col justify-between shadow-[0_16px_38px_-14px_rgba(15,23,42,0.28)] hover:shadow-[0_24px_48px_-12px_rgba(15,23,42,0.38)] hover:-translate-y-0.5 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:outline-none select-none"
					>
						<div class="absolute inset-0 z-0">
							{#if cat.image && !failedImages[cat.id]}
								<img
									src={cat.image}
									alt={cat.name}
									loading="eager"
									decoding="async"
									onerror={() => {
										failedImages[cat.id] = true;
									}}
									class="h-full w-full object-cover object-center opacity-85 transition-transform duration-700 ease-out group-hover:scale-105"
								/>
							{:else if cat.icon && cat.icon.length <= 4}
								<div
									class="flex h-full w-full items-center justify-center pb-14 bg-gradient-to-br from-[#292724] to-[#141312]"
								>
									<span
										class="text-7xl sm:text-8xl opacity-90 transition-transform duration-500 group-hover:scale-110"
									>
										{cat.icon}
									</span>
								</div>
							{:else}
								<div
									class="flex h-full w-full items-center justify-center pb-14 bg-gradient-to-br from-[#1b2e26] to-[#121614]"
								>
									<Sprout
										class="h-20 w-20 text-emerald-400/70 transition-transform duration-500 group-hover:scale-110"
									/>
								</div>
							{/if}

							<div
								class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/25"
							></div>
						</div>

						<div class="relative z-10 flex items-center justify-between">
							<span
								class="inline-flex items-center rounded-full border border-white/25 bg-white/15 backdrop-blur-md px-3 py-1 text-[10.5px] sm:text-xs font-semibold text-white font-['Outfit','Anek_Bangla',sans-serif]"
							>
								{cat.countLabel}
							</span>
						</div>

						<div class="relative z-10 space-y-3.5 sm:space-y-4 pt-12">
							<h3
								class="text-2xl sm:text-3xl font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] leading-[1.12] tracking-tight line-clamp-2"
								title={cat.name}
							>
								{cat.name}
							</h3>

							<span
								class="inline-flex h-9 sm:h-10 items-center gap-2 rounded-full bg-white group-hover:bg-[#c9eed8] px-4 sm:px-5 text-xs sm:text-[13px] font-bold text-[#181716] group-hover:text-[#0f4c3a] font-['Outfit','Anek_Bangla',sans-serif] shadow-sm transition-colors duration-200"
							>
								<span>Explore Collection</span>
								<ArrowRight
									class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-200 group-hover:translate-x-0.5"
								/>
							</span>
						</div>
					</a>
				{:else}
					<!-- Slots 1..N: Pastel Wide & Compact Bento Cards -->
					<a
						href="/categories/{cat.slug}"
						class="{getGridSpanClass(
							idx,
							total
						)} {cat.theme.surface} {cat.theme.border} group relative min-h-[195px] sm:min-h-[210px] lg:min-h-0 overflow-hidden rounded-[22px] sm:rounded-[26px] border p-4 sm:p-5 flex items-stretch justify-between gap-3 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.07)] hover:shadow-[0_18px_36px_-12px_rgba(15,23,42,0.13)] hover:-translate-y-0.5 transition-all duration-300 focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:outline-none select-none"
					>
						<div
							class="relative z-10 flex flex-col justify-between {isWide
								? 'max-w-[56%] sm:max-w-[54%]'
								: 'max-w-[62%]'}"
						>
							<div class="space-y-2 sm:space-y-2.5">
								<span
									class="inline-flex items-center rounded-full {cat.theme.pillBg} {cat.theme
										.pillText} px-2.5 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold font-['Outfit','Anek_Bangla',sans-serif]"
								>
									{cat.countLabel}
								</span>

								<h3
									class="{isWide
										? 'text-lg sm:text-2xl'
										: 'text-base sm:text-[21px]'} font-extrabold {cat.theme
										.titleText} font-['Outfit','Anek_Bangla',sans-serif] leading-[1.15] tracking-tight line-clamp-2"
									title={cat.name}
								>
									{cat.name}
								</h3>
							</div>

							<span
								class="mt-3 flex {isWide
									? 'h-9 w-9 sm:h-[42px] sm:w-[42px]'
									: 'h-8 w-8 sm:h-9 sm:w-9'} shrink-0 items-center justify-center rounded-full {cat
									.theme.actionBtn} transition-all duration-300"
							>
								{#if isWide}
									<ArrowRight
										class="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
									/>
								{:else}
									<ArrowUpRight
										class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
									/>
								{/if}
							</span>
						</div>

						<div
							class="relative z-0 flex items-center justify-end shrink-0 {isWide
								? 'w-[42%] sm:w-[44%] self-center h-full max-h-[168px]'
								: 'w-[40%] sm:w-[42%] self-end h-[112px] sm:h-[126px]'}"
						>
							{#if cat.image && !failedImages[cat.id]}
								{#if cutoutImages}
									<img
										src={cat.image}
										alt={cat.name}
										loading="lazy"
										decoding="async"
										onerror={() => {
											failedImages[cat.id] = true;
										}}
										class="h-full w-full object-contain object-right-bottom drop-shadow-[0_12px_18px_rgba(15,23,42,0.16)] transition-transform duration-500 ease-out group-hover:scale-[1.08]"
									/>
								{:else}
									<div
										class="h-full w-full overflow-hidden rounded-2xl border border-white/75 bg-white/55 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)]"
									>
										<img
											src={cat.image}
											alt={cat.name}
											loading="lazy"
											decoding="async"
											onerror={() => {
												failedImages[cat.id] = true;
											}}
											class="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.08]"
										/>
									</div>
								{/if}
							{:else if cat.icon && cat.icon.length <= 4}
								<div
									class="flex h-full w-full items-center justify-center rounded-2xl border border-white/70 bg-white/50 backdrop-blur-xs"
								>
									<span
										class="text-4xl sm:text-5xl drop-shadow-xs transition-transform duration-300 group-hover:scale-110"
									>
										{cat.icon}
									</span>
								</div>
							{:else}
								<div
									class="flex h-full w-full items-center justify-center rounded-2xl border border-white/70 bg-white/50 backdrop-blur-xs text-slate-700"
								>
									<Sprout
										class="h-8 w-8 sm:h-10 sm:w-10 transition-transform duration-300 group-hover:scale-110"
									/>
								</div>
							{/if}
						</div>
					</a>
				{/if}
			{/each}
		</div>
	</section>
{/if}
