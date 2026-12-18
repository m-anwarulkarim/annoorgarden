<script lang="ts">
	import { onMount } from 'svelte';
	import * as Card from '#lib/components/ui/card';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import { ArrowLeft, ArrowRight } from 'lucide-svelte';

	interface Props {
		carousels?: any[];
		/** প্রতি স্লাইডের অটো-প্লে সময় (মিলিসেকেন্ডে, ডিফল্ট ৫০০০ms) */
		autoplayMs?: number;
		ctaLabel?: string;
	}

	let {
		carousels = [],
		autoplayMs = 5000,
		ctaLabel = 'Explore Collection'
	}: Props = $props();

	interface HeroSlide {
		id: string;
		name: string;
		description: string;
		image: string;
		mobileImage: string;
		targetUrl: string;
	}

	// Strict Live-Data: শুধুমাত্র ডাটাবেসের আসল ক্যারোসেল ডেটা ম্যাপ করা হচ্ছে (কোনো ফেক প্লেসহোল্ডার নেই)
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

	// ডান পাশের ডেস্কটপ বেনটো প্লেলিস্টে সবসময় সর্বোচ্চ ৩টি কার্ড সমান উচ্চতায় দেখানোর স্মার্ট উইন্ডো
	const desktopPlaylistIndices = $derived.by<number[]>(() => {
		const total = slides.length;
		if (total <= 1) return [];
		if (total <= 3) return slides.map((_, i) => i);

		// স্লাইড ৩টির বেশি হলে বর্তমান অ্যাক্টিভ স্লাইডসহ পরপর ৩টি স্লাইড দেখানো হবে
		const start = Math.min(Math.max(0, safeSlideIdx - 1), total - 3);
		return [start, start + 1, start + 2];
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

	// 60fps স্মুথ অটো-প্লে প্রগ্রেস বার অ্যানিমেশন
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

			const nextProgress = progress + (deltaMs / autoplayMs) * 100;
			if (nextProgress >= 100) {
				currentSlide = (safeSlideIdx + 1) % slides.length;
				progress = 0;
			} else {
				progress = nextProgress;
			}
		};

		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	});
</script>

{#if slides.length > 0}
	{@const activeSlide = slides[safeSlideIdx]}
	{@const hasMultiple = slides.length > 1}

	<!-- Showcase 4: Notched Cinema Stage & Interactive Bento Slide-Playlist (shadcn-svelte + Svelte 5) -->
	<section
		aria-roledescription="carousel"
		aria-label="প্রধান প্রোমোশনাল ব্যানার"
		onmouseenter={() => (isPaused = true)}
		onmouseleave={() => (isPaused = false)}
		onfocusin={() => (isPaused = true)}
		onfocusout={() => (isPaused = false)}
		class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-4 font-['Anek_Bangla',sans-serif]"
	>
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 items-stretch">
			<!-- =============================================================== -->
			<!-- 1. LEFT MAIN NOTCHED CINEMA HERO STAGE                          -->
			<!-- =============================================================== -->
			<Card.Root
				style="--stage-frame: #f3f2ee;"
				ontouchstart={handleTouchStart}
				ontouchend={handleTouchEnd}
				class="{hasMultiple
					? 'lg:col-span-8 xl:col-span-9'
					: 'lg:col-span-12'} relative gap-0 rounded-[24px] sm:rounded-[30px] border border-slate-300/75 bg-[var(--stage-frame)] p-1.5 sm:p-2.5 shadow-[0_16px_40px_-14px_rgba(15,23,42,0.12)] select-none"
			>
				<div
					class="relative w-full overflow-hidden rounded-[18px] sm:rounded-[22px] bg-[#1c1a17] min-h-[260px] sm:min-h-[360px] lg:h-[460px]"
				>
					<!-- Crossfading Hero Slides (First slide eager + high priority for LCP) -->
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
											alt={slide.name || `Slide ${index + 1}`}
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
										alt={slide.name || `Slide ${index + 1}`}
										loading={index === 0 ? 'eager' : 'lazy'}
										fetchpriority={index === 0 ? 'high' : 'auto'}
										onerror={() => {
											failedImages[slide.id] = true;
										}}
										class="h-full w-full object-cover object-center"
									/>
								{/if}
							{:else}
								<!-- Fallback Rich Luxury Gradient Stage when SVG/missing image -->
								<div
									class="h-full w-full bg-gradient-to-br from-[#231f1b] via-[#342c24] to-[#172620]"
								>
									<div
										class="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
									></div>
								</div>
							{/if}

							<!-- Editorial Readability Vignette when text exists -->
							{#if slide.name || slide.description}
								<div
									class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15 sm:bg-gradient-to-r sm:from-black/80 sm:via-black/40 sm:to-transparent"
								></div>
							{/if}
						</a>
					{/each}

					<!-- Top-Left Frosted Slide Counter & Live Emerald Progress Pill -->
					<div
						class="pointer-events-none absolute top-3.5 left-3.5 sm:top-6 sm:left-6 z-20 rounded-2xl sm:rounded-full border border-white/25 bg-white/18 backdrop-blur-md px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
					>
						<div
							class="flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold tracking-[0.08em] uppercase text-white/95 font-['Outfit',sans-serif]"
						>
							<span>{padNumber(safeSlideIdx + 1)} / {padNumber(slides.length)}</span>
							<span class="text-white/50">•</span>
							<span>FEATURED</span>
						</div>

						{#if hasMultiple}
							<div class="mt-1.5 h-1 w-24 sm:w-28 overflow-hidden rounded-full bg-white/25">
								<div
									style="width: {progress}%;"
									class="h-full rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]"
								></div>
							</div>
						{/if}
					</div>

					<!-- Bottom-Left Editorial Copy & Dual-Circle Pill CTA -->
					{#if activeSlide.name || activeSlide.description}
						<div
							class="pointer-events-none absolute inset-x-4 bottom-4 sm:inset-x-auto sm:bottom-8 sm:left-8 z-20 max-w-lg {hasMultiple
								? 'pr-24 sm:pr-28'
								: ''}"
						>
							{#if activeSlide.name}
								<h2
									class="font-serif text-2xl sm:text-4xl lg:text-[44px] font-medium text-white leading-[1.12] tracking-tight drop-shadow-xs line-clamp-2"
								>
									{activeSlide.name}
								</h2>
							{/if}

							{#if activeSlide.description}
								<p
									class="mt-2 sm:mt-3 text-xs sm:text-[15px] font-normal text-white/85 leading-relaxed line-clamp-2 max-w-md"
								>
									{activeSlide.description}
								</p>
							{/if}

							<div class="mt-4 sm:mt-6 pointer-events-auto w-fit">
								<Button
									href={activeSlide.targetUrl}
									class="group/cta h-9.5 sm:h-11.5 rounded-full bg-white hover:bg-[#f4f3ef] text-[#171615] pl-4 sm:pl-5 pr-1.5 text-xs sm:text-[13.5px] font-bold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-2.5 sm:gap-3 shadow-lg transition-all cursor-pointer active:scale-95"
								>
									<span>{ctaLabel}</span>
									<span
										class="flex h-7 w-7 sm:h-8.5 sm:w-8.5 items-center justify-center rounded-full bg-[#181716] group-hover/cta:bg-[#0f5e43] text-white transition-colors"
									>
										<ArrowRight
											class="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform group-hover/cta:translate-x-0.5"
										/>
									</span>
								</Button>
							</div>
						</div>
					{/if}

					<!-- Bottom-Right Smooth Inverted-Corner Cutout Notch with Prev / Next Buttons -->
					{#if hasMultiple}
						<div
							class="
								absolute -right-px -bottom-px z-30 flex items-center gap-1.5 sm:gap-2 rounded-tl-[20px] sm:rounded-tl-[26px] bg-[var(--stage-frame)] pt-2 pl-2.5 pr-1 pb-1 sm:pt-3 sm:pl-3.5 sm:pr-1.5 sm:pb-1.5
								before:pointer-events-none before:absolute before:-top-4 before:right-px before:h-4 before:w-4 before:bg-[radial-gradient(circle_at_0_0,transparent_15.5px,var(--stage-frame)_16px)]
								after:pointer-events-none after:absolute after:bottom-px after:-left-4 after:h-4 after:w-4 after:bg-[radial-gradient(circle_at_0_0,transparent_15.5px,var(--stage-frame)_16px)]
							"
						>
							<Button
								type="button"
								variant="outline"
								size="icon"
								onclick={prevSlide}
								aria-label="আগের ব্যানার"
								class="h-8.5 w-8.5 sm:h-10.5 sm:w-10.5 rounded-full border-slate-300/90 bg-white/85 hover:bg-white text-slate-900 shadow-2xs transition-all cursor-pointer active:scale-90"
							>
								<ArrowLeft class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>

							<Button
								type="button"
								variant="outline"
								size="icon"
								onclick={nextSlide}
								aria-label="পরের ব্যানার"
								class="h-8.5 w-8.5 sm:h-10.5 sm:w-10.5 rounded-full border-slate-300/90 bg-white/85 hover:bg-white text-slate-900 shadow-2xs transition-all cursor-pointer active:scale-90"
							>
								<ArrowRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>
						</div>
					{/if}
				</div>
			</Card.Root>

			<!-- =============================================================== -->
			<!-- 2. RIGHT DESKTOP BENTO SLIDE-PLAYLIST & MOBILE THUMB STRIP      -->
			<!-- =============================================================== -->
			{#if hasMultiple}
				<!-- Desktop (lg+): Stacked Equal-Height Bento Playlist Cards -->
				<div
					role="tablist"
					aria-label="ব্যানার প্লেলিস্ট"
					class="hidden lg:flex lg:col-span-4 xl:col-span-3 flex-col gap-3.5 h-full"
				>
					{#each desktopPlaylistIndices as slideIdx (slides[slideIdx].id)}
						{@const item = slides[slideIdx]}
						{@const isActive = slideIdx === safeSlideIdx}

						<button
							type="button"
							role="tab"
							aria-selected={isActive}
							onclick={() => goToSlide(slideIdx)}
							class="group relative flex flex-1 flex-col justify-between rounded-[22px] p-2.5 text-left transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 {isActive
								? 'bg-[#effaf4] border-2 border-emerald-500 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.28)]'
								: 'bg-[#f6f5f2] hover:bg-white border border-slate-200/90 hover:border-slate-300 shadow-2xs'}"
						>
							<!-- Thumbnail Frame -->
							<div
								class="relative w-full flex-1 min-h-[82px] overflow-hidden rounded-[14px] bg-slate-800"
							>
								{#if isPhoto(item.image, item.id)}
									<img
										src={item.image}
										alt={item.name || `Slide ${slideIdx + 1}`}
										loading="lazy"
										decoding="async"
										onerror={() => {
											failedImages[item.id] = true;
										}}
										class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
									/>
								{:else}
									<div
										class="h-full w-full bg-gradient-to-br from-slate-800 via-slate-700 to-emerald-950"
									></div>
								{/if}

								{#if isActive}
									<Badge
										variant="secondary"
										class="absolute top-2 left-2 rounded-full border-0 bg-black/55 backdrop-blur-md px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white font-['Outfit',sans-serif] flex items-center gap-1.5"
									>
										<span class="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
										<span>NOW PLAYING</span>
									</Badge>
								{/if}
							</div>

							<!-- Slide Index + Title + Circular Arrow -->
							<div class="mt-2 flex items-center justify-between gap-2 px-1 pt-0.5">
								<p
									class="truncate text-xs font-bold {isActive
										? 'text-[#0b3b2b]'
										: 'text-slate-800 group-hover:text-slate-950'} font-['Outfit','Anek_Bangla',sans-serif]"
								>
									<span class="font-extrabold">{padNumber(slideIdx + 1)}</span>
									<span class="mx-1 opacity-50">•</span>
									<span>{item.name || `Banner ${slideIdx + 1}`}</span>
								</p>

								{#if !isActive}
									<span
										class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-700 group-hover:border-emerald-500 group-hover:bg-emerald-600 group-hover:text-white transition-colors"
									>
										<ArrowRight class="h-3 w-3" />
									</span>
								{/if}
							</div>
						</button>
					{/each}
				</div>

				<!-- Mobile & Tablet (< lg): Swipeable Compact Thumbnail Pill Strip -->
				<div
					role="tablist"
					aria-label="ব্যানার সিলেক্টর"
					class="flex lg:hidden items-center gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory py-0.5"
				>
					{#each slides as item, slideIdx (item.id)}
						{@const isActive = slideIdx === safeSlideIdx}
						<button
							type="button"
							role="tab"
							aria-selected={isActive}
							onclick={() => goToSlide(slideIdx)}
							class="snap-start shrink-0 flex items-center gap-2.5 rounded-2xl p-1.5 pr-3 text-left transition-all cursor-pointer max-w-[215px] {isActive
								? 'bg-[#effaf4] border-2 border-emerald-500 shadow-xs'
								: 'bg-white border border-slate-200/90 opacity-80 hover:opacity-100'}"
						>
							<div class="h-9 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-800">
								{#if isPhoto(item.image, item.id)}
									<img
										src={item.mobileImage || item.image}
										alt={item.name || `Slide ${slideIdx + 1}`}
										loading="lazy"
										class="h-full w-full object-cover"
									/>
								{:else}
									<div class="h-full w-full bg-gradient-to-br from-slate-800 to-emerald-900"></div>
								{/if}
							</div>

							<div class="min-w-0">
								<div class="flex items-center gap-1 text-[9.5px] font-bold text-emerald-700 font-['Outfit',sans-serif]">
									{#if isActive}
										<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
									{/if}
									<span>{padNumber(slideIdx + 1)}</span>
								</div>
								<p class="truncate text-[11px] font-bold text-slate-800 leading-tight">
									{item.name || `Banner ${slideIdx + 1}`}
								</p>
							</div>
						</button>
					{/each}
				</div>
			{/if}
		</div>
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
