<script lang="ts">
	import { onMount } from 'svelte';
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
		ctaLabel = 'Shop Collection'
	}: Props = $props();

	interface HeroSlide {
		id: string;
		name: string;
		description: string;
		image: string;
		mobileImage: string;
		targetUrl: string;
	}

	// Strict Live-Data: শুধুমাত্র ডাটাবেসের আসল ক্যারোসেল রেকর্ড ম্যাপ করা হচ্ছে (জিরো ডামি ব্যানার)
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
	const prevSlideIdx = $derived(
		slides.length > 1 ? (safeSlideIdx - 1 + slides.length) % slides.length : 0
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

	// 60fps স্মুথ সেগমেন্টেড অটো-প্লে প্রগ্রেস পিল অ্যানিমেশন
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
	{@const prevItem = slides[prevSlideIdx]}
	{@const nextItem = slides[nextSlideIdx]}
	{@const hasMultiple = slides.length > 1}

	<!-- Showcase 5: Panoramic Center-Stage Peek Carousel & Floating Glass Command Dock -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		aria-roledescription="carousel"
		aria-label="প্রধান প্রোমোশনাল শোকেস"
		onmouseenter={() => (isPaused = true)}
		onmouseleave={() => (isPaused = false)}
		onfocusin={() => (isPaused = true)}
		onfocusout={() => (isPaused = false)}
		onkeydown={handleSectionKeydown}
		class="relative w-full overflow-hidden py-3 sm:py-5 font-['Anek_Bangla',sans-serif]"
	>
		<!-- Center Container with Side Peek Wings on Tablet/Desktop -->
		<div class="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-14">
			<!-- Stage Wrapper (Holds Left Peek + Main Hero Card + Right Peek) -->
			<div
				ontouchstart={handleTouchStart}
				ontouchend={handleTouchEnd}
				class="relative mx-auto w-full select-none"
			>
				<!-- Left Peeking Previous Banner (md+ when 2+ slides exist) -->
				{#if hasMultiple}
					<button
						type="button"
						tabindex="-1"
						aria-label="আগের স্লাইড: {prevItem.name || 'Previous'}"
						onclick={prevSlide}
						class="hidden lg:block absolute top-1/2 -translate-y-1/2 right-[calc(100%-1.25rem)] xl:right-[calc(100%-0.75rem)] z-0 w-[42%] aspect-[2.15/1] max-h-[86%] rounded-[26px] border border-white/90 bg-white/75 p-1.5 ring-1 ring-slate-200/75 shadow-[0_12px_30px_-10px_rgba(15,23,42,0.10)] opacity-75 hover:opacity-95 transition-all duration-500 cursor-pointer overflow-hidden"
					>
						<div class="h-full w-full overflow-hidden rounded-[20px] bg-slate-200">
							{#if isPhoto(prevItem.image, prevItem.id)}
								<img
									src={prevItem.image}
									alt=""
									loading="lazy"
									decoding="async"
									class="h-full w-full object-cover blur-[0.6px] scale-[1.02] transition-all duration-500 hover:blur-0"
								/>
							{:else}
								<div
									class="h-full w-full bg-gradient-to-br from-stone-300 via-stone-200 to-slate-300"
								></div>
							{/if}
						</div>
					</button>
				{/if}

				<!-- Main Active Center-Stage Double-Glass Hero Frame -->
				<div
					class="relative z-10 rounded-[24px] sm:rounded-[32px] border border-white/95 bg-white/75 backdrop-blur-md p-1.5 sm:p-2.5 ring-1 ring-slate-200/80 shadow-[0_20px_48px_-14px_rgba(15,23,42,0.13)]"
				>
					<div
						class="relative w-full overflow-hidden rounded-[19px] sm:rounded-[25px] bg-[#22201d] aspect-[1.65/1] sm:aspect-[2.15/1] lg:aspect-[2.32/1] min-h-[220px] sm:min-h-[320px] lg:min-h-[410px]"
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
										class="h-full w-full bg-gradient-to-br from-[#2a2621] via-[#3d362d] to-[#1e2923]"
									></div>
								{/if}
							</a>
						{/each}
					</div>
				</div>

				<!-- Right Peeking Next Banner (lg+ when 2+ slides exist) -->
				{#if hasMultiple}
					<button
						type="button"
						tabindex="-1"
						aria-label="পরের স্লাইড: {nextItem.name || 'Next'}"
						onclick={nextSlide}
						class="hidden lg:block absolute top-1/2 -translate-y-1/2 left-[calc(100%-1.25rem)] xl:left-[calc(100%-0.75rem)] z-0 w-[42%] aspect-[2.15/1] max-h-[86%] rounded-[26px] border border-white/90 bg-white/75 p-1.5 ring-1 ring-slate-200/75 shadow-[0_12px_30px_-10px_rgba(15,23,42,0.10)] opacity-75 hover:opacity-95 transition-all duration-500 cursor-pointer overflow-hidden"
					>
						<div class="h-full w-full overflow-hidden rounded-[20px] bg-slate-200">
							{#if isPhoto(nextItem.image, nextItem.id)}
								<img
									src={nextItem.image}
									alt=""
									loading="lazy"
									decoding="async"
									class="h-full w-full object-cover blur-[0.6px] scale-[1.02] transition-all duration-500 hover:blur-0"
								/>
							{:else}
								<div
									class="h-full w-full bg-gradient-to-br from-slate-300 via-stone-200 to-stone-300"
								></div>
							{/if}
						</div>
					</button>
				{/if}

				<!-- =========================================================== -->
				<!-- OVERLAPPING FLOATING FROSTED-GLASS COMMAND DOCK             -->
				<!-- =========================================================== -->
				<div
					class="relative z-20 mx-2.5 sm:mx-6 lg:mx-8 -mt-12 sm:-mt-20 lg:-mt-24 rounded-[20px] sm:rounded-[26px] border border-white/90 bg-[#f4f2ee]/90 backdrop-blur-xl px-4 py-3.5 sm:px-7 sm:py-5 ring-1 ring-slate-200/80 shadow-[0_22px_48px_-12px_rgba(15,23,42,0.16)]"
				>
					<div
						class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-6"
					>
						<!-- Left: Slide Counter Pill + Title + Description -->
						<div class="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
							<div class="flex items-center justify-between sm:justify-start gap-3">
								<Badge
									variant="default"
									class="rounded-full bg-[#2b2e35] hover:bg-[#2b2e35] px-2.5 sm:px-3 py-0.5 text-[10px] sm:text-[11px] font-bold tracking-wider text-white font-['Outfit',sans-serif]"
								>
									<span>{padNumber(safeSlideIdx + 1)}</span>
									<span class="mx-1 text-white/45">/</span>
									<span class="text-white/75">{padNumber(slides.length)}</span>
								</Badge>

								<!-- Mobile Controls Row (Progress Pills + Prev/Next right beside badge on small screens) -->
								{#if hasMultiple}
									<div class="flex sm:hidden items-center gap-2">
										<div class="flex items-center gap-1">
											{#each slides as _, i}
												<button
													type="button"
													aria-label="স্লাইড {i + 1}"
													onclick={() => goToSlide(i)}
													class="h-1.5 w-4 overflow-hidden rounded-full bg-slate-300/85 cursor-pointer"
												>
													{#if i === safeSlideIdx}
														<span
															style="width: {progress}%;"
															class="block h-full rounded-full bg-[#131620]"
														></span>
													{/if}
												</button>
											{/each}
										</div>

										<div class="flex items-center gap-1">
											<Button
												type="button"
												variant="outline"
												size="icon"
												onclick={prevSlide}
												aria-label="আগের স্লাইড"
												class="h-7 w-7 rounded-full border-slate-200 bg-white/95 text-slate-800 shadow-2xs cursor-pointer"
											>
												<ArrowLeft class="h-3.5 w-3.5" />
											</Button>
											<Button
												type="button"
												variant="outline"
												size="icon"
												onclick={nextSlide}
												aria-label="পরের স্লাইড"
												class="h-7 w-7 rounded-full border-slate-200 bg-white/95 text-slate-800 shadow-2xs cursor-pointer"
											>
												<ArrowRight class="h-3.5 w-3.5" />
											</Button>
										</div>
									</div>
								{/if}
							</div>

							{#if activeSlide.name}
								<h2
									class="text-base sm:text-2xl lg:text-[28px] font-extrabold text-[#111318] font-['Outfit','Anek_Bangla',sans-serif] tracking-tight leading-tight line-clamp-1 sm:line-clamp-2"
								>
									{activeSlide.name}
								</h2>
							{/if}

							{#if activeSlide.description}
								<p
									class="text-xs sm:text-sm font-normal text-slate-600 leading-relaxed line-clamp-1 sm:line-clamp-2 max-w-xl"
								>
									{activeSlide.description}
								</p>
							{/if}
						</div>

						<!-- Right: Desktop Segmented Progress + Prev/Next Circles + Obsidian CTA Pill -->
						<div
							class="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3 sm:gap-3.5 shrink-0"
						>
							{#if hasMultiple}
								<div class="hidden sm:flex items-center gap-3">
									<!-- Segmented Progress Indicator Pills -->
									<div class="flex items-center gap-1.5" role="tablist" aria-label="স্লাইড ইনডিকেটর">
										{#each slides as _, i}
											<button
												type="button"
												role="tab"
												aria-selected={i === safeSlideIdx}
												aria-label="স্লাইড {i + 1}-এ যান"
												onclick={() => goToSlide(i)}
												class="h-1.5 w-6 lg:w-7 overflow-hidden rounded-full bg-slate-300/85 hover:bg-slate-400/70 transition-colors cursor-pointer"
											>
												{#if i === safeSlideIdx}
													<span
														style="width: {progress}%;"
														class="block h-full rounded-full bg-[#131620]"
													></span>
												{/if}
											</button>
										{/each}
									</div>

									<!-- Prev / Next Circular Buttons -->
									<div class="flex items-center gap-1.5">
										<Button
											type="button"
											variant="outline"
											size="icon"
											onclick={prevSlide}
											aria-label="আগের ব্যানার"
											class="h-8.5 w-8.5 rounded-full border-slate-200/90 bg-white/95 hover:bg-white text-slate-800 shadow-2xs transition-all cursor-pointer active:scale-90"
										>
											<ArrowLeft class="h-3.5 w-3.5" />
										</Button>

										<Button
											type="button"
											variant="outline"
											size="icon"
											onclick={nextSlide}
											aria-label="পরের ব্যানার"
											class="h-8.5 w-8.5 rounded-full border-slate-200/90 bg-white/95 hover:bg-white text-slate-800 shadow-2xs transition-all cursor-pointer active:scale-90"
										>
											<ArrowRight class="h-3.5 w-3.5" />
										</Button>
									</div>
								</div>
							{/if}

							<!-- Deep-Obsidian Pill CTA Button -->
							<Button
								href={activeSlide.targetUrl}
								class="w-full sm:w-auto h-9.5 sm:h-11 rounded-full bg-[#10131c] hover:bg-[#1d2233] text-white px-5 sm:px-6 text-xs sm:text-[13px] font-semibold font-['Outfit','Anek_Bangla',sans-serif] flex items-center justify-center gap-2 shadow-[0_10px_22px_-6px_rgba(16,19,28,0.38)] transition-all cursor-pointer active:scale-95"
							>
								<span>{ctaLabel}</span>
								<ArrowRight class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
							</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>
{/if}
