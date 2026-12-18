<script lang="ts">
	import { Check, Palette, Ruler, AlertCircle, ChevronDown, ChevronUp } from 'lucide-svelte';
	import { Badge } from '#lib/components/ui';

	export interface LandingColorOption {
		name: string;
		hex?: string;
		image?: string;
	}

	export interface LandingSizeOption {
		label: string;
		detail?: string;
	}

	interface Props {
		enableColor?: boolean;
		colorRequired?: boolean;
		colorLabel?: string;
		colorOptions?: LandingColorOption[];
		selectedColor?: string;
		colorError?: boolean;
		enableSize?: boolean;
		sizeRequired?: boolean;
		sizeLabel?: string;
		sizeOptions?: LandingSizeOption[];
		selectedSize?: string;
		sizeError?: boolean;
		onSelect?: () => void;
	}

	let {
		enableColor = false,
		colorRequired = true,
		colorLabel = 'পছন্দের কালার নির্বাচন করুন',
		colorOptions = [],
		selectedColor = $bindable(''),
		colorError = false,
		enableSize = false,
		sizeRequired = true,
		sizeLabel = 'আপনার সাইজ নির্বাচন করুন',
		sizeOptions = [],
		selectedSize = $bindable(''),
		sizeError = false,
		onSelect
	}: Props = $props();

	let showColor = $derived(enableColor && colorOptions.length > 0);
	let showSize = $derived(enableSize && sizeOptions.length > 0);
	let showSizeChart = $state(false);

	const DEFAULT_SIZE_MEASUREMENTS: Record<string, { chest: string; length: string }> = {
		S: { chest: '৩৮–৪০"', length: '৪০"' },
		M: { chest: '৪০–৪২"', length: '৪২"' },
		L: { chest: '৪২–৪৪"', length: '৪৩"' },
		XL: { chest: '৪৪–৪৬"', length: '৪৪"' },
		XXL: { chest: '৪৬–৪৮"', length: '৪৫"' },
		'3XL': { chest: '৪৮–৫০"', length: '৪৬"' }
	};

	function getMeasurement(opt: LandingSizeOption): { chest: string; length: string } {
		const key = (opt.label || '').trim().toUpperCase();
		if (DEFAULT_SIZE_MEASUREMENTS[key]) return DEFAULT_SIZE_MEASUREMENTS[key];
		const d = (opt.detail || '').trim();
		return { chest: d ? `${d}"` : 'স্ট্যান্ডার্ড', length: d ? `${d}"` : 'স্ট্যান্ডার্ড' };
	}

	function formatSizeValue(opt: LandingSizeOption): string {
		const l = (opt.label || '').trim();
		const d = (opt.detail || '').trim();
		return d ? `${l} (${d})` : l;
	}

	function selectColor(name: string) {
		selectedColor = name;
		onSelect?.();
	}

	function selectSize(opt: LandingSizeOption) {
		selectedSize = formatSizeValue(opt);
		onSelect?.();
	}
</script>

{#if showColor || showSize}
	<div class="space-y-4">
		<!-- Color Selector -->
		{#if showColor}
			<div
				id="lp-color-selector"
				class="rounded-2xl border p-4 transition-all {colorError
					? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-200'
					: 'border-slate-200/90 bg-slate-50/50'}"
			>
				<div class="flex items-center justify-between gap-2 mb-3">
					<span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800">
						<Palette class="w-4 h-4 text-emerald-700" />
						{colorLabel}
						{#if colorRequired}
							<span class="text-rose-500">*</span>
						{/if}
					</span>
					{#if selectedColor}
						<Badge variant="outline" class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 rounded-full">
							নির্বাচিত: {selectedColor}
						</Badge>
					{:else if colorRequired}
						<Badge variant={colorError ? 'destructive' : 'secondary'} class="text-[10px] font-bold rounded-full">
							বাধ্যতামূলক
						</Badge>
					{/if}
				</div>

				<div class="{colorOptions.length === 2 ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap gap-2'}">
					{#each colorOptions as color (color.name)}
						{@const isSelected = selectedColor === color.name}
						<button
							type="button"
							onclick={() => selectColor(color.name)}
							aria-pressed={isSelected}
							class="group relative inline-flex items-center justify-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3.5 py-2.5 rounded-xl border-2 text-[11px] sm:text-sm font-bold transition-all cursor-pointer active:scale-[0.98] min-w-0 {isSelected
								? 'border-emerald-600 bg-emerald-50/90 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20'
								: 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/30'}"
						>
							<span
								class="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-slate-300 shadow-inner shrink-0 flex items-center justify-center"
								style="background-color: {color.hex || '#e2e8f0'};"
							>
								{#if isSelected}
									<Check
										class="w-2.5 h-2.5 sm:w-3 sm:h-3 {(color.hex || '').toLowerCase() === '#ffffff' ||
										(color.hex || '').toLowerCase() === '#fff' ||
										(color.hex || '').toLowerCase() === '#faf8f5'
											? 'text-emerald-700'
											: 'text-white drop-shadow-xs'}"
									/>
								{/if}
							</span>
							<span class="truncate">{color.name}</span>
						</button>
					{/each}
				</div>

				{#if colorError}
					<p class="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
						<AlertCircle class="w-3.5 h-3.5 shrink-0" />
						অর্ডার করতে অনুগ্রহ করে পছন্দের কালার নির্বাচন করুন।
					</p>
				{/if}
			</div>
		{/if}

		<!-- Size Selector -->
		{#if showSize}
			<div
				id="lp-size-selector"
				class="rounded-2xl border p-4 transition-all {sizeError
					? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-200'
					: 'border-slate-200/90 bg-slate-50/50'}"
			>
				<div class="flex items-center justify-between gap-2 mb-3 flex-wrap">
					<span class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800">
						<Ruler class="w-4 h-4 text-emerald-700" />
						{sizeLabel}
						{#if sizeRequired}
							<span class="text-rose-500">*</span>
						{/if}
					</span>
					<div class="flex items-center gap-1.5">
						<button
							type="button"
							onclick={() => (showSizeChart = !showSizeChart)}
							class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50 cursor-pointer transition-colors"
						>
							<Ruler class="w-3 h-3" />
							<span>সাইজ চার্ট</span>
							{#if showSizeChart}
								<ChevronUp class="w-3 h-3" />
							{:else}
								<ChevronDown class="w-3 h-3" />
							{/if}
						</button>
						{#if selectedSize}
							<Badge variant="outline" class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 rounded-full">
								{selectedSize}
							</Badge>
						{:else if sizeRequired}
							<Badge variant={sizeError ? 'destructive' : 'secondary'} class="text-[10px] font-bold rounded-full">
								বাধ্যতামূলক
							</Badge>
						{/if}
					</div>
				</div>

				{#if showSizeChart}
					<div class="mb-3 rounded-xl border border-emerald-200/80 bg-white overflow-hidden shadow-2xs">
						<div class="px-3 py-1.5 bg-emerald-50/80 border-b border-emerald-100 text-[11px] font-bold text-emerald-900">
							📏 আনুমানিক মাপ (ইঞ্চিতে) — আপনার নিয়মিত মাপ অনুযায়ী বেছে নিন
						</div>
						<table class="w-full text-center text-[11px]">
							<thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
								<tr>
									<th class="py-1.5 px-2">সাইজ</th>
									<th class="py-1.5 px-2">বুক (Chest)</th>
									<th class="py-1.5 px-2">লম্বা (Length)</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-slate-100 text-slate-700">
								{#each sizeOptions as opt (`chart-${opt.label}-${opt.detail || ''}`)}
									{@const m = getMeasurement(opt)}
									{@const fullVal = formatSizeValue(opt)}
									<tr
										onclick={() => selectSize(opt)}
										class="cursor-pointer hover:bg-emerald-50/60 transition-colors {selectedSize === fullVal
											? 'bg-emerald-50 font-bold text-emerald-900'
											: ''}"
									>
										<td class="py-1.5 px-2 font-extrabold">{fullVal}</td>
										<td class="py-1.5 px-2">{m.chest}</td>
										<td class="py-1.5 px-2">{m.length}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}

				<div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
					{#each sizeOptions as opt (`${opt.label}-${opt.detail || ''}`)}
						{@const fullVal = formatSizeValue(opt)}
						{@const isSelected = selectedSize === fullVal}
						<button
							type="button"
							onclick={() => selectSize(opt)}
							aria-pressed={isSelected}
							class="relative flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border-2 transition-all cursor-pointer active:scale-[0.97] {isSelected
								? 'border-emerald-600 bg-emerald-600 text-white shadow-md ring-2 ring-emerald-500/25'
								: 'border-slate-200 bg-white text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/40'}"
						>
							<span class="text-sm font-extrabold tracking-wide leading-tight">{opt.label}</span>
							{#if opt.detail}
								<span
									class="text-[11px] font-semibold mt-0.5 leading-tight {isSelected
										? 'text-emerald-100'
										: 'text-slate-500'}"
								>
									{opt.detail}
								</span>
							{/if}
						</button>
					{/each}
				</div>

				{#if sizeError}
					<p class="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
						<AlertCircle class="w-3.5 h-3.5 shrink-0" />
						অর্ডার করতে অনুগ্রহ করে আপনার সঠিক সাইজ নির্বাচন করুন।
					</p>
				{/if}
			</div>
		{/if}
	</div>
{/if}
