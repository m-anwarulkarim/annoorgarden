<script lang="ts">
	import { page } from '$app/state';
	import { Sparkles, ClipboardPaste, RefreshCw, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-svelte';
	import { Button, Textarea, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		catalogProducts?: any[];
		customerName: string;
		customerPhone: string;
		altPhone: string;
		shippingAddress: string;
		deliveryFee: number;
		items: any[];
		onAddNote?: (noteText: string) => void;
	}

	let {
		catalogProducts = [],
		customerName = $bindable(''),
		customerPhone = $bindable(''),
		altPhone = $bindable(''),
		shippingAddress = $bindable(''),
		deliveryFee = $bindable(60),
		items = $bindable([]),
		onAddNote
	}: Props = $props();

	let isExpanded = $state(true);
	const aiAllowed = $derived(
		Boolean(page.data?.merchantAiEnabled) && (page.data?.storeLicense?.limits?.showAiFeatures ?? true)
	);
	let rawText = $state('');
	let isParsing = $state(false);
	let aiNote = $state('');

	async function handleParse() {
		if (rawText.trim().length < 6) {
			toast.error('ফেসবুক ইনবক্স বা হোয়াটসঅ্যাপের কাস্টমার মেসেজটি এখানে পেস্ট করুন!');
			return;
		}

		isParsing = true;
		aiNote = '';
		try {
			const slimCatalog = (catalogProducts || []).slice(0, 80).map((p: any) => ({
				id: p.id,
				name: p.name,
				price: Number(p.price) || 0,
				category: p.category || ''
			}));

			const parsed = await callMerchantAi<{
				customer_name?: string;
				customer_phone?: string;
				alt_phone?: string;
				shipping_address?: string;
				delivery_area?: 'inside_dhaka' | 'outside_dhaka';
				items?: Array<{ product_id?: string; product_name?: string; quantity?: number; variant?: string }>;
				order_note?: string;
				confidence_note_bn?: string;
			}>('parse-order', {
				text: rawText.trim(),
				catalog: slimCatalog
			});

			if (!parsed) return;

			if (parsed.customer_name) customerName = parsed.customer_name;
			if (parsed.customer_phone) customerPhone = parsed.customer_phone;
			if (parsed.alt_phone) altPhone = parsed.alt_phone;
			if (parsed.shipping_address) shippingAddress = parsed.shipping_address;
			deliveryFee = parsed.delivery_area === 'inside_dhaka' ? 60 : 120;

			if (Array.isArray(parsed.items) && parsed.items.length > 0) {
				const matchedItems: any[] = [];
				for (const item of parsed.items) {
					const q = Math.max(1, Number(item.quantity) || 1);
					const found =
						(catalogProducts || []).find((p: any) => p.id === item.product_id) ||
						(catalogProducts || []).find(
							(p: any) =>
								item.product_name &&
								String(p.name || '')
									.toLowerCase()
									.includes(String(item.product_name).toLowerCase())
						);

					if (found) {
						matchedItems.push({
							id: found.id,
							name: found.name,
							price: Number(found.price) || 0,
							quantity: q,
							image: found.image || '',
							variant: item.variant || (found.category !== '-' ? found.category : '')
						});
					}
				}
				if (matchedItems.length > 0) {
					items = matchedItems;
				}
			}

			if (parsed.order_note && onAddNote) {
				onAddNote(`🤖 AI নোট: ${parsed.order_note}`);
			}
			aiNote = parsed.confidence_note_bn || 'কাস্টমারের তথ্য ও ডেলিভারি এরিয়া সফলভাবে পূরণ করা হয়েছে!';
			toast.success('✨ মেসেজ থেকে অর্ডার ফর্ম অটো-ফিল হয়েছে!');
		} finally {
			isParsing = false;
		}
	}
</script>

{#if aiAllowed}
<div class="rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/60 shadow-2xs overflow-hidden print:hidden">
	<div class="px-4 py-3 flex items-center justify-between gap-3 border-b border-indigo-100/80">
		<div class="flex items-center gap-2.5 min-w-0">
			<div class="w-8 h-8 rounded-xl bg-[#5845eb] text-white flex items-center justify-center shrink-0">
				<ClipboardPaste class="w-4 h-4" />
			</div>
			<div class="min-w-0">
				<div class="flex items-center gap-2 flex-wrap">
					<h2 class="text-sm font-black text-slate-900">মেসেজ পেস্ট করেই ১-ক্লিকে অটো অর্ডার (AI Parser)</h2>
					<Badge class="bg-indigo-100 text-[#5845eb] border-indigo-200 text-[10px] font-bold">FB / WhatsApp</Badge>
				</div>
				<p class="text-[11px] text-slate-600 truncate">
					কাস্টমারের অগোছালো বাংলা বা বাংলিশ চ্যাট কপি-পেস্ট করুন — নাম, ফোন, ঠিকানা ও পণ্য অটো বসে যাবে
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
		<div class="p-4 space-y-3">
			<Textarea
				bind:value={rawText}
				rows={2}
				placeholder="উদাহরণ: ভাই আমাকে ২টা কালো পাঞ্জাবি XL দিবেন, নাম রাকিব হাসান, মিরপুর ১০ ঢাকা, 01712345678..."
				class="text-xs bg-white rounded-xl resize-none"
			/>

			<div class="flex flex-wrap items-center justify-between gap-2">
				{#if aiNote}
					<span class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
						<CheckCircle2 class="w-3.5 h-3.5" />
						{aiNote}
					</span>
				{:else}
					<span class="text-[11px] text-slate-500">ঢাকার ভেতরে হলে ৬০৳ ও বাইরে ১২০৳ ডেলিভারি চার্জ অটো সেট হবে</span>
				{/if}

				<div class="flex items-center gap-2 ml-auto">
					{#if rawText}
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={() => {
								rawText = '';
								aiNote = '';
							}}
							class="h-8 text-xs cursor-pointer"
						>
							মুছুন
						</Button>
					{/if}
					<Button
						type="button"
						size="sm"
						onclick={handleParse}
						disabled={isParsing}
						class="h-9 px-4 rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-bold cursor-pointer"
					>
						{#if isParsing}
							<RefreshCw class="w-3.5 h-3.5 mr-1.5 animate-spin" />
							<span>পার্স হচ্ছে...</span>
						{:else}
							<Sparkles class="w-3.5 h-3.5 mr-1.5" />
							<span>✨ ফর্ম পূরণ করুন</span>
						{/if}
					</Button>
				</div>
			</div>
		</div>
	{/if}
</div>
{/if}
