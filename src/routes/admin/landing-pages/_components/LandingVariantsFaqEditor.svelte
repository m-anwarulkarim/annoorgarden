<script lang="ts">
	import { Button, Input, Textarea, Switch, Badge, Card, CardHeader, CardTitle, CardContent } from '#lib/components/ui';
	import { Palette, Ruler, HelpCircle, Plus, Trash2, Truck, Sparkles } from 'lucide-svelte';

	export interface ColorOption {
		name: string;
		hex: string;
	}

	export interface SizeOption {
		label: string;
		detail: string;
	}

	export interface FaqItem {
		question: string;
		answer: string;
	}

	interface Props {
		freeDelivery?: boolean;
		enableColor?: boolean;
		colorRequired?: boolean;
		colorLabel?: string;
		colorOptions?: ColorOption[];
		enableSize?: boolean;
		sizeRequired?: boolean;
		sizeLabel?: string;
		sizeOptions?: SizeOption[];
		faqs?: FaqItem[];
	}

	let {
		freeDelivery = $bindable(false),
		enableColor = $bindable(false),
		colorRequired = $bindable(true),
		colorLabel = $bindable('পছন্দের কালার নির্বাচন করুন'),
		colorOptions = $bindable<ColorOption[]>([]),
		enableSize = $bindable(false),
		sizeRequired = $bindable(true),
		sizeLabel = $bindable('আপনার সাইজ নির্বাচন করুন'),
		sizeOptions = $bindable<SizeOption[]>([]),
		faqs = $bindable<FaqItem[]>([])
	}: Props = $props();

	function applyPanjabiColors() {
		enableColor = true;
		colorRequired = true;
		colorOptions = [
			{ name: 'হোয়াইট (White)', hex: '#FFFFFF' },
			{ name: 'বিস্কিট (Biscuit)', hex: '#D8B994' }
		];
	}

	function applyPanjabiSizes() {
		enableSize = true;
		sizeRequired = true;
		sizeOptions = [
			{ label: 'S', detail: '40' },
			{ label: 'M', detail: '42' },
			{ label: 'L', detail: '43' },
			{ label: 'XL', detail: '44' },
			{ label: 'XXL', detail: '45' }
		];
	}

	function applyStandardShirtSizes() {
		enableSize = true;
		sizeRequired = true;
		sizeOptions = [
			{ label: 'S', detail: '38' },
			{ label: 'M', detail: '40' },
			{ label: 'L', detail: '42' },
			{ label: 'XL', detail: '44' },
			{ label: 'XXL', detail: '46' }
		];
	}

	function applyPanjabiFaqs() {
		faqs = [
			{
				question: 'ফ্যাব্রিক কিসের তৈরি?',
				answer: 'প্রিমিয়াম কটন এবং ভিসকসের সংমিশ্রণে তৈরি সফট ও আরামদায়ক ফ্যাব্রিক।'
			},
			{
				question: 'বারবার আয়রন করার ঝামেলা আছে কি না?',
				answer: 'বারবার আয়রন করার কোনো ঝামেলা নেই। তবে সুতি কাপড় হওয়ায় ওয়াশ করার পর ইস্ত্রি বা লন্ড্রি করে পরলে দেখতে আরও বেশি সুন্দর লাগবে।'
			}
		];
	}

	function addColor() {
		colorOptions = [...colorOptions, { name: '', hex: '#0f4c3a' }];
	}

	function removeColor(idx: number) {
		colorOptions = colorOptions.filter((_, i) => i !== idx);
	}

	function addSize() {
		sizeOptions = [...sizeOptions, { label: '', detail: '' }];
	}

	function removeSize(idx: number) {
		sizeOptions = sizeOptions.filter((_, i) => i !== idx);
	}

	function addFaq() {
		faqs = [...faqs, { question: '', answer: '' }];
	}

	function removeFaq(idx: number) {
		faqs = faqs.filter((_, i) => i !== idx);
	}
</script>

<!-- 1. Free Delivery + Dynamic Color & Size Selector Card -->
<Card class="rounded-2xl border-slate-200/90 shadow-xs overflow-hidden bg-white">
	<CardHeader class="bg-slate-50/80 border-b border-slate-100 py-4 px-5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<CardTitle class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
				<Ruler class="w-4 h-4 text-emerald-600" />
				ডাইনামিক সাইজ, কালার ও ফ্রি ডেলিভারি (পোশাক/ফ্যাশন অপশন)
			</CardTitle>
			<Badge variant="outline" class="text-[11px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 rounded-full">
				ঐচ্ছিক ও ডাইনামিক
			</Badge>
		</div>
	</CardHeader>

	<CardContent class="p-5 space-y-6">
		<!-- Free Delivery Toggle -->
		<div class="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40">
			<div class="flex items-center gap-3">
				<div class="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
					<Truck class="w-4 h-4" />
				</div>
				<div>
					<p class="text-xs sm:text-sm font-bold text-slate-900">সারা বাংলাদেশে ফ্রি হোম ডেলিভারি (৳0)</p>
					<p class="text-[11px] text-slate-500">চালু করলে প্যাকেজ না থাকলেও ডেলিভারি চার্জ সম্পূর্ণ ফ্রি দেখাবে</p>
				</div>
			</div>
			<Switch bind:checked={freeDelivery} aria-label="ফ্রি ডেলিভারি চালু করুন" />
		</div>

		<!-- Color Options Block -->
		<div class="rounded-xl border border-slate-200 p-4 space-y-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<Switch bind:checked={enableColor} aria-label="কালার সিলেকশন চালু করুন" />
					<Palette class="w-4 h-4 text-indigo-600" />
					<span class="text-xs sm:text-sm font-bold text-slate-900">কালার সিলেকশন চালু করুন</span>
				</div>

				<div class="flex items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={applyPanjabiColors}
						class="h-7 text-[11px] font-bold border-indigo-200 text-indigo-700 hover:bg-indigo-50"
					>
						<Sparkles class="w-3 h-3 mr-1" />
						হোয়াইট ও বিস্কিট প্রিসেট
					</Button>
				</div>
			</div>

			{#if enableColor}
				<div class="space-y-3 pt-2 border-t border-slate-100">
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
						<div>
							<label class="block text-[11px] font-bold text-slate-600 mb-1">কালার সেকশন শিরোনাম</label>
							<Input bind:value={colorLabel} placeholder="পছন্দের কালার নির্বাচন করুন" class="h-9 text-xs" />
						</div>
						<div class="flex items-center gap-2.5 pt-4">
							<Switch bind:checked={colorRequired} aria-label="কালার বাধ্যতামূলক" />
							<span class="text-xs font-bold text-slate-700">কালার সিলেক্ট করা বাধ্যতামূলক (Required)</span>
						</div>
					</div>

					<div class="space-y-2">
						{#each colorOptions as c, idx (idx)}
							<div class="flex items-center gap-2">
								<input
									type="color"
									bind:value={c.hex}
									aria-label="Color swatch"
									class="w-9 h-9 rounded-lg border border-slate-200 p-0.5 bg-white cursor-pointer shrink-0"
								/>
								<Input
									bind:value={c.name}
									placeholder="কালারের নাম (যেমন: হোয়াইট / বিস্কিট)"
									class="h-9 text-xs flex-1"
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									onclick={() => removeColor(idx)}
									class="h-9 w-9 text-rose-500 hover:bg-rose-50 shrink-0"
								>
									<Trash2 class="w-4 h-4" />
								</Button>
							</div>
						{/each}
					</div>

					<Button type="button" variant="outline" size="sm" onclick={addColor} class="h-8 text-xs font-bold">
						<Plus class="w-3.5 h-3.5 mr-1" />
						নতুন কালার যোগ করুন
					</Button>
				</div>
			{/if}
		</div>

		<!-- Size Options Block -->
		<div class="rounded-xl border border-slate-200 p-4 space-y-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex items-center gap-2.5">
					<Switch bind:checked={enableSize} aria-label="সাইজ সিলেকশন চালু করুন" />
					<Ruler class="w-4 h-4 text-emerald-600" />
					<span class="text-xs sm:text-sm font-bold text-slate-900">সাইজ সিলেকশন চালু করুন</span>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={applyPanjabiSizes}
						class="h-7 text-[11px] font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50"
					>
						<Sparkles class="w-3 h-3 mr-1" />
						পাঞ্জাবি সাইজ (S-40 থেকে XXL-45)
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={applyStandardShirtSizes}
						class="h-7 text-[11px] font-bold border-slate-200 text-slate-700 hover:bg-slate-50"
					>
						শার্ট/টি-শার্ট (S–XXL)
					</Button>
				</div>
			</div>

			{#if enableSize}
				<div class="space-y-3 pt-2 border-t border-slate-100">
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
						<div>
							<label class="block text-[11px] font-bold text-slate-600 mb-1">সাইজ সেকশন শিরোনাম</label>
							<Input bind:value={sizeLabel} placeholder="আপনার সাইজ নির্বাচন করুন" class="h-9 text-xs" />
						</div>
						<div class="flex items-center gap-2.5 pt-4">
							<Switch bind:checked={sizeRequired} aria-label="সাইজ বাধ্যতামূলক" />
							<span class="text-xs font-bold text-slate-700">সাইজ সিলেক্ট করা বাধ্যতামূলক (Required)</span>
						</div>
					</div>

					<div class="space-y-2">
						{#each sizeOptions as s, idx (idx)}
							<div class="grid grid-cols-12 gap-2 items-center">
								<div class="col-span-5">
									<Input bind:value={s.label} placeholder="সাইজ (যেমন: S, M, L)" class="h-9 text-xs font-bold" />
								</div>
								<div class="col-span-5">
									<Input bind:value={s.detail} placeholder="মাপ (যেমন: 40, 42, 43)" class="h-9 text-xs" />
								</div>
								<div class="col-span-2 flex justify-end">
									<Button
										type="button"
										variant="ghost"
										size="icon"
										onclick={() => removeSize(idx)}
										class="h-9 w-9 text-rose-500 hover:bg-rose-50"
									>
										<Trash2 class="w-4 h-4" />
									</Button>
								</div>
							</div>
						{/each}
					</div>

					<Button type="button" variant="outline" size="sm" onclick={addSize} class="h-8 text-xs font-bold">
						<Plus class="w-3.5 h-3.5 mr-1" />
						নতুন সাইজ যোগ করুন
					</Button>
				</div>
			{/if}
		</div>
	</CardContent>
</Card>

<!-- 2. Dynamic FAQ Editor Card -->
<Card class="rounded-2xl border-slate-200/90 shadow-xs overflow-hidden bg-white">
	<CardHeader class="bg-slate-50/80 border-b border-slate-100 py-4 px-5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<CardTitle class="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
				<HelpCircle class="w-4 h-4 text-emerald-600" />
				সচরাচর জিজ্ঞাসিত প্রশ্নোত্তর (FAQ সেকশন)
			</CardTitle>
			<Button
				type="button"
				variant="outline"
				size="sm"
				onclick={applyPanjabiFaqs}
				class="h-7 text-[11px] font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50"
			>
				<Sparkles class="w-3 h-3 mr-1" />
				পাঞ্জাবি FAQ প্রিসেট
			</Button>
		</div>
	</CardHeader>

	<CardContent class="p-5 space-y-3">
		{#if faqs.length === 0}
			<p class="text-xs text-slate-500 text-center py-3">
				এখনো কোনো প্রশ্ন-উত্তর যোগ করা হয়নি। নিচের বাটনে ক্লিক করে কাস্টমারদের সাধারণ প্রশ্নগুলো যোগ করুন।
			</p>
		{/if}

		{#each faqs as faq, idx (idx)}
			<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
				<div class="flex items-center justify-between gap-2">
					<span class="text-[11px] font-extrabold text-emerald-700">প্রশ্ন #{idx + 1}</span>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onclick={() => removeFaq(idx)}
						class="h-7 w-7 text-rose-500 hover:bg-rose-50"
					>
						<Trash2 class="w-3.5 h-3.5" />
					</Button>
				</div>
				<Input
					bind:value={faq.question}
					placeholder="প্রশ্ন লিখুন (যেমন: ফ্যাব্রিক কিসের?)"
					class="h-9 text-xs font-semibold bg-white"
				/>
				<Textarea
					bind:value={faq.answer}
					rows={2}
					placeholder="উত্তর লিখুন..."
					class="w-full rounded-xl bg-white text-xs text-slate-700"
				/>
			</div>
		{/each}

		<Button type="button" variant="outline" size="sm" onclick={addFaq} class="h-8 text-xs font-bold">
			<Plus class="w-3.5 h-3.5 mr-1" />
			নতুন প্রশ্ন-উত্তর যোগ করুন
		</Button>
	</CardContent>
</Card>
