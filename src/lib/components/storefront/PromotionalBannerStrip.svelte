<script lang="ts">
	import { onMount } from 'svelte';
	import { ChevronLeft, ChevronRight } from 'lucide-svelte';

	interface Banner {
		id: string;
		title: string;
		image: string;
		targetUrl: string;
		urlType?: string;
		placement?: string;
		sortOrder?: number;
		status?: string;
	}

	let { banners = [] }: { banners?: Banner[] } = $props();

	let activeBanners = $derived(banners.slice(0, 6));
	let activeIndex = $state(0);
	let isPaused = $state(false);
	let trackEl = $state<HTMLDivElement | null>(null);

	function scrollToSlide(index: number) {
		if (!activeBanners.length) return;
		const wrapped = ((index % activeBanners.length) + activeBanners.length) % activeBanners.length;
		activeIndex = wrapped;
		if (trackEl) {
			const slideWidth = trackEl.clientWidth;
			trackEl.scrollTo({ left: wrapped * slideWidth, behavior: 'smooth' });
		}
	}

	function handleScroll() {
		if (!trackEl || activeBanners.length <= 1) return;
		const slideWidth = trackEl.clientWidth;
		if (slideWidth > 0) {
			const idx = Math.round(trackEl.scrollLeft / slideWidth);
			if (idx !== activeIndex && idx >= 0 && idx < activeBanners.length) {
				activeIndex = idx;
			}
		}
	}

	onMount(() => {
		const timer = setInterval(() => {
			if (isPaused || activeBanners.length <= 1) return;
			// Only auto-advance when mobile slider track is visible (below md breakpoint)
			if (trackEl && trackEl.offsetParent !== null) {
				scrollToSlide(activeIndex + 1);
			}
		}, 4500);

		return () => clearInterval(timer);
	});
</script>

{#if activeBanners.length > 0}
	<section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-5 sm:my-10" aria-label="Promotional Offers">
		<!-- Mobile: Smooth Snap Slider when 2+ banners, single clean banner when 1 -->
		<div
			class="md:hidden relative"
			onpointerenter={() => (isPaused = true)}
			onpointerleave={() => (isPaused = false)}
			ontouchstart={() => (isPaused = true)}
			ontouchend={() => setTimeout(() => (isPaused = false), 3000)}
		>
			<div
				bind:this={trackEl}
				onscroll={handleScroll}
				class="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar rounded-2xl"
			>
				{#each activeBanners as banner (banner.id)}
					<a
						href={banner.targetUrl || '/catalog/all-product'}
						target={banner.urlType === 'External' ? '_blank' : '_self'}
						rel={banner.urlType === 'External' ? 'noopener noreferrer' : ''}
						class="w-full shrink-0 snap-center block overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-xs"
					>
						<div class="relative w-full aspect-[16/7] overflow-hidden">
							<img
								src={banner.image || '/images/banners/banner-home.svg'}
								alt={banner.title || 'Promotional Banner'}
								class="w-full h-full object-cover"
								loading="lazy"
							/>
						</div>
					</a>
				{/each}
			</div>

			{#if activeBanners.length > 1}
				<!-- Subtle Prev/Next Controls -->
				<button
					type="button"
					onclick={() => scrollToSlide(activeIndex - 1)}
					aria-label="পূর্ববর্তী ব্যানার"
					class="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 backdrop-blur-xs border border-slate-200/80 text-slate-700 shadow-sm flex items-center justify-center active:scale-95 transition"
				>
					<ChevronLeft class="w-4 h-4" />
				</button>
				<button
					type="button"
					onclick={() => scrollToSlide(activeIndex + 1)}
					aria-label="পরবর্তী ব্যানার"
					class="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 backdrop-blur-xs border border-slate-200/80 text-slate-700 shadow-sm flex items-center justify-center active:scale-95 transition"
				>
					<ChevronRight class="w-4 h-4" />
				</button>

				<!-- Pagination Dots -->
				<div class="flex items-center justify-center gap-1.5 mt-2.5">
					{#each activeBanners as banner, idx (banner.id)}
						<button
							type="button"
							onclick={() => scrollToSlide(idx)}
							aria-label="ব্যানার {idx + 1}"
							class="h-1.5 rounded-full transition-all duration-300 {activeIndex === idx
								? 'w-5 bg-[var(--brand-primary,#059669)]'
								: 'w-1.5 bg-slate-300'}"
						></button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Desktop / Tablet (md+): Clean Responsive Grid -->
		<div
			class="hidden md:grid gap-5 lg:gap-6 {activeBanners.length === 1
				? 'grid-cols-1'
				: activeBanners.length === 2
				? 'grid-cols-2'
				: 'grid-cols-2 lg:grid-cols-3'}"
		>
			{#each activeBanners as banner (banner.id)}
				<a
					href={banner.targetUrl || '/catalog/all-product'}
					target={banner.urlType === 'External' ? '_blank' : '_self'}
					rel={banner.urlType === 'External' ? 'noopener noreferrer' : ''}
					class="group relative block overflow-hidden rounded-2xl lg:rounded-3xl border border-slate-200/80 bg-slate-100 shadow-xs hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
				>
					<div class="relative w-full aspect-[16/7] overflow-hidden">
						<img
							src={banner.image || '/images/banners/banner-home.svg'}
							alt={banner.title || 'Promotional Banner'}
							class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
							loading="lazy"
						/>
						<div class="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
					</div>
				</a>
			{/each}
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
