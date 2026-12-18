<script lang="ts">
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowUpRight, Sprout } from 'lucide-svelte';

	interface Props {
		categories?: any[];
		eyebrow?: string;
		title?: string;
		viewAllLabel?: string;
		/** গ্রিডে সর্বোচ্চ কয়টি ফোল্ডার কার্ড দেখাবে (ডিফল্ট: ৮টি, প্রতি সারিতে ৪টি করে) */
		maxItems?: number;
	}

	let {
		categories = [],
		eyebrow = 'CURATED DEPARTMENTS',
		title = 'Shop By Category',
		viewAllLabel = 'Browse All Categories',
		maxItems = 8
	}: Props = $props();

	interface FolderPalette {
		fill: string;
		stroke: string;
		tabText: string;
		subText: string;
	}

	interface FolderCategory {
		id: string;
		name: string;
		slug: string;
		subtitle: string;
		image: string;
		icon: string;
		countLabel: string;
		palette: FolderPalette;
	}

	// ডেমো ইমেজের ৪টি প্রিমিয়াম ফোল্ডার টিন্ট প্যালেট
	const FOLDER_PALETTES: FolderPalette[] = [
		// 1. Warm Champagne
		{
			fill: '#f6e6cb',
			stroke: '#e5d1b0',
			tabText: 'text-[#523d22]',
			subText: 'text-[#5b4c3a]'
		},
		// 2. Soft Mint Sage
		{
			fill: '#d8e6dc',
			stroke: '#bcd2c3',
			tabText: 'text-[#163828]',
			subText: 'text-[#284738]'
		},
		// 3. Soft Alabaster Rose
		{
			fill: '#f5e6e7',
			stroke: '#e4d0d2',
			tabText: 'text-[#54383b]',
			subText: 'text-[#5c4548]'
		},
		// 4. Soft Warm Oat
		{
			fill: '#ece8df',
			stroke: '#dad4c7',
			tabText: 'text-[#423f38]',
			subText: 'text-[#524e46]'
		}
	];

	// লাইভ ডাটাবেস রেকর্ড থেকে ডাইনামিক ম্যাপিং
	const displayCategories = $derived.by<FolderCategory[]>(() => {
		if (!categories || categories.length === 0) return [];
		return categories.slice(0, maxItems).map((cat, idx) => {
			const hasCount =
				cat.productsCount !== undefined &&
				cat.productsCount !== null &&
				Number(cat.productsCount) > 0;

			const rawSub =
				typeof cat.subtitle === 'string' && cat.subtitle.trim()
					? cat.subtitle.trim()
					: typeof cat.description === 'string' && cat.description.trim()
						? cat.description.trim()
						: 'Explore collection';

			return {
				id: String(cat.id ?? idx),
				name: cat.name || 'Category',
				slug: cat.slug || cat.id,
				subtitle: rawSub,
				image: cat.image || '',
				icon: cat.icon || '',
				countLabel: hasCount ? `${cat.productsCount}+ Items` : 'Featured',
				palette: FOLDER_PALETTES[idx % FOLDER_PALETTES.length]
			};
		});
	});

	let failedImages = $state<Record<string, boolean>>({});

	/**
	 * প্রিসিশন C1-কন্টিনিউয়াস SVG পাথ (viewBox 0 0 280 370):
	 * - ওপরে বাম পাশে স্টেপড ফোল্ডার ট্যাব (S-curve সহ)
	 * - নিচে ডান পাশে স্মুথ ইনভার্টেড কাটআউট নচ
	 */
	const FOLDER_CARD_PATH =
		'M 2 22 A 20 20 0 0 1 22 2 L 118 2 C 132 2, 136 36, 150 36 L 258 36 A 20 20 0 0 1 278 56 L 278 283 A 18 18 0 0 1 260 301 L 234 301 A 24 24 0 0 0 210 325 L 210 350 A 18 18 0 0 1 192 368 L 22 368 A 20 20 0 0 1 2 348 Z';
</script>

{#if displayCategories.length > 0}
	<!-- Category View 6: Sculpted Folder-Tab & Circular Medallion Cards (shadcn-svelte + Svelte 5) -->
	<section
		aria-labelledby="folder-category-heading"
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-11 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Centered Editorial Header + Right-Aligned Browse All Pill on Desktop -->
		<div class="relative flex flex-col items-center text-center mb-7 sm:mb-10">
			{#if eyebrow}
				<Badge
					variant="default"
					class="mb-2.5 sm:mb-3 rounded-full bg-[#0d3b2c] hover:bg-[#0d3b2c] px-3.5 sm:px-4 py-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.11em] text-white font-['Outfit',sans-serif]"
				>
					{eyebrow}
				</Badge>
			{/if}

			<h2
				id="folder-category-heading"
				class="text-2xl sm:text-4xl md:text-[42px] font-extrabold text-[#1c1b19] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-none"
			>
				{title}
			</h2>

			<div class="mt-3.5 lg:mt-0 lg:absolute lg:right-0 lg:bottom-0.5">
				<Button
					href="/catalog/all-category"
					variant="outline"
					class="h-8.5 sm:h-10 rounded-full border-[#1d3b30]/45 bg-transparent hover:bg-[#0d3b2c] hover:border-[#0d3b2c] text-[#182620] hover:text-white px-4 sm:px-5 text-[11px] sm:text-xs font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-none transition-all cursor-pointer"
				>
					<span>{viewAllLabel}</span>
					<ArrowUpRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
				</Button>
			</div>
		</div>

		<!-- Responsive 2-Col (Mobile) -> 4-Col (Desktop) Folder-Tab Medallion Grid -->
		<div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
			{#each displayCategories as cat (cat.id)}
				<a
					href="/categories/{cat.slug}"
					data-sveltekit-preload-data="hover"
					class="group relative aspect-[280/370] w-full transition-transform duration-300 ease-out hover:-translate-y-1.5 focus-visible:outline-none select-none cursor-pointer"
				>
					<!-- 1. Precision Vector Folder-Tab + Inverted-Notch Card Silhouette -->
					<svg
						viewBox="0 0 280 370"
						aria-hidden="true"
						class="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_12px_26px_rgba(24,24,22,0.06)] group-hover:drop-shadow-[0_18px_34px_rgba(16,120,78,0.18)] transition-[filter] duration-300"
					>
						<path
							d={FOLDER_CARD_PATH}
							fill={cat.palette.fill}
							stroke={cat.palette.stroke}
							stroke-width="1.6"
							class="transition-[stroke,stroke-width] duration-300 group-hover:stroke-[#1b8a5a] group-hover:[stroke-width:2px]"
						/>
					</svg>

					<!-- 2. Content Overlay Aligned to Folder Coordinates -->
					<div class="relative z-10 flex h-full w-full flex-col justify-between p-[5.5%] sm:p-[6.5%]">
						<!-- Top-Left Folder Tab Item Count -->
						<div class="flex h-[7%] items-center max-w-[46%]">
							<span
								class="truncate text-[10px] sm:text-[12.5px] font-semibold {cat.palette
									.tabText} group-hover:text-[#0d3b2c] font-['Outfit','Anek_Bangla',sans-serif] leading-none transition-colors"
							>
								{cat.countLabel}
							</span>
						</div>

						<!-- Center Double-Ringed Circular Studio Medallion -->
						<div class="my-auto flex items-center justify-center pt-[4%] pb-[2%]">
							<div
								class="aspect-square w-[74%] sm:w-[76%] rounded-full bg-white/85 p-1 sm:p-1.5 ring-1 ring-black/8 group-hover:ring-2 group-hover:ring-[#1b8a5a] shadow-[0_12px_26px_-8px_rgba(20,20,18,0.16)] transition-all duration-300"
							>
								<div
									class="relative h-full w-full overflow-hidden rounded-full border-2 border-white bg-[#ece9e2]"
								>
									{#if cat.image && !failedImages[cat.id]}
										<img
											src={cat.image}
											alt={cat.name}
											loading="lazy"
											decoding="async"
											onerror={() => {
												failedImages[cat.id] = true;
											}}
											class="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-108"
										/>
									{:else if cat.icon && cat.icon.length <= 4}
										<div
											class="flex h-full w-full items-center justify-center bg-gradient-to-b from-white/80 to-white/40"
										>
											<span
												class="text-4xl sm:text-5xl drop-shadow-xs transition-transform duration-300 group-hover:scale-110"
											>
												{cat.icon}
											</span>
										</div>
									{:else}
										<div
											class="flex h-full w-full items-center justify-center bg-gradient-to-b from-white/85 to-emerald-50/50 text-[#0d3b2c]"
										>
											<Sprout
												class="h-9 w-9 sm:h-11 sm:w-11 transition-transform duration-300 group-hover:scale-110"
											/>
										</div>
									{/if}
								</div>
							</div>
						</div>

						<!-- Bottom-Left Category Title & Subtitle (Cleared of Bottom-Right Notch) -->
						<div class="pr-[26%] space-y-0.5 sm:space-y-1">
							<h3
								class="text-[13px] sm:text-[19px] lg:text-[21px] font-extrabold text-[#191817] group-hover:text-[#0b3829] font-['Outfit','Anek_Bangla',sans-serif] leading-[1.12] tracking-tight line-clamp-2 transition-colors"
								title={cat.name}
							>
								{cat.name}
							</h3>
							<p
								class="truncate text-[10px] sm:text-xs font-medium {cat.palette
									.subText} group-hover:text-[#164e3b] transition-colors"
							>
								{cat.subtitle}
							</p>
						</div>
					</div>

					<!-- 3. Bottom-Right Notch Floating Circular Arrow Button -->
					<span
						aria-hidden="true"
						class="absolute right-[2.2%] bottom-[1.8%] z-20 flex h-[13.2%] aspect-square items-center justify-center rounded-full bg-white text-[#191817] shadow-[0_6px_16px_rgba(15,23,42,0.10)] border border-slate-200/60 group-hover:border-[#0d4a36] group-hover:bg-[#0d4a36] group-hover:text-white group-hover:shadow-[0_8px_20px_rgba(13,74,54,0.36)] group-focus-visible:ring-2 group-focus-visible:ring-[#0d4a36] transition-all duration-300"
					>
						<ArrowUpRight
							class="h-[44%] w-[44%] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
						/>
					</span>
				</a>
			{/each}
		</div>
	</section>
{/if}
