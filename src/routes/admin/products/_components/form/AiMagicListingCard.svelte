<script lang="ts">
	import { Camera, Sparkles, CheckCircle2, Wand2, RefreshCw, Image as ImageIcon, ChevronDown, ChevronUp, Settings } from 'lucide-svelte';
	import { Button, Input, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import type { ProductSpec } from '../../../_data';

	interface Props {
		merchantAiEnabled?: boolean;
		taxonomyTree?: any[];
		name: string;
		slug: string;
		autoSlug: boolean;
		description: string;
		category: string;
		brand: string;
		urgencyMessage: string;
		specifications: ProductSpec[];
		seoTitle: string;
		seoDescription: string;
		seoKeywords: string;
		image: string;
		images: string[];
	}

	let {
		merchantAiEnabled = true,
		taxonomyTree = [],
		name = $bindable(''),
		slug = $bindable(''),
		autoSlug = $bindable(true),
		description = $bindable(''),
		category = $bindable(''),
		brand = $bindable(''),
		urgencyMessage = $bindable(''),
		specifications = $bindable([]),
		seoTitle = $bindable(''),
		seoDescription = $bindable(''),
		seoKeywords = $bindable(''),
		image = $bindable(''),
		images = $bindable([])
	}: Props = $props();

	type BgMode = 'studio_white' | 'transparent' | 'keep_original';
	type LangMode = 'bilingual' | 'bn' | 'en';

	let isExpanded = $state(true);
	let selectedFile = $state<File | null>(null);
	let rawPreviewUrl = $state<string>('');
	let cleanedUrl = $state<string>('');
	let bgMode = $state<BgMode>('studio_white');
	let langMode = $state<LangMode>('bn');
	let hint = $state('');
	let isGenerating = $state(false);
	let lastListing = $state<Record<string, any> | null>(null);
	let fileInputEl: HTMLInputElement | null = $state(null);

	const flatCategories = $derived.by(() => {
		const list: string[] = [];
		for (const node of taxonomyTree || []) {
			if (node?.name) list.push(String(node.name));
		}
		return list;
	});

	function handleFilePicked(file: File | undefined | null) {
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			toast.error('অনুগ্রহ করে একটি বৈধ ছবির ফাইল নির্বাচন করুন।');
			return;
		}
		if (rawPreviewUrl) URL.revokeObjectURL(rawPreviewUrl);
		selectedFile = file;
		rawPreviewUrl = URL.createObjectURL(file);
		cleanedUrl = '';
	}

	function applyLanguageFields(data: Record<string, any>, mode: LangMode) {
		if (!data) return;
		const titleBn = String(data.title_bn || '').trim();
		const titleEn = String(data.title_en || '').trim();
		const descBn = String(data.description_bn || '').trim();
		const descEn = String(data.description_en || '').trim();

		if (mode === 'bn') {
			name = titleBn || titleEn;
			description = descBn || descEn;
		} else if (mode === 'en') {
			name = titleEn || titleBn;
			description = descEn || descBn;
		} else {
			name = titleBn && titleEn ? `${titleBn} | ${titleEn}` : titleBn || titleEn;
			description = descBn && descEn ? `${descBn}\n\n---\n\n${descEn}` : descBn || descEn;
		}
	}

	function switchLangMode(mode: LangMode) {
		langMode = mode;
		if (lastListing) {
			applyLanguageFields(lastListing, mode);
			toast.success('ভাষার স্টাইল আপডেট করা হয়েছে!');
		}
	}

	async function runMagicListing() {
		if (!selectedFile) {
			toast.error('প্রথমে প্রোডাক্টের একটি ছবি আপলোড বা সিলেক্ট করুন!');
			fileInputEl?.click();
			return;
		}

		isGenerating = true;
		try {
			const fd = new FormData();
			fd.append('image', selectedFile);
			fd.append('background_mode', bgMode);
			fd.append('categories_json', JSON.stringify(flatCategories));
			if (hint.trim()) fd.append('hint', hint.trim());

			const res = await fetch('/api/admin/haqplus/merchant-ai/product-from-photo', {
				method: 'POST',
				body: fd
			});
			const data = (await res.json().catch(() => null)) as Record<string, any> | null;

			if (!res.ok || !data?.ok) {
				toast.error(data?.message || 'AI লিস্টিং তৈরি করতে সমস্যা হয়েছে।');
				return;
			}

			lastListing = data;
			applyLanguageFields(data, langMode);

			if (data.slug) {
				autoSlug = false;
				slug = String(data.slug);
			}
			if (data.matched_category) {
				const exact = flatCategories.find(
					(c) => c.toLowerCase() === String(data.matched_category).toLowerCase()
				);
				if (exact) category = exact;
			}
			if (data.detected_brand && !brand) {
				brand = String(data.detected_brand);
			}
			if (data.urgency_message_bn) {
				urgencyMessage = String(data.urgency_message_bn);
			}
			if (Array.isArray(data.specifications) && data.specifications.length > 0) {
				specifications = data.specifications
					.filter((s: any) => s?.name && s?.value)
					.map((s: any) => ({ key: String(s.name), value: String(s.value) }));
			}
			if (data.seo) {
				if (data.seo.meta_title) seoTitle = String(data.seo.meta_title);
				if (data.seo.meta_description) seoDescription = String(data.seo.meta_description);
				const kw = [
					...(Array.isArray(data.seo.keywords) ? data.seo.keywords : []),
					...(Array.isArray(data.seo.tags) ? data.seo.tags : [])
				];
				if (kw.length > 0) {
					seoKeywords = Array.from(new Set(kw.map((k: any) => String(k).trim()).filter(Boolean))).join(', ');
				}
			}
			if (data.cleanedImageUrl) {
				cleanedUrl = String(data.cleanedImageUrl);
				image = cleanedUrl;
				if (!images.includes(cleanedUrl)) {
					images = [cleanedUrl, ...images];
				}
			}

			toast.success('✨ ছবির ব্যাকগ্রাউন্ড ক্লিন ও সম্পূর্ণ প্রোডাক্ট তথ্য প্রস্তুত! এখন শুধু দাম ও স্টক বসিয়ে সেভ করুন।');
		} catch {
			toast.error('নেটওয়ার্ক ত্রুটি — আবার চেষ্টা করুন।');
		} finally {
			isGenerating = false;
		}
	}
</script>

{#if merchantAiEnabled}
<div class="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 shadow-2xs overflow-hidden">
	<!-- Header Bar -->
	<div class="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 border-b border-indigo-100/80">
		<div class="flex items-center gap-3 min-w-0">
			<div class="w-9 h-9 rounded-xl bg-[#5845eb] text-white flex items-center justify-center shadow-sm shrink-0">
				<Wand2 class="w-4.5 h-4.5" />
			</div>
			<div class="min-w-0">
				<div class="flex items-center gap-2 flex-wrap">
					<h2 class="text-sm sm:text-base font-black text-slate-900">
						১ ছবিতেই অটো প্রোডাক্ট লিস্টিং (AI Studio)
					</h2>
					<Badge class="bg-indigo-100 text-[#5845eb] border-indigo-200 text-[10px] font-bold">
						BG Clean + SEO
					</Badge>
				</div>
				<p class="text-[11px] sm:text-xs text-slate-600 truncate">
					শুধু প্রোডাক্টের ১টি ছবি দিন — AI ব্যাকগ্রাউন্ড পরিষ্কার করে টাইটেল, ডেসক্রিপশন, স্পেসিফিকেশন ও SEO লিখে দেবে
				</p>
			</div>
		</div>

		<button
			type="button"
			onclick={() => (isExpanded = !isExpanded)}
			class="p-1.5 rounded-lg text-slate-500 hover:bg-indigo-100/60 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
			title={isExpanded ? 'সংকুচিত করুন' : 'বিস্তারিত খুলুন'}
		>
			{#if isExpanded}
				<ChevronUp class="w-4 h-4" />
			{:else}
				<ChevronDown class="w-4 h-4" />
			{/if}
		</button>
	</div>

	{#if isExpanded}
		<div class="p-4 sm:p-5 space-y-4">
			{#if !merchantAiEnabled}
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
					<span>এই ফিচারটি চালু করতে <b>Settings → HaqPlus AI</b> পেজে আপনার Secret Key (<code>sk_...</code>) যুক্ত করুন।</span>
					<Button href="/admin/settings/haqplus-ai" size="sm" variant="outline" class="rounded-xl text-xs font-bold border-amber-300 bg-white shrink-0">
						<Settings class="w-3.5 h-3.5 mr-1.5" /> সেটিংস খুলুন
					</Button>
				</div>
			{:else}
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
					<!-- Photo Picker / Before-After Preview -->
					<div class="lg:col-span-5">
						<input
							bind:this={fileInputEl}
							type="file"
							accept="image/*"
							class="hidden"
							onchange={(e) => handleFilePicked((e.currentTarget as HTMLInputElement).files?.[0])}
						/>

						{#if !rawPreviewUrl}
							<button
								type="button"
								onclick={() => fileInputEl?.click()}
								ondragover={(e) => e.preventDefault()}
								ondrop={(e) => {
									e.preventDefault();
									handleFilePicked(e.dataTransfer?.files?.[0]);
								}}
								class="w-full h-36 rounded-2xl border-2 border-dashed border-indigo-300 bg-white/90 hover:bg-indigo-50/50 transition-all flex flex-col items-center justify-center gap-2 px-4 text-center cursor-pointer group"
							>
								<div class="w-10 h-10 rounded-full bg-indigo-50 text-[#5845eb] flex items-center justify-center group-hover:scale-105 transition-transform">
									<Camera class="w-5 h-5" />
								</div>
								<div>
									<p class="text-xs font-bold text-slate-800">প্রোডাক্টের ছবি আপলোড বা ক্যামেরায় তুলুন</p>
									<p class="text-[11px] text-slate-400">JPG, PNG বা WEBP (সর্বোচ্চ ৮ MB)</p>
								</div>
							</button>
						{:else}
							<div class="grid {cleanedUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5">
								<div class="relative rounded-xl border border-slate-200 bg-slate-50 p-1.5">
									<span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
										অরিজিনাল
									</span>
									<img src={rawPreviewUrl} alt="Original" class="w-full h-32 object-contain rounded-lg" />
									<button
										type="button"
										onclick={() => fileInputEl?.click()}
										class="mt-1.5 w-full py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
									>
										অন্য ছবি দিন
									</button>
								</div>

								{#if cleanedUrl}
									<div class="relative rounded-xl border border-emerald-300 bg-white p-1.5 shadow-2xs">
										<span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
											<CheckCircle2 class="w-3 h-3" /> স্টুডিও ক্লিন
										</span>
										<img src={cleanedUrl} alt="Cleaned Product" class="w-full h-32 object-contain rounded-lg" />
										<div class="mt-1.5 py-1 text-center text-[10px] font-bold text-emerald-700">
											গ্যালারিতে যুক্ত হয়েছে
										</div>
									</div>
								{/if}
							</div>
						{/if}
					</div>

					<!-- Controls & Generate Action -->
					<div class="lg:col-span-7 space-y-3">
						<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
							<!-- Background Mode -->
							<div class="space-y-1">
								<span class="block text-[11px] font-bold text-slate-700">ছবির ব্যাকগ্রাউন্ড স্টাইল</span>
								<div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold">
									<button
										type="button"
										onclick={() => (bgMode = 'studio_white')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {bgMode === 'studio_white' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										সাদা স্টুডিও
									</button>
									<button
										type="button"
										onclick={() => (bgMode = 'transparent')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {bgMode === 'transparent' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										ট্রান্সপারেন্ট
									</button>
									<button
										type="button"
										onclick={() => (bgMode = 'keep_original')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {bgMode === 'keep_original' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										অরিজিনাল
									</button>
								</div>
							</div>

							<!-- Language Mode -->
							<div class="space-y-1">
								<span class="block text-[11px] font-bold text-slate-700">লেখার ভাষা (১-ক্লিকে পরিবর্তনযোগ্য)</span>
								<div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold">
									<button
										type="button"
										onclick={() => switchLangMode('bn')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {langMode === 'bn' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										বাংলা
									</button>
									<button
										type="button"
										onclick={() => switchLangMode('bilingual')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {langMode === 'bilingual' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										বাং + Eng
									</button>
									<button
										type="button"
										onclick={() => switchLangMode('en')}
										class="py-1.5 px-2 rounded-lg transition-all cursor-pointer {langMode === 'en' ? 'bg-white text-[#5845eb] shadow-2xs' : 'text-slate-600'}"
									>
										English
									</button>
								</div>
							</div>
						</div>

						<!-- Optional Hint + Action Button -->
						<div class="flex flex-col sm:flex-row gap-2.5">
							<Input
								bind:value={hint}
								placeholder="ঐচ্ছিক নোট: যেমন ১০০% কটন, সাইজ M-XXL, অরিজিনাল ইমপোর্টেড..."
								class="h-10 rounded-xl bg-white text-xs flex-1"
							/>

							<Button
								type="button"
								onclick={runMagicListing}
								disabled={isGenerating}
								class="h-10 px-5 rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-bold shadow-sm cursor-pointer shrink-0"
							>
								{#if isGenerating}
									<RefreshCw class="w-4 h-4 mr-1.5 animate-spin" />
									<span>AI তৈরি করছে...</span>
								{:else}
									<Sparkles class="w-4 h-4 mr-1.5" />
									<span>✨ অটো লিস্টিং তৈরি করুন</span>
								{/if}
							</Button>
						</div>
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>
{/if}
