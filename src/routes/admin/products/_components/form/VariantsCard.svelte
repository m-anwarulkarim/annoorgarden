<script lang="ts">
	import { Plus, Trash2, Palette, Ruler, X, RefreshCw, AlertTriangle } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { Switch } from '#lib/components/ui';
	import type { ProductVariant } from '../../../_data';

	interface Props {
		variants: ProductVariant[];
		defaultPrice: number;
	}

	let {
		variants = $bindable([]),
		defaultPrice = 0
	}: Props = $props();

	const COLOR_PRESETS = ['হোয়াইট', 'ব্ল্যাক', 'নেভি ব্লু', 'মেরুন', 'অলিভ গ্রিন', 'স্কাই ব্লু', 'রয়েল রেড', 'প্যাস্টেল পিঙ্ক'];
	const SIZE_PRESETS = ['S', 'M', 'L', 'XL', 'XXL', 'M (40)', 'L (42)', 'XL (44)', 'XXL (46)', 'Free Size'];

	function extractInitialColors(list: ProductVariant[]): string[] {
		const colors = list
			.map((v: any) => (v.color || (v.name?.includes(' / ') ? v.name.split(' / ')[0] : v.size ? '' : v.name) || '').trim())
			.filter(Boolean);
		return [...new Set(colors)];
	}

	function extractInitialSizes(list: ProductVariant[]): string[] {
		const sizes = list
			.map((v: any) => (v.size || (v.name?.includes(' / ') ? v.name.split(' / ')[1] : '') || '').trim())
			.filter(Boolean);
		return [...new Set(sizes)];
	}

	let enableColor = $state(extractInitialColors(variants).length > 0);
	let enableSize = $state(extractInitialSizes(variants).length > 0);
	let colorValues = $state<string[]>(extractInitialColors(variants));
	let sizeValues = $state<string[]>(extractInitialSizes(variants));
	let newColor = $state('');
	let newSize = $state('');

	function toggleColor(checked: boolean) {
		enableColor = checked;
		if (checked && colorValues.length === 0) {
			colorValues = ['হোয়াইট', 'ব্ল্যাক'];
		}
		if (!checked) {
			colorValues = [];
		}
		regenerateVariants();
	}

	function toggleSize(checked: boolean) {
		enableSize = checked;
		if (checked && sizeValues.length === 0) {
			sizeValues = ['M', 'L', 'XL'];
		}
		if (!checked) {
			sizeValues = [];
		}
		regenerateVariants();
	}

	function addColor(val = newColor) {
		const clean = val.trim();
		if (!clean) return;
		if (!enableColor) enableColor = true;
		if (!colorValues.includes(clean)) {
			colorValues = [...colorValues, clean];
			if (val === newColor) newColor = '';
			regenerateVariants();
		}
	}

	function removeColor(val: string) {
		colorValues = colorValues.filter((c) => c !== val);
		if (colorValues.length === 0) enableColor = false;
		regenerateVariants();
	}

	function addSize(val = newSize) {
		const clean = val.trim();
		if (!clean) return;
		if (!enableSize) enableSize = true;
		if (!sizeValues.includes(clean)) {
			sizeValues = [...sizeValues, clean];
			if (val === newSize) newSize = '';
			regenerateVariants();
		}
	}

	function removeSize(val: string) {
		sizeValues = sizeValues.filter((s) => s !== val);
		if (sizeValues.length === 0) enableSize = false;
		regenerateVariants();
	}

	function regenerateVariants() {
		const activeColors = enableColor ? colorValues : [];
		const activeSizes = enableSize ? sizeValues : [];

		if (activeColors.length === 0 && activeSizes.length === 0) {
			variants = [];
			return;
		}

		const next: ProductVariant[] = [];

		if (activeColors.length > 0 && activeSizes.length > 0) {
			for (const color of activeColors) {
				for (const size of activeSizes) {
					const name = `${color} / ${size}`;
					const existing = variants.find((v: any) => (v.color === color && v.size === size) || v.name === name);
					next.push(
						existing
							? { ...existing, name, color, size }
							: ({
									name,
									color,
									size,
									stock: 50,
									openingStock: 50,
									price: defaultPrice,
									sku: `VAR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
								} as any)
					);
				}
			}
		} else if (activeColors.length > 0) {
			for (const color of activeColors) {
				const existing = variants.find((v: any) => v.color === color || v.name === color);
				next.push(
					existing
						? { ...existing, name: color, color, size: '' }
						: ({
								name: color,
								color,
								size: '',
								stock: 50,
								openingStock: 50,
								price: defaultPrice,
								sku: `CLR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
							} as any)
				);
			}
		} else {
			for (const size of activeSizes) {
				const existing = variants.find((v: any) => v.size === size || v.name === size);
				next.push(
					existing
						? { ...existing, name: size, color: '', size }
						: ({
								name: size,
								color: '',
								size,
								stock: 50,
								openingStock: 50,
								price: defaultPrice,
								sku: `SIZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
							} as any)
				);
			}
		}

		variants = next;
	}

	function removeVariantRow(index: number) {
		variants = variants.filter((_, i) => i !== index);
	}

	const mismatchedPriceCount = $derived(
		defaultPrice > 0
			? variants.filter((v) => Number(v.price ?? 0) !== Number(defaultPrice)).length
			: 0
	);

	function applyBasePriceToAll() {
		const target = Number(defaultPrice) || 0;
		if (target <= 0) {
			toast.error('আগে উপরের Sales Price (মূল দাম) বসান।');
			return;
		}
		variants = variants.map((v) => ({ ...v, price: target }));
		toast.success(`সব ভ্যারিয়েন্টে মূল দাম ৳${target.toLocaleString('en-BD')} বসানো হয়েছে।`);
	}
</script>

<div class="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 md:p-6 space-y-5">
	<div class="border-b border-slate-100 pb-3">
		<h2 class="text-base font-bold text-slate-800">কালার ও সাইজ ভ্যারিয়েন্ট (অপশনাল)</h2>
		<p class="text-xs text-slate-500 mt-0.5">
			এই প্রোডাক্টে কালার বা সাইজ সিলেক্ট করার অপশন রাখতে চাইলে নিচের সুইচ অন করুন — বন্ধ রাখলে স্টোরফ্রন্টে দেখাবে না।
		</p>
	</div>

	<!-- Per-Product 2 Optional Switches -->
	<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
		<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
			<div class="flex items-center gap-2.5">
				<div class="w-8 h-8 rounded-lg bg-indigo-100 text-[#5845eb] flex items-center justify-center shrink-0">
					<Palette class="w-4 h-4" />
				</div>
				<div>
					<div class="text-xs font-black text-slate-900">কালার সিলেক্ট থাকবে</div>
					<div class="text-[11px] text-slate-500">কাস্টমার কালার বেছে অর্ডার করবে</div>
				</div>
			</div>
			<Switch checked={enableColor} onchange={toggleColor} />
		</div>

		<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
			<div class="flex items-center gap-2.5">
				<div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
					<Ruler class="w-4 h-4" />
				</div>
				<div>
					<div class="text-xs font-black text-slate-900">সাইজ সিলেক্ট থাকবে</div>
					<div class="text-[11px] text-slate-500">কাস্টমার M / L / XL সাইজ বেছে নেবে</div>
				</div>
			</div>
			<Switch checked={enableSize} onchange={toggleSize} />
		</div>
	</div>

	<!-- Color Option Builder -->
	{#if enableColor}
		<div class="p-4 rounded-xl border border-indigo-100 bg-indigo-50/30 space-y-3">
			<div class="text-xs font-black text-slate-800 flex items-center gap-1.5">
				<Palette class="w-3.5 h-3.5 text-[#5845eb]" /> কালার অপশন যোগ করুন
			</div>

			<div class="flex flex-wrap gap-1.5">
				{#each colorValues as val}
					<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-slate-800">
						{val}
						<button type="button" onclick={() => removeColor(val)} class="text-slate-400 hover:text-rose-600 cursor-pointer">
							<X class="w-3 h-3" />
						</button>
					</span>
				{/each}
			</div>

			<div class="flex gap-2">
				<input
					type="text"
					bind:value={newColor}
					onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), addColor())}
					placeholder="নতুন কালার লিখুন (যেমন: হোয়াইট, ব্ল্যাক)"
					class="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
				/>
				<button
					type="button"
					onclick={() => addColor()}
					class="h-9 px-3.5 rounded-xl bg-[#5845eb] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" /> যোগ করুন
				</button>
			</div>

			<div class="flex flex-wrap gap-1.5 pt-1">
				{#each COLOR_PRESETS as preset}
					{#if !colorValues.includes(preset)}
						<button
							type="button"
							onclick={() => addColor(preset)}
							class="px-2 py-0.5 rounded-md bg-white/80 hover:bg-indigo-100 border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
						>
							+ {preset}
						</button>
					{/if}
				{/each}
			</div>
		</div>
	{/if}

	<!-- Size Option Builder -->
	{#if enableSize}
		<div class="p-4 rounded-xl border border-emerald-100 bg-emerald-50/30 space-y-3">
			<div class="text-xs font-black text-slate-800 flex items-center gap-1.5">
				<Ruler class="w-3.5 h-3.5 text-emerald-700" /> সাইজ অপশন যোগ করুন
			</div>

			<div class="flex flex-wrap gap-1.5">
				{#each sizeValues as val}
					<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-bold text-slate-800">
						{val}
						<button type="button" onclick={() => removeSize(val)} class="text-slate-400 hover:text-rose-600 cursor-pointer">
							<X class="w-3 h-3" />
						</button>
					</span>
				{/each}
			</div>

			<div class="flex gap-2">
				<input
					type="text"
					bind:value={newSize}
					onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), addSize())}
					placeholder="নতুন সাইজ লিখুন (যেমন: M, L, XL, 42)"
					class="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
				/>
				<button
					type="button"
					onclick={() => addSize()}
					class="h-9 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
				>
					<Plus class="w-3.5 h-3.5" /> যোগ করুন
				</button>
			</div>

			<div class="flex flex-wrap gap-1.5 pt-1">
				{#each SIZE_PRESETS as preset}
					{#if !sizeValues.includes(preset)}
						<button
							type="button"
							onclick={() => addSize(preset)}
							class="px-2 py-0.5 rounded-md bg-white/80 hover:bg-emerald-100 border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
						>
							+ {preset}
						</button>
					{/if}
				{/each}
			</div>
		</div>
	{/if}

	<!-- Generated Variant Matrix Table -->
	{#if variants.length > 0}
		{#if mismatchedPriceCount > 0}
			<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<div class="flex items-start gap-2.5 text-xs text-amber-900">
					<AlertTriangle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
					<div>
						<div class="font-bold">সতর্কতা: {mismatchedPriceCount}টি ভ্যারিয়েন্টের দাম মূল Sales Price (৳{Number(defaultPrice).toLocaleString('en-BD')}) এর সাথে মিলছে না!</div>
						<div class="text-[11px] text-amber-800/90 mt-0.5">
							অর্ডারের সময় ভ্যারিয়েন্টের নিজস্ব দাম চার্জ হয়। সবগুলোতে নতুন দাম বসাতে ডানের বাটনে ক্লিক করে সেভ করুন।
						</div>
					</div>
				</div>
				<button
					type="button"
					onclick={applyBasePriceToAll}
					class="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
				>
					<RefreshCw class="w-3.5 h-3.5" />
					সবগুলোতে ৳{Number(defaultPrice).toLocaleString('en-BD')} বসান
				</button>
			</div>
		{/if}

		<div class="flex items-center justify-between gap-2">
			<span class="text-xs font-bold text-slate-600">মোট ভ্যারিয়েন্ট: {variants.length}টি</span>
			{#if defaultPrice > 0}
				<button
					type="button"
					onclick={applyBasePriceToAll}
					class="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
				>
					<RefreshCw class="w-3 h-3 text-[#5845eb]" />
					মূল দাম (৳{Number(defaultPrice).toLocaleString('en-BD')}) সব ভ্যারিয়েন্টে বসান
				</button>
			{/if}
		</div>

		<div class="overflow-x-auto rounded-xl border border-slate-200">
			<table class="w-full text-xs text-left">
				<thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
					<tr>
						<th class="px-3 py-2.5">ভ্যারিয়েন্ট</th>
						<th class="px-3 py-2.5 w-28">দাম (৳)</th>
						<th class="px-3 py-2.5 w-24">স্টক</th>
						<th class="px-3 py-2.5 w-36">SKU</th>
						<th class="px-3 py-2.5 w-10"></th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100">
					{#each variants as v, idx}
						<tr>
							<td class="px-3 py-2 font-bold text-slate-800">{v.name}</td>
							<td class="px-3 py-2">
								<input
									type="number"
									bind:value={v.price}
									class="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs"
								/>
							</td>
							<td class="px-3 py-2">
								<input
									type="number"
									bind:value={v.stock}
									class="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs"
								/>
							</td>
							<td class="px-3 py-2">
								<input
									type="text"
									bind:value={v.sku}
									class="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs font-mono"
								/>
							</td>
							<td class="px-3 py-2 text-right">
								<button
									type="button"
									onclick={() => removeVariantRow(idx)}
									class="text-slate-400 hover:text-rose-600 cursor-pointer"
								>
									<Trash2 class="w-3.5 h-3.5" />
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
