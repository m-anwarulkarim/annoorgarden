<script lang="ts">
	import type { ProductVariantOption } from '#lib/modules/products/types';
	import { Check, Palette, Ruler } from 'lucide-svelte';

	interface Props {
		variants?: ProductVariantOption[];
		enableColorSelector?: boolean;
		enableSizeSelector?: boolean;
		selectedColor?: string;
		selectedSize?: string;
		selectedVariant?: ProductVariantOption | null;
		onSelectImage?: (imgUrl: string) => void;
	}

	let {
		variants = [],
		enableColorSelector = true,
		enableSizeSelector = true,
		selectedColor = $bindable(''),
		selectedSize = $bindable(''),
		selectedVariant = $bindable<ProductVariantOption | null>(null),
		onSelectImage
	}: Props = $props();

	// Normalize variants (also parses legacy "Color / Size" names cleanly)
	const normalized = $derived.by(() => {
		return (variants || []).map((v) => {
			let color = (v.color || '').trim();
			let size = (v.size || '').trim();
			if (!color && !size && v.name) {
				if (v.name.includes(' / ')) {
					const [c, s] = v.name.split(' / ').map((x) => x.trim());
					color = c || '';
					size = s || '';
				} else {
					color = v.name.trim();
				}
			}
			return { ...v, _color: color, _size: size };
		});
	});

	const availableColors = $derived.by(() => {
		if (!enableColorSelector) return [];
		return [...new Set(normalized.map((v) => v._color).filter(Boolean))];
	});

	const availableSizes = $derived.by(() => {
		if (!enableSizeSelector) return [];
		return [...new Set(normalized.map((v) => v._size).filter(Boolean))];
	});

	const hasAnySelector = $derived(availableColors.length > 0 || availableSizes.length > 0);

	// Auto-select first available color/size when product loads
	$effect(() => {
		if (availableColors.length > 0 && (!selectedColor || !availableColors.includes(selectedColor))) {
			const firstInStock = normalized.find((v) => v._color && v.stock > 0);
			selectedColor = firstInStock?._color || availableColors[0];
		} else if (availableColors.length === 0) {
			selectedColor = '';
		}
	});

	$effect(() => {
		if (availableSizes.length > 0 && (!selectedSize || !availableSizes.includes(selectedSize))) {
			const firstInStock = normalized.find(
				(v) => v._size && v.stock > 0 && (!selectedColor || v._color === selectedColor)
			);
			selectedSize = firstInStock?._size || availableSizes[0];
		} else if (availableSizes.length === 0) {
			selectedSize = '';
		}
	});

	// Resolve exact matching variant row
	$effect(() => {
		if (!hasAnySelector) {
			selectedVariant = null;
			return;
		}
		const match =
			normalized.find(
				(v) =>
					(!availableColors.length || v._color === selectedColor) &&
					(!availableSizes.length || v._size === selectedSize)
			) ||
			normalized.find((v) => selectedColor && v._color === selectedColor) ||
			normalized.find((v) => selectedSize && v._size === selectedSize) ||
			null;
		selectedVariant = match;
		if (match?.image && onSelectImage) {
			onSelectImage(match.image);
		}
	});

	function isSizeInStock(size: string): boolean {
		const matching = normalized.filter(
			(v) => v._size === size && (!availableColors.length || !selectedColor || v._color === selectedColor)
		);
		if (matching.length === 0) return true;
		return matching.some((v) => v.stock > 0);
	}

	function formatCleanLabel(label: string): string {
		// Strip redundant parenthetical translation e.g. "ব্ল্যাক (Black)" -> "ব্ল্যাক"
		return label.replace(/\s*\([A-Za-z][A-Za-z\s-]*\)\s*$/g, '').trim() || label;
	}

	function resolveColorDot(name: string): string {
		const n = name.toLowerCase();
		if (n.includes('white') || n.includes('হোয়াইট') || n.includes('সাদা')) return '#f8fafc';
		if (n.includes('black') || n.includes('ব্ল্যাক') || n.includes('কালো') || n.includes('চারকোল')) return '#18181b';
		if (n.includes('navy') || n.includes('নেভি')) return '#1e3a5f';
		if (n.includes('sky') || n.includes('স্কাই') || n.includes('আকাশি')) return '#38bdf8';
		if (n.includes('blue') || n.includes('ব্লু') || n.includes('নীল')) return '#2563eb';
		if (n.includes('maroon') || n.includes('মেরুন')) return '#7f1d1d';
		if (n.includes('red') || n.includes('রেড') || n.includes('লাল')) return '#dc2626';
		if (n.includes('olive') || n.includes('অলিভ')) return '#4d5d3b';
		if (n.includes('green') || n.includes('গ্রিন') || n.includes('সবুজ') || n.includes('পান্না')) return '#15803d';
		if (n.includes('pink') || n.includes('পিঙ্ক') || n.includes('গোলাপি')) return '#f472b6';
		if (n.includes('gold') || n.includes('গোল্ড') || n.includes('বেইজ') || n.includes('beige')) return '#d4a359';
		if (n.includes('yellow') || n.includes('হলুদ')) return '#eab308';
		if (n.includes('purple') || n.includes('বেগুনি')) return '#7c3aed';
		if (n.includes('grey') || n.includes('gray') || n.includes('অ্যাশ')) return '#94a3b8';
		return '#5845eb';
	}
</script>

{#if hasAnySelector}
	<div class="space-y-3.5 py-1">
		{#if availableColors.length > 0}
			<div class="space-y-2">
				<div class="flex items-center justify-between text-xs">
					<span class="font-bold text-slate-700 inline-flex items-center gap-1.5">
						<Palette class="w-3.5 h-3.5 text-[#5845eb]" />
						কালার নির্বাচন করুন:
					</span>
					<span class="font-black text-[#5845eb]">{formatCleanLabel(selectedColor)}</span>
				</div>
				<div class="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto overflow-y-hidden no-scrollbar pb-0.5">
					{#each availableColors as color}
						{@const active = selectedColor === color}
						<button
							type="button"
							onclick={() => (selectedColor = color)}
							class="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer {active
								? 'border-[#5845eb] bg-indigo-50 text-[#5845eb] ring-2 ring-indigo-200 shadow-2xs'
								: 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}"
						>
							<span
								class="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
								style="background-color: {resolveColorDot(color)}"
							>
								{#if active}
									<Check class="w-2 h-2 sm:w-2.5 sm:h-2.5 {resolveColorDot(color) === '#f8fafc' ? 'text-slate-900' : 'text-white'}" />
								{/if}
							</span>
							<span>{formatCleanLabel(color)}</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		{#if availableSizes.length > 0}
			<div class="space-y-2">
				<div class="flex items-center justify-between text-xs">
					<span class="font-bold text-slate-700 inline-flex items-center gap-1.5">
						<Ruler class="w-3.5 h-3.5 text-[#5845eb]" />
						সাইজ নির্বাচন করুন:
					</span>
					<span class="font-black text-[#5845eb]">{selectedSize}</span>
				</div>
				<div class="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto overflow-y-hidden no-scrollbar pb-0.5">
					{#each availableSizes as size}
						{@const active = selectedSize === size}
						{@const inStock = isSizeInStock(size)}
						<button
							type="button"
							disabled={!inStock}
							onclick={() => (selectedSize = size)}
							class="min-w-[2.75rem] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 transition-all {active
								? 'border-[#5845eb] bg-[#5845eb] text-white shadow-sm ring-2 ring-indigo-200 cursor-pointer'
								: inStock
									? 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer'
									: 'border-slate-200 bg-slate-100 text-slate-400 line-through cursor-not-allowed opacity-60'}"
						>
							{size}
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{/if}
