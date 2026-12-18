<script lang="ts">
	import { page } from '$app/state';
	import { ShieldAlert, ShieldCheck, Sparkles, RefreshCw, MessageCircle } from 'lucide-svelte';
	import { Card, Button, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		customerName: string;
		customerPhone: string;
		shippingAddress: string;
		totalPayable: number;
		itemsCount: number;
		courierStats?: any;
	}

	let {
		customerName,
		customerPhone,
		shippingAddress,
		totalPayable,
		itemsCount,
		courierStats = null
	}: Props = $props();

	let isAnalyzing = $state(false);
	const aiAllowed = $derived(
		Boolean(page.data?.merchantAiEnabled) && (page.data?.storeLicense?.limits?.showAiFeatures ?? true)
	);
	let riskData = $state<{
		risk_level: 'low' | 'medium' | 'high';
		risk_score: number;
		badge_label_bn: string;
		reasons_bn: string[];
		recommended_action_bn: string;
		whatsapp_confirmation_message_bn: string;
	} | null>(null);

	async function analyzeRisk() {
		if (!customerPhone && !shippingAddress) {
			toast.error('বিশ্লেষণের জন্য গ্রাহকের ফোন বা ঠিকানা প্রয়োজন!');
			return;
		}
		isAnalyzing = true;
		try {
			const res = await callMerchantAi<typeof riskData>('order-risk', {
				customer_name: customerName,
				customer_phone: customerPhone,
				shipping_address: shippingAddress,
				total: totalPayable,
				items_count: itemsCount,
				courier_history: courierStats || {}
			});
			if (res) {
				riskData = res;
				toast.success('✨ AI রিস্ক রিপোর্ট প্রস্তুত!');
			}
		} finally {
			isAnalyzing = false;
		}
	}

	function openWhatsAppConfirm() {
		if (!riskData?.whatsapp_confirmation_message_bn) return;
		const clean = String(customerPhone || '').replace(/[^0-9]/g, '');
		if (!clean) {
			toast.error('গ্রাহকের ফোন নম্বর পাওয়া যায়নি!');
			return;
		}
		const phone = clean.startsWith('88') ? clean : clean.startsWith('01') ? `88${clean}` : clean;
		window.open(`https://wa.me/${phone}?text=${encodeURIComponent(riskData.whatsapp_confirmation_message_bn)}`, '_blank');
	}

	const levelStyles = $derived.by(() => {
		if (!riskData) return { bg: 'bg-slate-50 border-slate-200 text-slate-700', badge: 'bg-slate-100 text-slate-700' };
		if (riskData.risk_level === 'high') {
			return { bg: 'bg-rose-50/90 border-rose-200 text-rose-900', badge: 'bg-rose-600 text-white' };
		}
		if (riskData.risk_level === 'medium') {
			return { bg: 'bg-amber-50/90 border-amber-200 text-amber-900', badge: 'bg-amber-500 text-white' };
		}
		return { bg: 'bg-emerald-50/90 border-emerald-200 text-emerald-900', badge: 'bg-emerald-600 text-white' };
	});
</script>

{#if aiAllowed}
<Card class="p-4 rounded-2xl border border-indigo-200/80 bg-white shadow-2xs space-y-3">
	<div class="flex items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<div class="w-7 h-7 rounded-lg bg-indigo-50 text-[#5845eb] flex items-center justify-center">
				{#if riskData?.risk_level === 'high'}
					<ShieldAlert class="w-4 h-4 text-rose-600" />
				{:else}
					<ShieldCheck class="w-4 h-4" />
				{/if}
			</div>
			<div>
				<h3 class="text-xs font-black text-slate-900">AI ফেক অর্ডার ও রিটার্ন ঝুঁকি</h3>
				<p class="text-[10px] text-slate-500">ঠিকানা ও কুরিয়ার হিস্ট্রি বিশ্লেষণ</p>
			</div>
		</div>

		<Button
			type="button"
			size="sm"
			variant="outline"
			onclick={analyzeRisk}
			disabled={isAnalyzing}
			class="h-7 px-2.5 rounded-lg text-[11px] font-bold border-indigo-200 text-[#5845eb] hover:bg-indigo-50 cursor-pointer"
		>
			{#if isAnalyzing}
				<RefreshCw class="w-3 h-3 mr-1 animate-spin" /> যাচাই হচ্ছে
			{:else}
				<Sparkles class="w-3 h-3 mr-1" /> {riskData ? 'পুনরায় যাচাই' : 'AI যাচাই'}
			{/if}
		</Button>
	</div>

	{#if riskData}
		<div class="p-3 rounded-xl border text-xs space-y-2 {levelStyles.bg}">
			<div class="flex items-center justify-between gap-2">
				<Badge class="{levelStyles.badge} text-[10px] font-bold">
					{riskData.badge_label_bn}
				</Badge>
				<span class="font-mono text-[11px] font-black">ঝুঁকি স্কোর: {riskData.risk_score}/100</span>
			</div>

			{#if riskData.reasons_bn?.length}
				<ul class="list-disc list-inside space-y-0.5 text-[11px]">
					{#each riskData.reasons_bn as reason}
						<li>{reason}</li>
					{/each}
				</ul>
			{/if}

			{#if riskData.recommended_action_bn}
				<p class="text-[11px] font-bold pt-1 border-t border-black/10">
					💡 করণীয়: {riskData.recommended_action_bn}
				</p>
			{/if}

			{#if riskData.whatsapp_confirmation_message_bn}
				<Button
					type="button"
					size="sm"
					onclick={openWhatsAppConfirm}
					class="w-full h-8 mt-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
				>
					<MessageCircle class="w-3.5 h-3.5 mr-1.5" /> ১-ক্লিকে কনফার্মেশন WhatsApp পাঠান
				</Button>
			{/if}
		</div>
	{/if}
</Card>
{/if}
