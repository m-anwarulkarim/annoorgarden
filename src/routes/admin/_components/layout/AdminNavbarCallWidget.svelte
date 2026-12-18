<script lang="ts">
	import { Badge } from '#lib/components/ui';
	import {
		adminCall,
		formatCallerPage,
		safeHttpUrl,
		formatCallDurationShort,
		formatCallTime
	} from '#lib/stores/admin-call.svelte';
	import type { AdminLiveCallStatus } from '#lib/modules/haqplus/config.server';
	import {
		Phone,
		PhoneIncoming,
		PhoneOutgoing,
		PhoneMissed,
		PhoneCall,
		Clock,
		BellRing,
		Settings,
		ExternalLink,
		AlertTriangle,
		Loader2,
		X
	} from 'lucide-svelte';

	interface Props {
		status?: AdminLiveCallStatus;
	}

	let { status = 'disabled' }: Props = $props();
	let isOpen = $state(false);
	let wrapperEl = $state<HTMLDivElement | null>(null);

	function handleWindowClick(e: MouseEvent) {
		if (!isOpen || !wrapperEl) return;
		if (!wrapperEl.contains(e.target as Node)) {
			isOpen = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isOpen) {
			isOpen = false;
		}
	}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleKeydown} />

{#if status === 'needs_secret'}
	<a
		href="/admin/settings/haqplus-ai"
		class="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-amber-300 bg-amber-50 flex items-center justify-center text-amber-700 hover:bg-amber-100 transition-colors shadow-2xs shrink-0"
		title="লাইভ কল সেটআপ বাকি — Tenant Secret Key (sk_...) বসান"
		aria-label="লাইভ কল সেটআপ বাকি"
	>
		<Phone class="w-4 h-4" />
		<span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white animate-pulse"></span>
	</a>
{:else if status === 'ready'}
	<div class="relative shrink-0" bind:this={wrapperEl}>
		<button
			type="button"
			onclick={() => (isOpen = !isOpen)}
			class="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full {adminCall.ringingCall || adminCall.activeCall || adminCall.outboundCall
				? 'bg-emerald-600 text-white border border-emerald-500 shadow-sm shadow-emerald-500/30'
				: 'border border-slate-200/90 bg-white text-slate-600 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/50'} flex items-center justify-center transition-all shadow-2xs cursor-pointer"
			title={adminCall.activeCall
				? `কল চলছে (${adminCall.formattedDuration}) • কল হিস্ট্রি দেখুন`
				: adminCall.outboundCall
				? 'কাস্টমারকে কল করা হচ্ছে...'
				: adminCall.ringingCall
				? 'ইনকামিং কল আসছে!'
				: adminCall.isOnline
				? 'লাইভ কল অনলাইন • কল হিস্ট্রি দেখুন'
				: 'লাইভ কল কানেক্ট হচ্ছে...'}
			aria-label="লাইভ কল সেন্টার"
			aria-expanded={isOpen}
		>
			{#if adminCall.ringingCall}
				<PhoneIncoming class="w-4 h-4 animate-bounce" />
			{:else if adminCall.outboundCall}
				<PhoneOutgoing class="w-4 h-4 animate-pulse" />
			{:else if adminCall.activeCall}
				<Phone class="w-4 h-4 animate-pulse" />
				<span class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white animate-ping"></span>
			{:else}
				<Phone class="w-4 h-4" />
				{#if adminCall.missedCount > 0}
					<span class="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center leading-none ring-2 ring-white">
						{adminCall.missedCount > 99 ? '99+' : adminCall.missedCount}
					</span>
				{:else}
					<span
						class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white {adminCall.isOnline
							? 'bg-emerald-500'
							: 'bg-slate-300'}"
					></span>
				{/if}
			{/if}
		</button>

		{#if isOpen}
			<div
				class="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2.5 w-[calc(100vw-1.5rem)] sm:w-96 max-h-[460px] flex flex-col rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden z-[9995] animate-in fade-in slide-in-from-top-2 duration-150 font-['Anek_Bangla',sans-serif]"
			>
				<!-- Header -->
				<div class="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
					<div class="flex items-center gap-2 min-w-0">
						<Phone class="w-4 h-4 text-emerald-400 shrink-0" />
						<span class="text-xs font-bold truncate">লাইভ কল সেন্টার</span>
						<span
							class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 {adminCall.isOnline
								? 'text-emerald-300 bg-emerald-500/20'
								: 'text-amber-300 bg-amber-500/20'}"
						>
							<span
								class="w-1.5 h-1.5 rounded-full {adminCall.isOnline
									? 'bg-emerald-400 animate-pulse'
									: 'bg-amber-400'}"
							></span>
							{adminCall.isOnline ? 'অনলাইন' : 'কানেক্টিং'}
						</span>
					</div>
					<div class="flex items-center gap-1 shrink-0">
						<a
							href="/admin/settings/haqplus-ai"
							onclick={() => (isOpen = false)}
							class="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
							title="লাইভ কল সেটিংস"
						>
							<Settings class="w-3.5 h-3.5" />
						</a>
						<button
							type="button"
							onclick={() => (isOpen = false)}
							class="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer transition"
							aria-label="বন্ধ করুন"
						>
							<X class="w-4 h-4" />
						</button>
					</div>
				</div>

				<!-- Desktop / Mobile Web Push Wakeup Banner -->
				{#if adminCall.notificationPermission === 'default' || (adminCall.webPushEnabled && !adminCall.isPushSubscribed && adminCall.notificationPermission === 'granted')}
					<div class="px-3.5 py-2.5 bg-indigo-50/90 border-b border-indigo-100 flex items-center justify-between gap-2">
						<div class="flex items-center gap-2 min-w-0">
							<BellRing class="w-3.5 h-3.5 text-indigo-600 shrink-0" />
							<span class="text-[11px] font-medium text-indigo-900 leading-snug">
								ব্রাউজার বন্ধ বা ফোন লক থাকলেও কল পেতে পুশ চালু করুন
							</span>
						</div>
						<button
							type="button"
							disabled={adminCall.isSubscribingPush}
							onclick={() =>
								adminCall.notificationPermission === 'granted'
									? adminCall.syncAdminPushSubscription()
									: adminCall.requestNotificationPermission()}
							class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-bold shrink-0 cursor-pointer transition"
						>
							{adminCall.isSubscribingPush ? '...' : 'চালু করুন'}
						</button>
					</div>
				{:else if adminCall.isPushSubscribed}
					<div class="px-3.5 py-1.5 bg-emerald-50/80 border-b border-emerald-100 flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-800">
						<BellRing class="w-3 h-3 text-emerald-600 shrink-0" />
						<span>ব্যাকগ্রাউন্ড ওয়েব পুশ সক্রিয় (ট্যাব বন্ধ থাকলেও কল আসবে)</span>
					</div>
				{:else if adminCall.notificationPermission === 'denied'}
					<div class="px-3.5 py-2 bg-amber-50 border-b border-amber-100 flex items-center gap-2 text-[11px] text-amber-800">
						<AlertTriangle class="w-3.5 h-3.5 shrink-0" />
						<span>ব্রাউজার নোটিফিকেশন ব্লক করা আছে (শুধু এই ট্যাবে রিং বাজবে)।</span>
					</div>
				{/if}

				<!-- Recent Calls List -->
				<div class="overflow-y-auto divide-y divide-slate-100 max-h-[340px]">
					{#if adminCall.recentCalls.length === 0}
						<div class="p-8 text-center space-y-1">
							<p class="text-xs font-bold text-slate-500">এখনো কোনো লাইভ কল আসেনি</p>
							<p class="text-[11px] text-slate-400">
								কাস্টমার ওয়েবসাইট থেকে কল করলে সাথে সাথে ন্যাভবারে ভেসে উঠবে।
							</p>
						</div>
					{:else}
						{#each adminCall.recentCalls as rec (rec.call_id)}
							{@const pageLabel = formatCallerPage(rec.caller_page_url)}
							{@const pageHref = safeHttpUrl(rec.caller_page_url)}
							{@const isReachable = Boolean(rec.visitor_online || rec.visitor_has_push)}
							{@const canCallback = Boolean(
								rec.visitor_id &&
									isReachable &&
									!adminCall.activeCall &&
									!adminCall.outboundCall &&
									!adminCall.ringingCall
							)}
							{@const isDialingThis = adminCall.callingVisitorId === rec.visitor_id && Boolean(rec.visitor_id)}
							<div class="px-4 py-3 hover:bg-slate-50/80 transition flex items-start justify-between gap-3">
								<div class="flex items-start gap-2.5 min-w-0">
									<div
										class="relative w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 {rec.status === 'missed'
											? 'bg-rose-50 text-rose-600'
											: rec.status === 'rejected'
											? 'bg-amber-50 text-amber-600'
											: 'bg-emerald-50 text-emerald-600'}"
									>
										{#if rec.status === 'missed'}
											<PhoneMissed class="w-4 h-4" />
										{:else if rec.direction === 'outbound'}
											<PhoneOutgoing class="w-4 h-4" />
										{:else}
											<Phone class="w-4 h-4" />
										{/if}
										{#if rec.visitor_online}
											<span
												class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
												title="কাস্টমার এখন ওয়েবসাইটে অনলাইনে আছেন"
											></span>
										{/if}
									</div>
									<div class="min-w-0 space-y-0.5">
										<div class="flex items-center gap-1.5 flex-wrap">
											<span class="text-xs font-bold text-slate-900 truncate">
												{rec.caller_name || 'ওয়েবসাইট ভিজিটর'}
											</span>
											{#if rec.direction === 'outbound'}
												<span class="text-[9.5px] font-bold text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0 rounded-md shrink-0">
													কলব্যাক
												</span>
											{/if}
											{#if rec.caller_orders_count > 0}
												<span class="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0 rounded-md shrink-0">
													{rec.caller_orders_count} অর্ডার
												</span>
											{/if}
										</div>
										<div class="text-[11px] font-mono text-slate-600">
											{#if rec.caller_phone}
												<a
													href="tel:{rec.caller_phone}"
													class="hover:text-emerald-700 underline-offset-2 hover:underline"
												>
													{rec.caller_phone}
												</a>
											{:else}
												<span class="text-slate-400">নম্বর দেওয়া হয়নি</span>
											{/if}
										</div>
										{#if pageLabel && pageHref}
											<a
												href={pageHref}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-indigo-600 truncate max-w-[190px]"
												title={pageHref}
											>
												<ExternalLink class="w-2.5 h-2.5 shrink-0" />
												<span class="truncate">{pageLabel}</span>
											</a>
										{/if}
									</div>
								</div>

								<div class="text-right shrink-0 flex flex-col items-end gap-1">
									<div class="flex items-center gap-1.5">
										{#if isReachable && rec.visitor_id}
											<button
												type="button"
												disabled={!canCallback || isDialingThis}
												onclick={() => {
													isOpen = false;
													adminCall.startCallback(rec);
												}}
												class="inline-flex items-center gap-1 h-6 px-2 rounded-lg {rec.visitor_online
													? 'bg-emerald-600 hover:bg-emerald-700'
													: 'bg-indigo-600 hover:bg-indigo-700'} disabled:opacity-50 text-white text-[10.5px] font-bold shadow-2xs cursor-pointer transition"
												title={rec.visitor_online
													? 'কাস্টমার এখন ওয়েবসাইটে আছেন — সরাসরি ফ্রি কল দিন'
													: 'কাস্টমারের ফোনে Web Push দিয়ে কল পাঠান'}
											>
												{#if isDialingThis}
													<Loader2 class="w-3 h-3 animate-spin" />
												{:else}
													<PhoneCall class="w-3 h-3" />
												{/if}
												<span>{rec.visitor_online ? 'কল দিন' : 'পুশ কল'}</span>
											</button>
										{/if}
										<Badge
											variant="outline"
											class="text-[10px] font-bold px-1.5 py-0 {rec.status === 'missed'
												? 'bg-rose-50 text-rose-700 border-rose-200'
												: rec.status === 'rejected'
												? 'bg-amber-50 text-amber-700 border-amber-200'
												: rec.status === 'active'
												? 'bg-emerald-100 text-emerald-800 border-emerald-300'
												: 'bg-slate-50 text-slate-700 border-slate-200'}"
										>
											{rec.status === 'missed'
												? 'মিসড'
												: rec.status === 'rejected'
												? 'রিজেক্টেড'
												: rec.status === 'active'
												? 'চলছে'
												: rec.status === 'ringing' || rec.status === 'calling'
												? 'রিং হচ্ছে'
												: formatCallDurationShort(rec.duration_sec)}
										</Badge>
									</div>
									<div class="text-[10px] text-slate-400 flex items-center justify-end gap-1.5">
										{#if rec.visitor_id}
											<span
												class={rec.visitor_online
													? 'text-emerald-600 font-bold'
													: rec.visitor_has_push
													? 'text-indigo-600 font-bold'
													: 'text-slate-400'}
											>
												{rec.visitor_online
													? '● অনলাইন'
													: rec.visitor_has_push
													? '🔔 পুশ সক্রিয়'
													: 'অফলাইন'}
											</span>
											<span>•</span>
										{/if}
										<span class="inline-flex items-center gap-0.5">
											<Clock class="w-2.5 h-2.5" />
											{formatCallTime(rec.created_at)}
										</span>
									</div>
								</div>
							</div>
						{/each}
					{/if}
				</div>
			</div>
		{/if}
	</div>
{/if}
