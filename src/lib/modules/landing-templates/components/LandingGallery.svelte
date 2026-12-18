<script lang="ts">
	import { ChevronLeft, ChevronRight, ZoomIn, X } from 'lucide-svelte';

	interface Props {
		images: string[];
		alt?: string;
		savingsText?: string | null;
		accentColor?: 'emerald' | 'rose' | 'indigo';
		showStockBadge?: boolean;
		activeIndex?: number;
	}

	let {
		images = ['/images/placeholder.svg'],
		alt = 'Product Image',
		savingsText = null,
		accentColor = 'emerald',
		showStockBadge = true,
		activeIndex = $bindable(0)
	}: Props = $props();
	let isLightboxOpen = $state(false);
	let naturalRatios = $state<Record<string, number>>({});

	let safeImages = $derived(images.length > 0 ? images : ['/images/placeholder.svg']);
	let activeImage = $derived(safeImages[activeIndex] || safeImages[0]);

	// Switch frame to 3:4 portrait whenever the active image (or majority of loaded images) is vertical
	let isPortrait = $derived.by(() => {
		const activeRatio = naturalRatios[activeImage];
		if (activeRatio !== undefined) {
			return activeRatio < 0.92;
		}
		const vals = Object.values(naturalRatios);
		if (vals.length > 0) {
			return vals.filter((r) => r < 0.92).length >= Math.ceil(vals.length / 2);
		}
		return false;
	});

	let thumbRingClass = $derived(
		accentColor === 'rose'
			? 'border-[#e8007c] ring-2 ring-[#e8007c]/30'
			: accentColor === 'indigo'
				? 'border-indigo-600 ring-2 ring-indigo-500/30'
				: 'border-emerald-600 ring-2 ring-emerald-500/30'
	);

	function recordDims(src: string, img: HTMLImageElement) {
		if (img?.naturalWidth && img?.naturalHeight) {
			const ratio = img.naturalWidth / img.naturalHeight;
			if (naturalRatios[src] !== ratio) {
				naturalRatios = { ...naturalRatios, [src]: ratio };
			}
		}
	}

	function recordRatio(src: string, e: Event) {
		recordDims(src, e.currentTarget as HTMLImageElement);
	}

	function probeImage(node: HTMLImageElement, src: string) {
		if (node.complete && node.naturalWidth > 0) {
			recordDims(src, node);
		}
		return {
			update(nextSrc: string) {
				if (node.complete && node.naturalWidth > 0) {
					recordDims(nextSrc, node);
				}
			}
		};
	}

	function nextImage() {
		if (safeImages.length <= 1) return;
		activeIndex = (activeIndex + 1) % safeImages.length;
	}

	function prevImage() {
		if (safeImages.length <= 1) return;
		activeIndex = (activeIndex - 1 + safeImages.length) % safeImages.length;
	}

	let touchStartX = 0;
	function handleTouchStart(e: TouchEvent) {
		touchStartX = e.changedTouches[0].screenX;
	}

	function handleTouchEnd(e: TouchEvent) {
		const diff = e.changedTouches[0].screenX - touchStartX;
		if (Math.abs(diff) > 40) {
			if (diff < 0) nextImage();
			else prevImage();
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!isLightboxOpen) return;
		if (e.key === 'Escape') isLightboxOpen = false;
		if (e.key === 'ArrowRight') nextImage();
		if (e.key === 'ArrowLeft') prevImage();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="space-y-3.5">
	<!-- Main Adaptive Showcase Frame -->
	<div
		class="relative w-full {isPortrait
			? 'aspect-[3/4] max-h-[560px]'
			: 'aspect-square'} mx-auto rounded-2xl bg-slate-100 border border-slate-200/80 overflow-hidden group select-none transition-[aspect-ratio] duration-300"
		ontouchstart={handleTouchStart}
		ontouchend={handleTouchEnd}
	>
		<!-- Soft Ambient Blurred Backdrop (fills narrow side/top margins seamlessly so full photo is never cropped) -->
		<img
			src={activeImage}
			alt=""
			aria-hidden="true"
			class="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45 pointer-events-none"
		/>

		<!-- Complete Uncropped Foreground Product Image -->
		<button
			type="button"
			onclick={() => (isLightboxOpen = true)}
			class="relative z-1 w-full h-full flex items-center justify-center cursor-zoom-in focus:outline-none"
			aria-label="ছবি বড় করে দেখুন"
		>
			<img
				src={activeImage}
				{alt}
				use:probeImage={activeImage}
				onload={(e) => recordRatio(activeImage, e)}
				class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.015]"
			/>
		</button>

		<!-- Top-Left: Discount Savings Badge -->
		{#if savingsText}
			<div class="absolute top-3 left-3 bg-rose-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-md uppercase tracking-wider z-10 pointer-events-none">
				{savingsText}
			</div>
		{/if}

		<!-- Top-Right: Counter + Zoom Hint -->
		<div class="absolute top-3 right-3 flex items-center gap-1.5 z-10">
			{#if safeImages.length > 1}
				<div class="bg-slate-900/80 backdrop-blur-md text-white text-xs font-mono font-bold px-2.5 py-1 rounded-xl shadow-md flex items-center gap-1 pointer-events-none">
					<span>{activeIndex + 1}</span>
					<span class="text-slate-400">/</span>
					<span>{safeImages.length}</span>
				</div>
			{/if}
			<button
				type="button"
				onclick={() => (isLightboxOpen = true)}
				class="w-7 h-7 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-md flex items-center justify-center shadow-md cursor-pointer transition"
				aria-label="ফুলস্ক্রিন জুম"
				title="ছবি বড় করে দেখুন"
			>
				<ZoomIn class="w-3.5 h-3.5" />
			</button>
		</div>

		<!-- Prev / Next Navigation Arrows -->
		{#if safeImages.length > 1}
			<button
				type="button"
				onclick={prevImage}
				class="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-lg border border-slate-200/60 flex items-center justify-center transition-all opacity-90 sm:opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95 z-20 cursor-pointer"
				aria-label="আগের ছবি"
			>
				<ChevronLeft class="w-5 h-5 -ml-0.5" />
			</button>

			<button
				type="button"
				onclick={nextImage}
				class="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-lg border border-slate-200/60 flex items-center justify-center transition-all opacity-90 sm:opacity-0 group-hover:opacity-100 hover:scale-105 active:scale-95 z-20 cursor-pointer"
				aria-label="পরের ছবি"
			>
				<ChevronRight class="w-5 h-5 -mr-0.5" />
			</button>
		{/if}

		<!-- Bottom Bar: Non-overlapping Dots (Left) & In-Stock Pill (Right) -->
		<div class="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
			{#if safeImages.length > 1}
				<div class="flex items-center gap-1.5 bg-black/45 backdrop-blur-md px-2.5 py-1.5 rounded-full pointer-events-auto">
					{#each safeImages as _, dotIdx}
						<button
							type="button"
							onclick={() => (activeIndex = dotIdx)}
							class="transition-all rounded-full cursor-pointer {activeIndex === dotIdx
								? 'w-4 h-1.5 bg-white'
								: 'w-1.5 h-1.5 bg-white/55 hover:bg-white/85'}"
							aria-label={`স্লাইড ${dotIdx + 1}`}
						></button>
					{/each}
				</div>
			{:else}
				<span></span>
			{/if}

			{#if showStockBadge}
				<div class="bg-white/95 backdrop-blur-xs text-emerald-700 text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-sm border border-emerald-100 flex items-center gap-1.5 shrink-0">
					<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
					<span>ইন-স্টক</span>
				</div>
			{/if}
		</div>
	</div>

	<!-- Thumbnail Selector Strip (object-top preserves faces/collars on portrait shots) -->
	{#if safeImages.length > 1}
		<div class="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar pt-0.5">
			{#each safeImages as img, idx}
				<button
					type="button"
					onclick={() => (activeIndex = idx)}
					class="relative {isPortrait
						? 'w-15 h-20 sm:w-16 sm:h-21'
						: 'w-16 h-16 sm:w-18 sm:h-18'} rounded-2xl border-2 overflow-hidden transition-all shrink-0 cursor-pointer bg-slate-100 {activeIndex === idx
						? `${thumbRingClass} shadow-md scale-[1.02]`
						: 'border-slate-200/90 opacity-65 hover:opacity-100 hover:border-slate-400'}"
				>
					<img
						src={img}
						alt={`ছবি ${idx + 1}`}
						use:probeImage={img}
						onload={(e) => recordRatio(img, e)}
						class="w-full h-full object-cover object-top"
						loading="lazy"
					/>
				</button>
			{/each}
		</div>
	{/if}
</div>

<!-- Fullscreen Zoom Lightbox -->
{#if isLightboxOpen}
	<div
		role="dialog"
		aria-modal="true"
		aria-label="প্রোডাক্ট ছবি ফুলস্ক্রিন ভিউ"
		class="fixed inset-0 z-[9999] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none"
		ontouchstart={handleTouchStart}
		ontouchend={handleTouchEnd}
	>
		<button
			type="button"
			onclick={() => (isLightboxOpen = false)}
			class="absolute inset-0 w-full h-full cursor-zoom-out"
			aria-label="বন্ধ করুন"
		></button>

		<button
			type="button"
			onclick={() => (isLightboxOpen = false)}
			class="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
			aria-label="বন্ধ করুন"
		>
			<X class="w-5 h-5" />
		</button>

		<img
			src={activeImage}
			{alt}
			class="relative z-10 max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl pointer-events-none"
		/>

		{#if safeImages.length > 1}
			<button
				type="button"
				onclick={prevImage}
				class="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition"
				aria-label="আগের ছবি"
			>
				<ChevronLeft class="w-6 h-6" />
			</button>
			<button
				type="button"
				onclick={nextImage}
				class="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition"
				aria-label="পরের ছবি"
			>
				<ChevronRight class="w-6 h-6" />
			</button>
		{/if}
	</div>
{/if}
