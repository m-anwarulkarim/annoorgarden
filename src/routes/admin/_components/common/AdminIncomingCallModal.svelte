<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Button, Badge } from '#lib/components/ui';
	import { adminCall, formatCallerPage, safeHttpUrl } from '#lib/stores/admin-call.svelte';
	import {
		PhoneIncoming,
		PhoneOutgoing,
		PhoneOff,
		Mic,
		MicOff,
		Volume2,
		Loader2,
		ExternalLink
	} from 'lucide-svelte';

	interface Props {
		enabled?: boolean;
	}

	let { enabled = false }: Props = $props();
	let audioContainer = $state<HTMLDivElement | null>(null);

	$effect(() => {
		adminCall.setAudioContainer(audioContainer);
	});

	$effect(() => {
		adminCall.start(enabled);
	});

	onDestroy(() => {
		adminCall.stop();
	});
</script>

<div bind:this={audioContainer} class="hidden" aria-hidden="true"></div>

{#if enabled}
	<!-- 1. TOP NAVBAR FLOATING INCOMING CALL DOCK -->
	{#if adminCall.ringingCall && !adminCall.activeCall}
		{@const pageLabel = formatCallerPage(adminCall.ringingCall.caller_page_url)}
		{@const pageHref = safeHttpUrl(adminCall.ringingCall.caller_page_url)}
		<div
			role="alertdialog"
			aria-label="ইনকামিং লাইভ কল"
			class="fixed top-[68px] md:top-[84px] right-3 md:right-8 z-[9998] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-slate-950 text-white border-2 border-emerald-400/90 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-3 duration-200 font-['Anek_Bangla',sans-serif]"
		>
			<div class="flex items-center gap-3 min-w-0">
				<div class="relative w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
					<span class="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60"></span>
					<PhoneIncoming class="w-5 h-5 relative z-10" />
				</div>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<span class="text-xs sm:text-sm font-black truncate">
							{adminCall.ringingCall.caller_name || 'ওয়েবসাইট ভিজিটর'}
						</span>
						<Badge
							variant="outline"
							class="bg-emerald-500/20 border-emerald-400/40 text-emerald-200 text-[10px] font-bold px-1.5 py-0 shrink-0"
						>
							ইনকামিং কল
						</Badge>
					</div>
					<div class="flex items-center gap-2 text-[11px] text-slate-300 truncate">
						<span class="font-mono">
							{adminCall.ringingCall.caller_phone || 'নম্বর দেওয়া হয়নি'}{adminCall.ringingCall.caller_orders_count > 0
								? ` • ${adminCall.ringingCall.caller_orders_count} অর্ডার`
								: ''}
						</span>
						{#if pageLabel && pageHref}
							<a
								href={pageHref}
								target="_blank"
								rel="noopener noreferrer"
								class="hidden sm:inline-flex items-center gap-0.5 text-emerald-300 hover:underline truncate"
								title={pageHref}
							>
								<ExternalLink class="w-2.5 h-2.5 shrink-0" />
								<span class="truncate max-w-[140px]">{pageLabel}</span>
							</a>
						{/if}
					</div>
				</div>
			</div>

			<div class="flex items-center gap-2 shrink-0">
				<Button
					type="button"
					onclick={() => adminCall.acceptRingingCall()}
					disabled={adminCall.isAccepting}
					class="h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm"
				>
					{#if adminCall.isAccepting}
						<Loader2 class="w-4 h-4 animate-spin" />
					{:else}
						<PhoneIncoming class="w-4 h-4" />
					{/if}
					<span>রিসিভ</span>
				</Button>
				<Button
					type="button"
					onclick={() => adminCall.rejectRingingCall()}
					class="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1 cursor-pointer"
				>
					<PhoneOff class="w-4 h-4" />
					<span class="hidden sm:inline">কাটুন</span>
				</Button>
			</div>
		</div>
	{/if}

	<!-- 1.5 OUTBOUND CALLBACK RINGING DOCK -->
	{#if adminCall.outboundCall && !adminCall.activeCall}
		<div
			class="fixed top-[68px] md:top-[84px] right-3 md:right-8 z-[9998] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-slate-950 text-white border-2 border-teal-400/80 shadow-2xl px-4 py-3 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-3 duration-200 font-['Anek_Bangla',sans-serif]"
		>
			<div class="flex items-center gap-3 min-w-0">
				<div class="relative w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
					<span class="absolute inset-0 rounded-full bg-teal-400 animate-ping opacity-55"></span>
					<PhoneOutgoing class="w-5 h-5 relative z-10" />
				</div>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<span class="text-xs sm:text-sm font-black truncate">
							{adminCall.outboundCall.caller_name}
						</span>
						<Badge
							variant="outline"
							class="bg-teal-500/20 border-teal-400/40 text-teal-200 text-[10px] font-bold px-1.5 py-0 shrink-0"
						>
							{adminCall.outboundCall.status === 'ringing' ? 'রিং হচ্ছে...' : 'কল যাচ্ছে...'}
						</Badge>
					</div>
					<div class="text-[11px] text-slate-300 truncate">
						{adminCall.outboundCall.status === 'ringing'
							? 'কাস্টমারের ওয়েবসাইটে রিং বাজছে...'
							: 'কাস্টমারের ব্রাউজারে কল পাঠানো হচ্ছে...'}
					</div>
				</div>
			</div>

			<Button
				type="button"
				onclick={() => adminCall.cancelOutboundCall()}
				class="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1 cursor-pointer shrink-0"
			>
				<PhoneOff class="w-4 h-4" />
				<span>বাতিল</span>
			</Button>
		</div>
	{/if}

	<!-- 2. TOP NAVBAR FLOATING ACTIVE CALL BAR -->
	{#if adminCall.activeCall}
		{@const activePageLabel = formatCallerPage(adminCall.activeCall.caller_page_url)}
		{@const activePageHref = safeHttpUrl(adminCall.activeCall.caller_page_url)}
		<div
			class="fixed top-[68px] md:top-[84px] right-3 md:right-8 z-[9998] w-[calc(100%-1.5rem)] max-w-md rounded-2xl bg-emerald-950 text-white border border-emerald-400/50 shadow-2xl px-4 py-2.5 flex items-center justify-between gap-3 font-['Anek_Bangla',sans-serif]"
		>
			<div class="flex items-center gap-2.5 min-w-0">
				<div class="w-8 h-8 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center shrink-0">
					<Volume2 class="w-4 h-4 animate-pulse" />
				</div>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<span class="text-xs font-bold truncate">{adminCall.activeCall.caller_name}</span>
						{#if activePageLabel && activePageHref}
							<a
								href={activePageHref}
								target="_blank"
								rel="noopener noreferrer"
								class="hidden sm:inline-flex items-center gap-0.5 text-[10px] text-emerald-300/90 hover:underline truncate"
								title={activePageHref}
							>
								<ExternalLink class="w-2.5 h-2.5 shrink-0" />
								<span class="truncate max-w-[140px]">{activePageLabel}</span>
							</a>
						{/if}
					</div>
					<div class="text-[11px] font-mono text-emerald-300 font-bold truncate">
						{adminCall.formattedDuration}{adminCall.activeCall.caller_phone
							? ` • ${adminCall.activeCall.caller_phone}`
							: ''}
					</div>
				</div>
			</div>

			<div class="flex items-center gap-1.5 shrink-0">
				<button
					type="button"
					onclick={() => adminCall.toggleMute()}
					aria-label={adminCall.isMuted ? 'আনমিউট' : 'মিউট'}
					class="h-8 px-2.5 rounded-xl flex items-center gap-1 text-xs font-bold transition cursor-pointer {adminCall.isMuted
						? 'bg-amber-400 text-slate-950'
						: 'bg-white/10 hover:bg-white/20 text-white'}"
				>
					{#if adminCall.isMuted}
						<MicOff class="w-3.5 h-3.5" />
						<span class="hidden sm:inline">আনমিউট</span>
					{:else}
						<Mic class="w-3.5 h-3.5" />
						<span class="hidden sm:inline">মিউট</span>
					{/if}
				</button>
				<button
					type="button"
					onclick={() => adminCall.endActiveCall()}
					aria-label="কল কাটুন"
					class="h-8 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer"
				>
					<PhoneOff class="w-3.5 h-3.5" />
					<span>কাটুন</span>
				</button>
			</div>
		</div>
	{/if}
{/if}
