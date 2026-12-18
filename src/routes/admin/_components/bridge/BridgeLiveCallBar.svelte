<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/components/ui';
	import { Phone, PhoneOff, Loader2 } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { hangupBridgeCall, type BridgeCommandView } from './bridge-feed.svelte';

	interface Props {
		call: BridgeCommandView;
		onChanged?: (command: BridgeCommandView) => void;
	}

	let { call, onChanged }: Props = $props();

	let isHangingUp = $state(false);
	let elapsedSec = $state(0);
	let timerInterval: ReturnType<typeof setInterval> | null = null;

	// Calculate elapsed seconds based on updatedAt/createdAt
	$effect(() => {
		const startMs = call.updatedAt || call.createdAt || Date.now();
		elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));

		if (timerInterval) clearInterval(timerInterval);
		timerInterval = setInterval(() => {
			elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
		}, 1000);

		return () => {
			if (timerInterval) clearInterval(timerInterval);
		};
	});

	onDestroy(() => {
		if (timerInterval) clearInterval(timerInterval);
	});

	function formatSeconds(totalSec: number): string {
		const m = Math.floor(totalSec / 60);
		const s = totalSec % 60;
		return `${m}:${String(s).padStart(2, '0')}`;
	}

	const statusInfo = $derived.by(() => {
		switch (call.status) {
			case 'IN_CALL':
				return { label: 'কথা চলছে', bg: 'bg-emerald-50 border-emerald-200 text-emerald-800', dot: 'bg-emerald-500 animate-ping' };
			case 'RINGING':
				return { label: 'রিং হচ্ছে...', bg: 'bg-amber-50 border-amber-200 text-amber-800', dot: 'bg-amber-500 animate-pulse' };
			case 'DIALING':
				return { label: 'ডায়াল হচ্ছে...', bg: 'bg-amber-50 border-amber-200 text-amber-800', dot: 'bg-amber-400 animate-pulse' };
			default:
				return { label: 'কল কানেক্ট হচ্ছে...', bg: 'bg-sky-50 border-sky-200 text-sky-800', dot: 'bg-sky-400 animate-pulse' };
		}
	});

	async function handleHangup() {
		if (isHangingUp) return;
		isHangingUp = true;
		toast.info('কল কেটে দেওয়া হচ্ছে...');

		try {
			const res = await hangupBridgeCall(call.id);
			if (res.ok) {
				toast.success('কল সফলভাবে কেটে দেওয়া হয়েছে');
				onChanged?.(res.command);
			} else {
				toast.error(res.message || 'কল কাটা সম্ভব হয়নি');
			}
		} catch {
			toast.error('নেটওয়ার্ক ত্রুটি, আবার চেষ্টা করুন');
		} finally {
			isHangingUp = false;
		}
	}
</script>

<div
	class="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 shadow-xs transition-all {statusInfo.bg}"
	role="alert"
>
	<div class="flex items-center gap-3">
		<div class="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-xs">
			<Phone class="h-5 w-5 text-emerald-600 animate-bounce" />
			<span class="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full {statusInfo.dot}"></span>
		</div>
		<div>
			<div class="flex items-center gap-2">
				<span class="font-bold text-sm text-slate-900 tracking-tight">{statusInfo.label}</span>
				<span class="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-700 shadow-2xs">
					{formatSeconds(elapsedSec)}
				</span>
			</div>
			<p class="text-xs text-slate-600 mt-0.5">
				নম্বর: <span class="font-mono font-semibold text-slate-900">{call.phone}</span>
				{#if call.simSlot !== undefined}
					<span class="text-slate-400 ml-1">· SIM {call.simSlot + 1}</span>
				{/if}
			</p>
		</div>
	</div>

	<Button
		type="button"
		variant="destructive"
		size="sm"
		disabled={isHangingUp}
		onclick={handleHangup}
		class="h-9 px-3.5 bg-rose-600 hover:bg-rose-700 text-white font-medium shadow-xs cursor-pointer gap-1.5 transition-transform active:scale-95"
	>
		{#if isHangingUp}
			<Loader2 class="h-4 w-4 animate-spin" />
			<span>কাটা হচ্ছে...</span>
		{:else}
			<PhoneOff class="h-4 w-4" />
			<span>কল কেটে দিন</span>
		{/if}
	</Button>
</div>
