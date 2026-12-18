<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { Sparkles, RefreshCw, CheckCircle2, Lightbulb } from 'lucide-svelte';
	import { Button, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		data: any;
	}

	let { data }: Props = $props();

	const aiAllowed = $derived(
		Boolean(page.data?.merchantAiEnabled) && (page.data?.storeLicense?.limits?.showAiFeatures ?? true)
	);

	let isGenerating = $state(false);
	let brief = $state<{
		greeting_headline_bn: string;
		executive_summary_bn: string;
		action_items_bn: string[];
		marketing_tip_bn: string;
	} | null>(null);

	const storageKey = `haqplus_brief_${new Date().toISOString().slice(0, 10)}`;

	onMount(() => {
		try {
			const cached = sessionStorage.getItem(storageKey);
			if (cached) brief = JSON.parse(cached);
		} catch {}
	});

	async function loadBrief() {
		isGenerating = true;
		try {
			const snapshot = {
				store_name: data?.websiteInfo?.websiteName || 'Store',
				today_orders: data?.stats?.todayOrdersCount ?? 0,
				pending_web_orders: data?.sidebarCounts?.web ?? 0,
				incomplete_orders: data?.sidebarCounts?.incomplete ?? 0,
				total_orders: data?.stats?.totalOrders ?? 0,
				total_revenue: data?.stats?.totalRevenue ?? 0,
				confirmed_revenue: data?.stats?.confirmedRevenue ?? 0,
				delivered_rate: data?.stats?.deliveredRate ?? '0.0',
				cancelled_rate: data?.stats?.cancelledRate ?? '0.0',
				in_stock_products: data?.stats?.inStockProducts ?? 0,
				total_products: data?.sidebarCounts?.products ?? 0,
				active_visitors_now: data?.trafficQuick?.activeNow ?? 0,
				today_sessions: data?.trafficQuick?.todaySessions ?? 0,
				courier_in_transit: data?.courierSummary?.inTransitCount ?? 0
			};

			const res = await callMerchantAi<typeof brief>('business-brief', snapshot);
			if (res) {
				brief = res;
				try {
					sessionStorage.setItem(storageKey, JSON.stringify(res));
				} catch {}
				toast.success('✨ আজকের AI বিজনেস ব্রিফিং প্রস্তুত!');
			}
		} finally {
			isGenerating = false;
		}
	}
</script>

{#if aiAllowed}
<div class="rounded-3xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 p-4 sm:p-5 shadow-2xs space-y-3.5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<div class="w-9 h-9 rounded-2xl bg-[#5845eb] text-white flex items-center justify-center shadow-sm shrink-0">
				<Sparkles class="w-4.5 h-4.5" />
			</div>
			<div>
				<div class="flex items-center gap-2 flex-wrap">
					<h2 class="text-sm sm:text-base font-black text-slate-900">
						{brief?.greeting_headline_bn || 'আজকের AI বিজনেস ব্রিফিং ও অ্যাকশন প্ল্যান'}
					</h2>
					<Badge class="bg-indigo-100 text-[#5845eb] border-indigo-200 text-[10px] font-bold">Executive AI</Badge>
				</div>
				{#if !brief}
					<p class="text-xs text-slate-600">
						১-ক্লিকে স্টোরের আজকের অর্ডার, রেভিনিউ, ইনকমপ্লিট চেকআউট ও করণীয় সম্পর্কে বাংলায় সারসংক্ষেপ জানুন
					</p>
				{/if}
			</div>
		</div>

		<Button
			type="button"
			size="sm"
			onclick={loadBrief}
			disabled={isGenerating}
			class="h-9 px-4 rounded-2xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-bold cursor-pointer"
		>
			{#if isGenerating}
				<RefreshCw class="w-3.5 h-3.5 mr-1.5 animate-spin" /> বিশ্লেষণ হচ্ছে...
			{:else}
				<Sparkles class="w-3.5 h-3.5 mr-1.5" /> {brief ? 'পুনরায় ব্রিফিং নিন' : '✨ ব্রিফিং দেখুন'}
			{/if}
		</Button>
	</div>

	{#if brief}
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 pt-1">
			<div class="lg:col-span-7 p-3.5 rounded-2xl bg-white border border-slate-200/80 space-y-2">
				<p class="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
					{brief.executive_summary_bn}
				</p>
				{#if brief.marketing_tip_bn}
					<div class="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-indigo-900">
						<Lightbulb class="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
						<span><b>মার্কেটিং টিপস:</b> {brief.marketing_tip_bn}</span>
					</div>
				{/if}
			</div>

			{#if brief.action_items_bn?.length}
				<div class="lg:col-span-5 p-3.5 rounded-2xl bg-white border border-slate-200/80 space-y-1.5">
					<h3 class="text-xs font-black text-slate-900">📌 আজকের অগ্রাধিকার কাজ:</h3>
					<ul class="space-y-1.5">
						{#each brief.action_items_bn as item}
							<li class="flex items-start gap-2 text-xs text-slate-700">
								<CheckCircle2 class="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
								<span>{item}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>
	{/if}
</div>
{/if}
