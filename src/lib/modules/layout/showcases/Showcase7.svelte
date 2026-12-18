<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowUp, ArrowDown, ArrowUpRight } from 'lucide-svelte';

	interface Props {
		carousels?: any[];
		/** প্রতি স্লাইডের অটো-প্লে সময় (মিলিসেকেন্ডে, ডিফল্ট ৫০০০ms) */
		autoplayMs?: number;
		ctaLabel?: string;
		liveLabel?: string;
	}

	let {
		carousels = [],
		autoplayMs = 5000,
		ctaLabel = 'Explore Drop',
		liveLabel = 'LIVE'
	}: Props = $props();

	interface HeroSlide {
		id: string;
		name: string;
		description: string;
		image: string;
		mobileImage: string;
		targetUrl: string;
	}

	// Strict Live-Data: শুধুমাত্র ডাটাবেসের আসল ক্যারোসেল ডেটা ম্যাপ করা হচ্ছে (জিরো ডামি ব্যানার)
	const slides = $derived.by<HeroSlide[]>(() => {
		if (!Array.isArray(carousels) || carousels.length === 0) return [];
		return carousels
			.filter((c: any) => Boolean(c?.image || c?.name))
			.map((c: any, idx: number) => ({
				id: String(c.id ?? idx),
				name: typeof c.name === 'string' ? c.name.trim() : '',
				description: typeof c.description === 'string' ? c.description.trim() : '',
				image: typeof c.image === 'string' ? c.image : '',
				mobileImage: typeof c.mobileImage === 'string' ? c.mobileImage : '',
				targetUrl: c.targetUrl || '/catalog/all-product'
			}));
	});

	let currentSlide = $state(0);
	let progress = $state(0);
	let isPaused = $state(false);
	let failedImages = $state<Record<string, boolean>>({});
	let touchStartX = 0;

	const safeSlideIdx = $derived(
		slides.length > 0 ? Math.min(currentSlide, slides.length - 1) : 0
	);
	const upNextIdx = $derived(
		slides.length > 1 ? (safeSlideIdx + 1) % slides.length : 0
	);
	const trendingIdx = $derived(
		slides.length > 2 ? (safeSlideIdx + 2) % slides.length : 0
	);

	// ডান পাশের ভার্টিক্যাল লেজার ডকে সর্বোচ্চ ৫টি স্লাইড ইনডিকেটর দেখানোর উইন্ডো
	const laserIndices = $derived.by<number[]>(() => {
		const total = slides.length;
		if (total <= 1) return [];
		if (total <= 5) return slides.map((_, i) => i);
		const start = Math.min(Math.max(0, safeSlideIdx - 2), total - 5);
		return [start, start + 1, start + 2, start + 3, start + 4];
	});

	function isPhoto(image: string, id: string): boolean {
		return Boolean(image) && !failedImages[id] && !/\.svg($|\?)/i.test(image);
	}

	function padNumber(num: number): string {
		return String(num).padStart(2, '0');
	}

	function goToSlide(idx: number) {
		if (slides.length <= 1) return;
		currentSlide = ((idx % slides.length) + slides.length) % slides.length;
		progress = 0;
	}

	function nextSlide() {
		goToSlide(safeSlideIdx + 1);
	}

	function prevSlide() {
		goToSlide(safeSlideIdx - 1);
	}

	function handleTouchStart(e: TouchEvent) {
		touchStartX = e.changedTouches[0].screenX;
	}

	function handleTouchEnd(e: TouchEvent) {
		const diff = touchStartX - e.changedTouches[0].screenX;
		if (diff > 45) nextSlide();
		else if (diff < -45) prevSlide();
	}

	function handleSectionKeydown(e: KeyboardEvent) {
		if (slides.length <= 1) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
			e.preventDefault();
			nextSlide();
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
			e.preventDefault();
			prevSlide();
		}
	}

	// 60fps স্মুথ ভার্টিক্যাল লেজার অটো-প্লে প্রগ্রেস অ্যানিমেশন
	onMount(() => {
		const prefersReduced =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

		let rafId = 0;
		let lastTs = 0;

		const tick = (ts: number) => {
			rafId = requestAnimationFrame(tick);

			if (slides.length <= 1 || isPaused || prefersReduced) {
				lastTs = ts;
				return;
			}

			if (!lastTs) {
				lastTs = ts;
				return;
			}

			const deltaMs = Math.min(100, ts - lastTs);
			lastTs = ts;

			const nextProg = progress + (deltaMs / autoplayMs) * 100;
			if (nextProg >= 100) {
				currentSlide = (safeSlideIdx + 1) % slides.length;
				progress = 0;
			} else {
				progress = nextProg;
			}
		};

		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	});
</script>

{#if slides.length > 0}
	{@const activeSlide = slides[safeSlideIdx]}
	{@const hasMultiple = slides.length > 1}
	{@const hasThird = slides.length > 2}

	<!-- Showcase 7: Spatial Obsidian-Glass & Dual-Contrast Bento Hero (shadcn-svelte + Svelte 5) -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		aria-roledescription="carousel"
		aria-label="স্পেশিয়াল হিরো শোকেস"
		onmouseenter={() => (isPaused = true)}
		onmouseleave={() => (isPaused = false)}
		onfocusin={() => (isPaused = true)}
		onfocusout={() => (isPaused = false)}
		onkeydown={handleSectionKeydown}
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-4 font-['Anek_Bangla',sans-serif]"
	>
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 items-stretch">
			<!-- =============================================================== -->
			<!-- 1. LEFT MAIN SPATIAL OBSIDIAN-GLASS STAGE                       -->
			<!-- =============================================================== -->
			<Card.Root
				style="--obsidian-frame: #0f121b;"
				ontouchstart={handleTouchStart}
				ontouchend={handleTouchEnd}
				class="{hasMultiple
					? 'lg:col-span-8'
					: 'lg:col-span-12'} relative gap-0 rounded-[24px] sm:rounded-[32px] border border-slate-800/90 bg-[var(--obsidian-frame)] p-2 sm:p-3 text-white shadow-[0_22px_50px_-14px_rgba(10,14,24,0.38)] select-none"
			>
				<div
					class="relative w-full overflow-hidden rounded-[18px] sm:rounded-[24px] border border-white/10 bg-[#151924] min-h-[290px] sm:min-h-[390px] lg:h-[475px]"
				>
					<!-- Crossfading Main Banner Slides -->
					{#each slides as slide, index (slide.id)}
						{@const isCurrent = index === safeSlideIdx}
						<a
							href={slide.targetUrl}
							tabindex={isCurrent ? 0 : -1}
							aria-hidden={!isCurrent}
							class="absolute inset-0 block h-full w-full transition-[opacity,transform] duration-700 ease-out {isCurrent
								? 'z-10 opacity-100 scale-100'
								: 'z-0 opacity-0 scale-[1.04] pointer-events-none'}"
						>
							{#if isPhoto(slide.image, slide.id)}
								{#if slide.mobileImage}
									<picture class="block h-full w-full">
										<source media="(max-width: 640px)" srcset={slide.mobileImage} />
										<img
											src={slide.image}
											alt={slide.name || `Banner ${index + 1}`}
											loading={index === 0 ? 'eager' : 'lazy'}
											fetchpriority={index === 0 ? 'high' : 'auto'}
											onerror={() => {
												failedImages[slide.id] = true;
											}}
											class="h-full w-full object-cover object-center"
										/>
									</picture>
								{:else}
									<img
										src={slide.image}
										alt={slide.name || `Banner ${index + 1}`}
										loading={index === 0 ? 'eager' : 'lazy'}
										fetchpriority={index === 0 ? 'high' : 'auto'}
										onerror={() => {
											failedImages[slide.id] = true;
										}}
										class="h-full w-full object-cover object-center"
									/>
								{/if}
							{:else}
								<div
									class="h-full w-full bg-gradient-to-br from-[#171c28] via-[#1f2637] to-[#0f2421]"
								>
									<div
										class="pointer-events-none absolute right-10 top-10 h-64 w-64 rounded-full bg-[#2ef2a9]/12 blur-3xl"
									></div>
								</div>
							{/if}

							<!-- Subtle Edge Depth Vignette -->
							<div
								class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"
							></div>
						</a>
					{/each}

					<!-- Top-Left Stepped Architectural Cutout Tab with Glowing Electric-Mint LIVE Pill -->
					<div
						class="
							pointer-events-none absolute -top-px -left-px z-20 rounded-br-[20px] sm:rounded-br-[26px] bg-[var(--obsidian-frame)] pt-0.5 pl-0.5 pr-3 pb-2 sm:pr-4 sm:pb-3
							before:pointer-events-none before:absolute before:top-px before:-right-4 before:h-4 before:w-4 before:bg-[radial-gradient(circle_at_100%_100%,transparent_15.5px,var(--obsidian-frame)_16px)]
							after:pointer-events-none after:absolute after:-bottom-4 after:left-px after:h-4 after:w-4 after:bg-[radial-gradient(circle_at_100%_100%,transparent_15.5px,var(--obsidian-frame)_16px)]
						"
					>
						<Badge
							variant="default"
							class="rounded-full border-0 bg-[#2ef2a9] hover:bg-[#2ef2a9] px-3 sm:px-3.5 py-1 text-[10px] sm:text-xs font-extrabold tracking-wider text-[#061811] font-['Outfit',sans-serif] shadow-[0_0_22px_rgba(46,242,169,0.45)] flex items-center gap-1.5"
						>
							<span class="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[#061811] animate-pulse"></span>
							<span>{liveLabel}</span>
							<span class="opacity-55">•</span>
							<span>{padNumber(safeSlideIdx + 1)} / {padNumber(slides.length)}</span>
						</Badge>
					</div>

					<!-- Bottom-Left Floating Translucent Dark Spatial-Glass Card -->
					{#if activeSlide.name || activeSlide.description}
						<div
							class="pointer-events-none absolute left-3 bottom-3 right-14 sm:right-auto sm:left-6 sm:bottom-6 z-20 sm:max-w-[390px] rounded-[18px] sm:rounded-[24px] border border-white/25 bg-[#121620]/62 backdrop-blur-2xl p-4 sm:p-6 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.60)]"
						>
							{#if activeSlide.name}
								<h2
									class="text-lg sm:text-3xl lg:text-[34px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-[1.12] line-clamp-2"
								>
									{activeSlide.name}
								</h2>
							{/if}

							{#if activeSlide.description}
								<p
									class="mt-1.5 sm:mt-2.5 text-[11.5px] sm:text-sm font-normal text-slate-300/90 leading-relaxed line-clamp-2"
								>
									{activeSlide.description}
								</p>
							{/if}

							<div class="mt-3.5 sm:mt-5 pointer-events-auto w-fit">
								<Button
									href={activeSlide.targetUrl}
									class="group/cta h-8.5 sm:h-10 rounded-full border-0 bg-[#2ef2a9] hover:bg-[#54f7ba] text-[#051810] px-4 sm:px-5 text-[11px] sm:text-xs font-extrabold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-[0_0_24px_rgba(46,242,169,0.42)] transition-all cursor-pointer active:scale-95"
								>
									<span>{ctaLabel}</span>
									<ArrowUpRight
										class="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.4] transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
									/>
								</Button>
							</div>
						</div>
					{:else}
						<div class="absolute left-4 bottom-4 sm:left-6 sm:bottom-6 z-20">
							<Button
								href={activeSlide.targetUrl}
								class="h-9 sm:h-10 rounded-full border-0 bg-[#2ef2a9] hover:bg-[#54f7ba] text-[#051810] px-4.5 sm:px-5 text-xs font-extrabold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-[0_0_24px_rgba(46,242,169,0.42)] cursor-pointer"
							>
								<span>{ctaLabel}</span>
								<ArrowUpRight class="h-4 w-4 stroke-[2.4]" />
							</Button>
						</div>
					{/if}

					<!-- Right-Edge Vertical Frosted-Glass Laser Progress & Up/Down Control Capsule -->
					{#if hasMultiple}
						<div
							class="absolute right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-2 sm:gap-2.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-xl p-1 sm:p-1.5 shadow-[0_14px_32px_rgba(0,0,0,0.40)]"
						>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								onclick={prevSlide}
								aria-label="আগের ব্যানার"
								class="h-7 w-7 sm:h-8.5 sm:w-8.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/25 text-white cursor-pointer active:scale-90"
							>
								<ArrowUp class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>

							<!-- Glowing Vertical Laser Progress Segments -->
							<div class="flex flex-col items-center gap-1.5 py-0.5">
								{#each laserIndices as idx}
									{@const isLaserActive = idx === safeSlideIdx}
									<button
										type="button"
										aria-label="স্লাইড {idx + 1}"
										onclick={() => goToSlide(idx)}
										class="w-1 sm:w-1.5 {isLaserActive
											? 'h-8 sm:h-11'
											: 'h-5 sm:h-6'} overflow-hidden rounded-full bg-white/20 hover:bg-white/35 transition-all duration-300 cursor-pointer"
									>
										{#if isLaserActive}
											<span
												style="height: {progress}%;"
												class="block w-full rounded-full bg-[#2ef2a9] shadow-[0_0_10px_#2ef2a9]"
											></span>
										{/if}
									</button>
								{/each}
							</div>

							<Button
								type="button"
								variant="ghost"
								size="icon"
								onclick={nextSlide}
								aria-label="পরের ব্যানার"
								class="h-7 w-7 sm:h-8.5 sm:w-8.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/25 text-white cursor-pointer active:scale-90"
							>
								<ArrowDown class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>
						</div>
					{/if}
				</div>
			</Card.Root>

			<!-- =============================================================== -->
			<!-- 2. RIGHT DUAL-CONTRAST BENTO PREVIEW STACK (WHITE + GRAPHITE)   -->
			<!-- =============================================================== -->
			{#if hasMultiple}
				{@const upNextSlide = slides[upNextIdx]}
				<div
					class="lg:col-span-4 grid {hasThird
						? 'grid-cols-2 lg:grid-cols-1 lg:grid-rows-2'
						: 'grid-cols-1'} gap-3 sm:gap-4"
				>
					<!-- Card A: Crisp Pure-White Modern Tech Bento Tile ('UP NEXT') -->
					<button
						type="button"
						onclick={() => goToSlide(upNextIdx)}
						aria-label="পরের ব্যানারে যান: {upNextSlide.name || `Slide ${upNextIdx + 1}`}"
						class="group relative flex flex-col justify-between rounded-[22px] sm:rounded-[28px] border border-slate-200/90 bg-white p-2.5 sm:p-3.5 text-left text-[#0d1017] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.10)] hover:shadow-[0_20px_42px_-12px_rgba(15,23,42,0.16)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2ef2a9]"
					>
						<div
							class="relative w-full flex-1 min-h-[105px] sm:min-h-[135px] overflow-hidden rounded-[15px] sm:rounded-[18px] bg-slate-100"
						>
							{#if isPhoto(upNextSlide.image, upNextSlide.id)}
								<img
									src={upNextSlide.mobileImage || upNextSlide.image}
									alt={upNextSlide.name || `Slide ${upNextIdx + 1}`}
									loading="lazy"
									decoding="async"
									onerror={() => {
										failedImages[upNextSlide.id] = true;
									}}
									class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
								/>
							{:else}
								<div
									class="h-full w-full bg-gradient-to-br from-slate-200 via-slate-100 to-slate-300"
								></div>
							{/if}

							<Badge
								variant="secondary"
								class="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 rounded-full border border-slate-200/80 bg-white/92 backdrop-blur-md px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-[#0d1017] font-['Outfit',sans-serif] shadow-2xs"
							>
								{padNumber(upNextIdx + 1)} • UP NEXT
							</Badge>
						</div>

						<div class="mt-2.5 sm:mt-3 flex items-end justify-between gap-2 px-1 pb-0.5">
							<h3
								class="text-xs sm:text-lg lg:text-[20px] font-extrabold text-[#0d1017] font-['Outfit','Anek_Bangla',sans-serif] leading-[1.15] tracking-tight line-clamp-2"
							>
								{upNextSlide.name || `Campaign ${padNumber(upNextIdx + 1)}`}
							</h3>

							<span
								class="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#0d1017] group-hover:bg-[#192030] text-white shadow-xs transition-all duration-300"
							>
								<ArrowUpRight
									class="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
								/>
							</span>
						</div>
					</button>

					<!-- Card B: Frosted-Graphite Dark Glass Bento Tile ('TRENDING') -->
					{#if hasThird}
						{@const trendingSlide = slides[trendingIdx]}
						<button
							type="button"
							onclick={() => goToSlide(trendingIdx)}
							aria-label="ট্রেন্ডিং ব্যানারে যান: {trendingSlide.name || `Slide ${trendingIdx + 1}`}"
							class="group relative flex flex-col justify-between rounded-[22px] sm:rounded-[28px] border border-white/15 bg-gradient-to-b from-[#444852] to-[#272a33] p-2.5 sm:p-3.5 text-left text-white shadow-[0_16px_38px_-12px_rgba(15,23,42,0.28)] hover:shadow-[0_22px_46px_-12px_rgba(15,23,42,0.38)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2ef2a9]"
						>
							<div
								class="relative w-full flex-1 min-h-[105px] sm:min-h-[135px] overflow-hidden rounded-[15px] sm:rounded-[18px] bg-[#171a21]"
							>
								{#if isPhoto(trendingSlide.image, trendingSlide.id)}
									<img
										src={trendingSlide.mobileImage || trendingSlide.image}
										alt={trendingSlide.name || `Slide ${trendingIdx + 1}`}
										loading="lazy"
										decoding="async"
										onerror={() => {
											failedImages[trendingSlide.id] = true;
										}}
										class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
									/>
								{:else}
									<div
										class="h-full w-full bg-gradient-to-br from-[#1f2430] via-[#151821] to-[#112620]"
									></div>
								{/if}

								<Badge
									variant="secondary"
									class="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 rounded-full border border-white/15 bg-black/55 backdrop-blur-md px-2.5 py-0.5 text-[9px] sm:text-[10.5px] font-extrabold uppercase tracking-wider text-white font-['Outfit',sans-serif]"
								>
									{padNumber(trendingIdx + 1)} • TRENDING
								</Badge>
							</div>

							<div class="mt-2.5 sm:mt-3 flex items-end justify-between gap-2 px-1 pb-0.5">
								<h3
									class="text-xs sm:text-lg lg:text-[20px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] leading-[1.15] tracking-tight line-clamp-2"
								>
									{trendingSlide.name || `Campaign ${padNumber(trendingIdx + 1)}`}
								</h3>

								<span
									class="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#2ef2a9] group-hover:bg-[#56f8bc] text-[#051810] shadow-[0_0_20px_rgba(46,242,169,0.48)] transition-all duration-300"
								>
									<ArrowUpRight
										class="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 stroke-[2.3] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
									/>
								</span>
							</div>
						</button>
					{/if}
				</div>
			{/if}
		</div>
	</section>
{/if}
