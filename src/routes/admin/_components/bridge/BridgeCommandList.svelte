<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { confirmModal } from '#lib/stores/confirm.svelte';
	import { Download, MessageSquareText, PhoneCall, PhoneOff, RotateCcw, Trash2, XCircle } from 'lucide-svelte';
	import BridgeStatusBadge from './BridgeStatusBadge.svelte';
	import {
		deleteBridgeCommand,
		formatDuration,
		isTerminalStatus,
		timeAgo,
		updateBridgeCommand,
		type BridgeCommandView
	} from './bridge-feed.svelte';

	interface Props {
		commands: BridgeCommandView[];
		/** Re-read every few seconds so relative times refresh. */
		tick?: number;
		emptyText?: string;
		onChanged?: (command: BridgeCommandView) => void;
		onDeleted?: (id: string) => void;
	}

	let { commands, tick = 0, emptyText = 'এখনো কোনো কল বা SMS নেই', onChanged, onDeleted }: Props = $props();

	let busyId = $state<string | null>(null);

	async function handleDelete(cmd: BridgeCommandView) {
		const ok = await confirmModal({
			title: 'রেকর্ডটি মুছে ফেলবেন?',
			message: `${cmd.phone} নম্বরের এই ${cmd.type === 'CALL' ? 'কল' : 'SMS'} রেকর্ডটি স্থায়ীভাবে মুছে ফেলা হবে।`,
			confirmText: 'হ্যাঁ, মুছুন',
			variant: 'destructive'
		});
		if (!ok) return;

		busyId = cmd.id;
		const res = await deleteBridgeCommand(cmd.id);
		busyId = null;

		if (!res.ok) {
			toast.error(res.message || 'রেকর্ড মোছা যায়নি');
			return;
		}
		toast.success('রেকর্ড মুছে ফেলা হয়েছে');
		onDeleted?.(cmd.id);
	}

	async function act(cmd: BridgeCommandView, action: 'cancel' | 'retry' | 'hangup') {
		if (action === 'hangup') {
			const ok = await confirmModal({
				title: 'চলমান কল কেটে দেবেন?',
				message: `${cmd.phone} নম্বরের সাথে চলমান সিম কলটি অবিলম্বে কেটে দেওয়া হবে।`,
				confirmText: 'হ্যাঁ, কল কাটুন',
				variant: 'danger'
			});
			if (!ok) return;
		} else if (action === 'cancel') {
			const ok = await confirmModal({
				title: cmd.status === 'PENDING' ? 'কমান্ড বাতিল করবেন?' : 'কমান্ড বন্ধ করবেন?',
				message:
					cmd.status === 'PENDING'
						? `${cmd.phone} নম্বরের ${cmd.type === 'CALL' ? 'কল' : 'SMS'} আর পাঠানো হবে না।`
						: 'ফোন থেকে আপডেট আসছে না এমন কমান্ড বন্ধ করলে পরের কলগুলো কিউ থেকে বের হতে পারবে।',
				confirmText: 'হ্যাঁ, বন্ধ করুন',
				variant: 'warning'
			});
			if (!ok) return;
		}
		busyId = cmd.id;
		const res = await updateBridgeCommand(cmd.id, action);
		busyId = null;
		if (!res.ok) {
			toast.error(res.message);
			return;
		}
		toast.success(
			action === 'hangup'
				? 'কল কেটে দেওয়া হয়েছে'
				: action === 'cancel'
					? 'কমান্ড বন্ধ করা হয়েছে'
					: 'আবার কিউতে দেওয়া হয়েছে'
		);
		onChanged?.(res.command);
	}

	function simLabel(slot: number) {
		return slot === 1 ? 'SIM 2' : 'SIM 1';
	}
</script>

{#if commands.length === 0}
	<p class="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">{emptyText}</p>
{:else}
	<ul class="divide-y divide-slate-100">
		{#each commands as cmd (cmd.id)}
			<li class="py-3 first:pt-0 last:pb-0">
				<div class="flex items-start gap-2.5">
					<div
						class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg {cmd.type === 'CALL'
							? 'bg-emerald-50 text-emerald-600'
							: 'bg-sky-50 text-sky-600'}"
					>
						{#if cmd.type === 'CALL'}
							<PhoneCall class="h-4 w-4" />
						{:else}
							<MessageSquareText class="h-4 w-4" />
						{/if}
					</div>

					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
							<span class="font-mono text-xs font-bold text-slate-800">{cmd.phone}</span>
							<BridgeStatusBadge status={cmd.status} />
							{#if cmd.durationSec}
								<span class="text-[10.5px] font-semibold text-slate-500">⏱ {formatDuration(cmd.durationSec)}</span>
							{/if}
						</div>

						<p class="text-[10.5px] text-slate-400">
							{#key tick}{timeAgo(cmd.createdAt)}{/key} · {simLabel(cmd.simSlot)}
							{#if cmd.type === 'CALL' && cmd.voicePreset}· {cmd.voicePreset}{/if}
							{#if cmd.createdBy}· {cmd.createdBy}{/if}
						</p>

						{#if cmd.message}
							<p class="line-clamp-2 text-[11px] leading-relaxed text-slate-600">{cmd.message}</p>
						{/if}
						{#if cmd.error}
							<p class="text-[11px] font-medium text-rose-600">{cmd.error}</p>
						{/if}

						{#if cmd.recordingUrl}
							<div class="flex items-center gap-1.5 pt-1">
								<audio controls preload="none" src={cmd.recordingUrl} class="h-8 w-full max-w-xs"></audio>
								<a
									href="{cmd.recordingUrl}?download=1"
									class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
									title="রেকর্ডিং ডাউনলোড"
								>
									<Download class="h-3.5 w-3.5" />
								</a>
							</div>
						{/if}
					</div>

					<div class="flex shrink-0 items-center gap-1">
						{#if !isTerminalStatus(cmd.status)}
							{#if cmd.type === 'CALL' && (cmd.status === 'IN_CALL' || cmd.status === 'RINGING' || cmd.status === 'DIALING')}
								<button
									type="button"
									disabled={busyId === cmd.id}
									onclick={() => act(cmd, 'hangup')}
									class="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40 cursor-pointer transition-colors"
									title="কল কেটে দিন"
								>
									<PhoneOff class="h-4 w-4" />
								</button>
							{:else}
								<button
									type="button"
									disabled={busyId === cmd.id}
									onclick={() => act(cmd, 'cancel')}
									class="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
									title={cmd.status === 'PENDING' ? 'বাতিল করুন' : 'বন্ধ করুন'}
								>
									<XCircle class="h-4 w-4" />
								</button>
							{/if}
						{:else if cmd.status === 'FAILED' || cmd.type === 'CALL'}
							<button
								type="button"
								disabled={busyId === cmd.id}
								onclick={() => act(cmd, 'retry')}
								class="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-40 cursor-pointer"
								title={cmd.type === 'CALL' ? 'আবার কল দিন' : 'আবার পাঠান'}
							>
								<RotateCcw class="h-4 w-4" />
							</button>
						{/if}

						<button
							type="button"
							disabled={busyId === cmd.id}
							onclick={() => handleDelete(cmd)}
							class="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer transition-colors"
							title="মুছে ফেলুন"
						>
							<Trash2 class="h-4 w-4" />
						</button>
					</div>
				</div>
			</li>
		{/each}
	</ul>
{/if}
