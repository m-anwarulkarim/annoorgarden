<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-svelte';

	interface Props {
		carousels?: any[];
		/** প্রতি স্লাইডের অটো-প্লে সময় (মিলিসেকেন্ডে, ডিফল্ট ৫০০০ms) */
		autoplayMs?: number;
		campaignTag?: string;
		ctaLabel?: string;
		secondaryCtaLabel?: string;
		secondaryCtaHref?: string;
	}

	let {
		carousels = [],
		autoplayMs = 5000,
		campaignTag = 'NEW CAMPAIGN',
		ctaLabel = 'Explore Collection',
		secondaryCtaLabel = 'All Products',
		secondaryCtaHref = '/catalog/all-product'
	}: Props = $props();

	interface HeroSlide {
		id: string;
		name: string;
		description: string;
		image: string;
		mobileImage: string;
		targetUrl: string;
	}

	const fallbackStoreTitle = $derived(
		page.data?.websiteInfo?.websiteName || 'Featured Collection'
	);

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
	const nextSlideIdx = $derived(
		slides.length > 1 ? (safeSlideIdx + 1) % slides.length : 0
	);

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
		if (e.key === 'ArrowRight') {
			e.preventDefault();
			nextSlide();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prevSlide();
		}
	}

	// 60fps স্মুথ চ্যাপ্টার প্রগ্রেস বার অ্যানিমেশন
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
	{@const nextItem = slides[nextSlideIdx]}
	{@const hasMultiple = slides.length > 1}

	<!-- Showcase 6: Unobstructed Split Architectural Bento & Up-Next Preview Hero -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		aria-roledescription="carousel"
		aria-label="প্রধান কালেকশন শোকেস"
		onmouseenter={() => (isPaused = true)}
		onmouseleave={() => (isPaused = false)}
		onfocusin={() => (isPaused = true)}
		onfocusout={() => (isPaused = false)}
		onkeydown={handleSectionKeydown}
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-4 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Unified Outer Rounded-[32px] Architectural Shell -->
		<Card.Root
			class="gap-0 rounded-[26px] sm:rounded-[34px] border border-white/95 bg-white p-2 sm:p-3.5 ring-1 ring-slate-200/80 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.10)] select-none"
		>
			<div class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
				<!-- =============================================================== -->
				<!-- 1. LEFT EDITORIAL PANEL (Mobile: Below Image | Desktop: Left)   -->
				<!-- =============================================================== -->
				<div
					class="order-2 lg:order-1 lg:col-span-5 flex flex-col justify-between rounded-[20px] sm:rounded-[24px] border border-[#eae4d8] bg-[#f5f2ea] p-5 sm:p-8 lg:p-9 lg:min-h-[455px]"
				>
					<!-- Top Campaign Counter Badge -->
					<div>
						<Badge
							variant="default"
							class="rounded-full bg-[#123f30] hover:bg-[#123f30] px-3.5 py-1 text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.09em] text-white font-['Outfit',sans-serif]"
						>
							<span>{padNumber(safeSlideIdx + 1)} / {padNumber(slides.length)}</span>
							<span class="mx-1.5 opacity-60">•</span>
							<span>{campaignTag}</span>
						</Badge>
					</div>

					<!-- Center Headline, Description & Dual Action Pills -->
					<div class="my-6 sm:my-8 space-y-3.5 sm:space-y-4">
						<h2
							class="text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0b0e17] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-[1.1] line-clamp-3"
						>
							{activeSlide.name || fallbackStoreTitle}
						</h2>

						{#if activeSlide.description}
							<p
								class="text-xs sm:text-[15px] font-normal text-[#4b4e54] leading-relaxed line-clamp-3 max-w-md"
							>
								{activeSlide.description}
							</p>
						{/if}

						<div class="pt-2 sm:pt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
							<Button
								href={activeSlide.targetUrl}
								class="h-10 sm:h-11.5 rounded-full bg-[#090d1a] hover:bg-[#123f30] text-white px-5 sm:px-6 text-xs sm:text-[13px] font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-2 shadow-xs transition-colors cursor-pointer active:scale-95"
							>
								<span>{ctaLabel}</span>
								<ArrowRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>

							{#if secondaryCtaLabel}
								<Button
									href={secondaryCtaHref}
									variant="outline"
									class="h-10 sm:h-11.5 rounded-full border-[#d5cfc2] bg-transparent hover:bg-white text-[#151821] px-4.5 sm:px-5.5 text-xs sm:text-[13px] font-semibold font-['Outfit','Anek_Bangla',sans-serif] shadow-none transition-colors cursor-pointer active:scale-95"
								>
									<span>{secondaryCtaLabel}</span>
								</Button>
							{/if}
						</div>
					</div>

					<!-- Bottom Interactive Numbered Chapter Tabs (01, 02...) + Prev/Next Arrows -->
					{#if hasMultiple}
						<div class="flex items-end justify-between gap-3 pt-1">
							<div
								role="tablist"
								aria-label="ব্যানার চ্যাপ্টার ট্যাব"
								class="flex items-end gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar py-0.5"
							>
								{#each slides as _, i}
									{@const isActive = i === safeSlideIdx}
									<button
										type="button"
										role="tab"
										aria-selected={isActive}
										aria-label="স্লাইড {i + 1}-এ যান"
										onclick={() => goToSlide(i)}
										class="group/tab flex flex-col items-start gap-1.5 shrink-0 cursor-pointer focus-visible:outline-none"
									>
										<span
											class="text-xs sm:text-[13px] font-bold font-['Outfit',sans-serif] transition-colors {isActive
												? 'text-[#0b0e17]'
												: 'text-[#848078] group-hover/tab:text-[#35332f]'}"
										>
											{padNumber(i + 1)}
										</span>

										<span
											class="block h-[2.5px] w-7 sm:w-9 overflow-hidden rounded-full bg-[#ded9ce]"
										>
											{#if isActive}
												<span
													style="width: {progress}%;"
													class="block h-full rounded-full bg-[#0b0e17]"
												></span>
											{/if}
										</span>
									</button>
								{/each}
							</div>

							<div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
								<Button
									type="button"
									variant="outline"
									size="icon"
									onclick={prevSlide}
									aria-label="আগের ব্যানার"
									class="h-8.5 w-8.5 sm:h-9.5 sm:w-9.5 rounded-full border-[#d6d0c4] bg-transparent hover:bg-white text-[#151821] shadow-none transition-all cursor-pointer active:scale-90"
								>
									<ArrowLeft class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
								</Button>

								<Button
									type="button"
									variant="outline"
									size="icon"
									onclick={nextSlide}
									aria-label="পরের ব্যানার"
									class="h-8.5 w-8.5 sm:h-9.5 sm:w-9.5 rounded-full border-[#d6d0c4] bg-transparent hover:bg-white text-[#151821] shadow-none transition-all cursor-pointer active:scale-90"
								>
									<ArrowRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
								</Button>
							</div>
						</div>
					{:else}
						<div></div>
					{/if}
				</div>

				<!-- =============================================================== -->
				<!-- 2. RIGHT FULL-VISIBILITY VISUAL STAGE + 'UP NEXT' PREVIEW PILL  -->
				<!-- =============================================================== -->
				<div
					ontouchstart={handleTouchStart}
					ontouchend={handleTouchEnd}
					class="order-1 lg:order-2 lg:col-span-7 relative overflow-hidden rounded-[20px] sm:rounded-[24px] bg-[#e3e1dc] aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[455px]"
				>
					{#each slides as slide, index (slide.id)}
						{@const isCurrent = index === safeSlideIdx}
						<a
							href={slide.targetUrl}
							tabindex={isCurrent ? 0 : -1}
							aria-hidden={!isCurrent}
							class="absolute inset-0 block h-full w-full transition-[opacity,transform] duration-700 ease-out {isCurrent
								? 'z-10 opacity-100 scale-100'
								: 'z-0 opacity-0 scale-[1.03] pointer-events-none'}"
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
									class="h-full w-full bg-gradient-to-br from-[#d9d5cb] via-[#e6e3dc] to-[#cfd9d2]"
								></div>
							{/if}
						</a>
					{/each}

					<!-- Bottom-Right Floating Frosted-Glass 'UP NEXT' Preview Chip -->
					{#if hasMultiple}
						<button
							type="button"
							onclick={nextSlide}
							aria-label="পরের ব্যানার দেখুন: {nextItem.name || `Banner ${nextSlideIdx + 1}`}"
							class="group/next absolute right-3 bottom-3 sm:right-5 sm:bottom-5 z-20 flex items-center gap-2.5 sm:gap-3 rounded-full border border-white/85 bg-[#eeece7]/88 hover:bg-white/95 backdrop-blur-xl p-1.5 pr-2 sm:p-2 sm:pr-2.5 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.18)] ring-1 ring-black/5 transition-all cursor-pointer active:scale-95 max-w-[225px] sm:max-w-[275px] text-left"
						>
							<!-- Next Slide Circular Thumbnail -->
							<span
								class="h-8.5 w-8.5 sm:h-11 sm:w-11 shrink-0 overflow-hidden rounded-full border border-white bg-slate-200 shadow-2xs"
							>
								{#if isPhoto(nextItem.image, nextItem.id)}
									<img
										src={nextItem.mobileImage || nextItem.image}
										alt=""
										loading="lazy"
										class="h-full w-full object-cover transition-transform duration-300 group-hover/next:scale-110"
									/>
								{:else}
									<span
										class="block h-full w-full bg-gradient-to-br from-slate-300 to-emerald-200"
									></span>
								{/if}
							</span>

							<!-- Stacked 'UP NEXT' + Next Slide Title -->
							<span class="min-w-0 flex-1 pr-1">
								<span
									class="block text-[8.5px] sm:text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500 font-['Outfit',sans-serif] leading-tight"
								>
									UP NEXT
								</span>
								<span
									class="block truncate text-[11px] sm:text-xs font-extrabold text-[#111318] font-['Outfit','Anek_Bangla',sans-serif] leading-snug"
								>
									{nextItem.name || `Banner ${padNumber(nextSlideIdx + 1)}`}
								</span>
							</span>

							<!-- Deep-Emerald Circular Arrow Indicator -->
							<span
								class="flex h-7.5 w-7.5 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-[#123f30] group-hover/next:bg-[#0b2a20] text-white shadow-2xs transition-colors"
							>
								<ArrowUpRight
									class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-200 group-hover/next:translate-x-0.5 group-hover/next:-translate-y-0.5"
								/>
							</span>
						</button>
					{/if}
				</div>
			</div>
		</Card.Root>
	</section>
{/if}

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
