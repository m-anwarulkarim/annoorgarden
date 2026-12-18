<script lang="ts">
	import { page } from '$app/state';
	import { Sparkles, Megaphone, RefreshCw, Copy, Check, ChevronDown, ChevronUp } from 'lucide-svelte';
	import { Button, Input, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		selectedProduct?: any;
		template: string;
		customPrice?: string;
		customOriginalPrice?: string;
		title: string;
		headline: string;
		subheadline: string;
		offerBadge: string;
		bulletPointsText: string;
		style2Bullets: string[];
		trustBox1Title: string;
		trustBox1Desc: string;
		trustBox2Title: string;
		trustBox2Desc: string;
		faqs: Array<{ question: string; answer: string }>;
	}

	let {
		selectedProduct = null,
		template,
		customPrice = '',
		customOriginalPrice = '',
		title = $bindable(''),
		headline = $bindable(''),
		subheadline = $bindable(''),
		offerBadge = $bindable(''),
		bulletPointsText = $bindable(''),
		style2Bullets = $bindable([]),
		trustBox1Title = $bindable(''),
		trustBox1Desc = $bindable(''),
		trustBox2Title = $bindable(''),
		trustBox2Desc = $bindable(''),
		faqs = $bindable([])
	}: Props = $props();

	let isExpanded = $state(true);
	const aiAllowed = $derived(
		Boolean(page.data?.merchantAiEnabled) && (page.data?.storeLicense?.limits?.showAiFeatures ?? true)
	);
	let offerNote = $state('');
	let isGenerating = $state(false);
	let adCopies = $state<Array<{ angle_name_bn: string; primary_text_bn: string; headline_bn: string; cta_bn: string }>>([]);
	let copiedIdx = $state<number | null>(null);

	async function generateCopy() {
		const productName = selectedProduct?.name || title || headline;
		if (!productName) {
			toast.error('প্রথমে একটি পণ্য নির্বাচন করুন অথবা শিরোনাম লিখুন!');
			return;
		}

		isGenerating = true;
		try {
			const res = await callMerchantAi<{
				headline: string;
				subheadline: string;
				offer_badge: string;
				bullet_points: string[];
				trust_box_1_title: string;
				trust_box_1_desc: string;
				trust_box_2_title: string;
				trust_box_2_desc: string;
				faqs: Array<{ question: string; answer: string }>;
				fb_ad_copies: Array<{ angle_name_bn: string; primary_text_bn: string; headline_bn: string; cta_bn: string }>;
			}>('landing-copy', {
				product_name: productName,
				price: Number(customPrice) || Number(selectedProduct?.price) || 0,
				compare_price: Number(customOriginalPrice) || Number(selectedProduct?.originalPrice) || 0,
				description: selectedProduct?.description || '',
				special_offer_note: offerNote.trim(),
				template_style: template
			});

			if (!res) return;

			if (res.headline) {
				headline = res.headline;
				if (!title.trim()) title = res.headline;
			}
			if (res.subheadline) subheadline = res.subheadline;
			if (res.offer_badge) offerBadge = res.offer_badge;
			if (Array.isArray(res.bullet_points) && res.bullet_points.length > 0) {
				bulletPointsText = res.bullet_points.join('\n');
				const padded = res.bullet_points.slice(0, 4);
				while (padded.length < 4) padded.push('');
				style2Bullets = padded;
			}
			if (res.trust_box_1_title) trustBox1Title = res.trust_box_1_title;
			if (res.trust_box_1_desc) trustBox1Desc = res.trust_box_1_desc;
			if (res.trust_box_2_title) trustBox2Title = res.trust_box_2_title;
			if (res.trust_box_2_desc) trustBox2Desc = res.trust_box_2_desc;
			if (Array.isArray(res.faqs) && res.faqs.length > 0) {
				faqs = res.faqs.map((f) => ({ question: f.question, answer: f.answer }));
			}
			if (Array.isArray(res.fb_ad_copies)) {
				adCopies = res.fb_ad_copies;
			}

			toast.success('✨ ল্যান্ডিং পেজ কপি, FAQ ও ৩টি ফেসবুক অ্যাড কপি তৈরি হয়েছে!');
		} finally {
			isGenerating = false;
		}
	}

	function copyAd(idx: number) {
		const ad = adCopies[idx];
		if (!ad) return;
		const full = `${ad.primary_text_bn}\n\n👉 ${ad.headline_bn} (${ad.cta_bn})`;
		navigator.clipboard.writeText(full);
		copiedIdx = idx;
		toast.success('ফেসবুক অ্যাড কপি ক্লিপবোর্ডে কপি হয়েছে!');
		setTimeout(() => {
			if (copiedIdx === idx) copiedIdx = null;
		}, 2000);
	}
</script>

{#if aiAllowed}
<div class="rounded-3xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 shadow-2xs overflow-hidden">
	<div class="px-5 py-3.5 flex items-center justify-between gap-3 border-b border-indigo-100/80">
		<div class="flex items-center gap-3 min-w-0">
			<div class="w-9 h-9 rounded-2xl bg-[#5845eb] text-white flex items-center justify-center shrink-0">
				<Megaphone class="w-4.5 h-4.5" />
			</div>
			<div class="min-w-0">
				<div class="flex items-center gap-2 flex-wrap">
					<h2 class="text-sm sm:text-base font-black text-slate-900">
						১-ক্লিকে হাই-কনভার্টিং ল্যান্ডিং পেজ ও ফেসবুক বুস্ট কপি (AI Funnel Writer)
					</h2>
					<Badge class="bg-indigo-100 text-[#5845eb] border-indigo-200 text-[10px] font-bold">
						Copy + FAQ + 3 FB Ads
					</Badge>
				</div>
				<p class="text-xs text-slate-600 truncate">
					নির্বাচিত পণ্যের তথ্য থেকে হেডলাইন, ৪টি বুলেট, ট্রাস্ট বক্স, FAQ এবং ৩টি রেডি ফেসবুক অ্যাড কপি জেনারেট করুন
				</p>
			</div>
		</div>

		<button
			type="button"
			onclick={() => (isExpanded = !isExpanded)}
			class="p-1.5 rounded-lg text-slate-500 hover:bg-indigo-100/60 cursor-pointer shrink-0"
		>
			{#if isExpanded}
				<ChevronUp class="w-4 h-4" />
			{:else}
				<ChevronDown class="w-4 h-4" />
			{/if}
		</button>
	</div>

	{#if isExpanded}
		<div class="p-5 space-y-4">
			<div class="flex flex-col sm:flex-row gap-2.5">
				<Input
					bind:value={offerNote}
					placeholder="বিশেষ অফার নোট (ঐচ্ছিক): যেমন আজ অর্ডার করলে সারা দেশে ফ্রি ডেলিভারি, ঈদ ধামাকা ২০% ছাড়..."
					class="h-10 rounded-2xl bg-white text-xs flex-1"
				/>
				<Button
					type="button"
					onclick={generateCopy}
					disabled={isGenerating}
					class="h-10 px-5 rounded-2xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-bold cursor-pointer shrink-0"
				>
					{#if isGenerating}
						<RefreshCw class="w-4 h-4 mr-1.5 animate-spin" />
						<span>কপি লেখা হচ্ছে...</span>
					{:else}
						<Sparkles class="w-4 h-4 mr-1.5" />
						<span>✨ সম্পূর্ণ ল্যান্ডিং ও অ্যাড কপি লিখুন</span>
					{/if}
				</Button>
			</div>

			{#if adCopies.length > 0}
				<div class="pt-2 border-t border-indigo-100 space-y-2.5">
					<h3 class="text-xs font-black text-slate-800">
						📢 ফেসবুক বুস্টের জন্য ৩টি রেডি অ্যাড কপি (১-ক্লিকে কপি করুন):
					</h3>
					<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
						{#each adCopies as ad, idx}
							<div class="p-3.5 rounded-2xl bg-white border border-slate-200/90 flex flex-col justify-between gap-2.5 shadow-2xs">
								<div class="space-y-1.5">
									<Badge variant="outline" class="text-[10px] font-bold bg-indigo-50 text-[#5845eb] border-indigo-200">
										{ad.angle_name_bn}
									</Badge>
									<p class="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{ad.primary_text_bn}</p>
									<p class="text-[11px] font-black text-slate-900 pt-1">👉 {ad.headline_bn}</p>
								</div>
								<Button
									type="button"
									size="sm"
									variant="outline"
									onclick={() => copyAd(idx)}
									class="w-full h-8 rounded-xl text-xs font-bold border-indigo-200 text-[#5845eb] hover:bg-indigo-50 cursor-pointer"
								>
									{#if copiedIdx === idx}
										<Check class="w-3.5 h-3.5 mr-1 text-emerald-600" /> কপি হয়েছে!
									{:else}
										<Copy class="w-3.5 h-3.5 mr-1" /> অ্যাড কপি করুন
									{/if}
								</Button>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>
{/if}
