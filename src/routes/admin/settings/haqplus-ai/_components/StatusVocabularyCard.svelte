<script lang="ts">
	import { ListChecks } from 'lucide-svelte';
	import { Card } from '#lib/components/ui';
	import CopyField from './CopyField.svelte';

	let {
		orderStatusMap,
		paymentStatusMap
	}: { orderStatusMap: Record<string, string>; paymentStatusMap: Record<string, string> } =
		$props();

	// Ready-to-paste JSON for the HaqPlus orders mapping (status_map / payment_status_map).
	const statusJson = $derived(JSON.stringify(orderStatusMap));
	const paymentJson = $derived(JSON.stringify(paymentStatusMap));
</script>

<Card class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs">
	<div class="mb-4 flex items-center gap-3">
		<div
			class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6d5bd0] text-white"
		>
			<ListChecks class="h-4 w-4" />
		</div>
		<div>
			<h3 class="text-sm font-bold text-slate-900">অর্ডার স্ট্যাটাস ভোকাবুলারি</h3>
			<p class="text-[11px] text-slate-500">
				ফিডে স্টোরের নিজের স্ট্যাটাস যায়। নিচের JSON HaqPlus orders mapping-এর status_map-এ দিন।
			</p>
		</div>
	</div>
	<div class="space-y-3">
		<div class="space-y-1">
			<span class="text-xs font-bold text-slate-700">status_map</span>
			<CopyField value={statusJson} label="status_map" />
		</div>
		<div class="space-y-1">
			<span class="text-xs font-bold text-slate-700">payment_status_map</span>
			<CopyField value={paymentJson} label="payment_status_map" />
		</div>
		<div class="grid grid-cols-1 gap-x-4 gap-y-1 text-[11px] text-slate-600 sm:grid-cols-2">
			{#each Object.entries(orderStatusMap) as [status, fulfillment] (status)}
				<div class="flex justify-between border-b border-slate-100 py-0.5">
					<code>{status}</code><span class="font-semibold">{fulfillment}</span>
				</div>
			{/each}
		</div>
	</div>
</Card>
