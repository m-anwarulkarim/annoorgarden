<script lang="ts">
	import { onMount } from 'svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { Dialog, Button, Badge } from '#lib/components/ui';
	import { FlaskConical, Power, Settings, Clock, AlertTriangle, Loader2 } from 'lucide-svelte';

	interface Props {
		testEventCode?: string;
		testModeEnabledAt?: string | null;
	}

	let { testEventCode, testModeEnabledAt }: Props = $props();

	const SNOOZE_KEY = 'haqplus_pixel_test_mode_snooze_until';
	const SNOOZE_DURATION_MS = 30 * 60 * 1000; // 30 minutes
	const TEST_MODE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

	let open = $state(false);
	let isDisabling = $state(false);
	let isLocallyDisabled = $state(false);
	let nowMs = $state(Date.now());

	const isTestActive = $derived(Boolean(testEventCode?.trim()) && !isLocallyDisabled);

	const remainingLabel = $derived.by(() => {
		if (!testModeEnabledAt) return '২৪ ঘণ্টার মধ্যে অটো-অফ হবে';
		const startedAt = Date.parse(testModeEnabledAt);
		if (!Number.isFinite(startedAt)) return '২৪ ঘণ্টার মধ্যে অটো-অফ হবে';
		const remaining = Math.max(0, startedAt + TEST_MODE_TTL_MS - nowMs);
		if (remaining <= 0) return 'শীঘ্রই অটো-অফ হবে';
		const hours = Math.floor(remaining / (60 * 60 * 1000));
		const mins = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
		if (hours > 0) return `${hours} ঘণ্টা ${mins} মিনিট বাকি`;
		return `${Math.max(1, mins)} মিনিট বাকি`;
	});

	function shouldShowReminder(): boolean {
		if (!isTestActive) return false;
		// Don't pop up while the admin is already on the Facebook Pixel settings page
		if (page.url.pathname.startsWith('/admin/settings/facebook-pixel')) return false;
		try {
			const snoozeUntil = Number(localStorage.getItem(SNOOZE_KEY) || '0');
			if (Number.isFinite(snoozeUntil) && Date.now() < snoozeUntil) return false;
		} catch {}
		return true;
	}

	function handleSnooze() {
		try {
			localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DURATION_MS));
		} catch {}
		open = false;
	}

	function handleGoToSettings() {
		handleSnooze();
		goto('/admin/settings/facebook-pixel');
	}

	async function handleDisableTestMode() {
		if (isDisabling) return;
		isDisabling = true;
		try {
			const res = await fetch('/api/admin/pixel/disable-test-mode', { method: 'POST' });
			const result: any = await res.json().catch(() => ({}));
			if (res.ok && result.success) {
				isLocallyDisabled = true;
				open = false;
				try {
					localStorage.removeItem(SNOOZE_KEY);
				} catch {}
				toast.success(result.message || 'Meta Pixel টেস্ট মোড সফলভাবে বন্ধ করা হয়েছে!');
				await invalidateAll();
			} else {
				toast.error(result.message || 'টেস্ট মোড বন্ধ করা যায়নি। পিক্সেল সেটিংস থেকে চেষ্টা করুন।');
			}
		} catch {
			toast.error('নেটওয়ার্ক সমস্যার কারণে টেস্ট মোড বন্ধ করা যায়নি।');
		} finally {
			isDisabling = false;
		}
	}

	onMount(() => {
		// Show shortly after entering admin panel if test mode is active and not snoozed
		const initialTimer = setTimeout(() => {
			nowMs = Date.now();
			if (shouldShowReminder()) {
				open = true;
			}
		}, 900);

		// Re-check every minute so it pops up again after the 30-min snooze expires
		const interval = setInterval(() => {
			nowMs = Date.now();
			if (!open && shouldShowReminder()) {
				open = true;
			}
		}, 60_000);

		return () => {
			clearTimeout(initialTimer);
			clearInterval(interval);
		};
	});

	// If test mode is turned back on later in the same session, reset local flag
	$effect(() => {
		if (testEventCode && testModeEnabledAt) {
			isLocallyDisabled = false;
		}
	});
</script>

{#if isTestActive}
	<Dialog
		bind:open
		onclose={() => {
			if (!isLocallyDisabled) {
				handleSnooze();
			}
		}}
		class="sm:max-w-[440px] p-0 overflow-hidden rounded-3xl border-amber-200/90 shadow-2xl font-['Anek_Bangla',sans-serif]"
	>
			<!-- Top Warm Amber Header Banner -->
			<div class="relative bg-gradient-to-br from-amber-50 via-orange-50/70 to-white px-6 pt-6 pb-5 border-b border-amber-100">
				<div class="flex items-start gap-3.5 pr-6">
					<div class="relative shrink-0 w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-300/60 text-amber-700 flex items-center justify-center shadow-2xs">
						<FlaskConical class="w-6 h-6" />
						<span class="absolute -top-1 -right-1 flex h-3 w-3">
							<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
							<span class="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
						</span>
					</div>

					<div class="space-y-1.5 min-w-0">
						<Badge variant="outline" class="bg-amber-100/90 text-amber-800 border-amber-300/80 text-[10px] font-bold uppercase tracking-wider rounded-full px-2.5 py-0.5">
							সতর্কতা • Meta Pixel Test Mode
						</Badge>
						<div class="text-left space-y-1">
							<h2 class="text-base sm:text-lg font-black text-slate-900 leading-snug">
								আপনার পিক্সেল টেস্ট মোড চালু আছে!
							</h2>
							<p class="text-xs text-slate-600 leading-relaxed">
								টেস্ট মোড চালু থাকা অবস্থায় অর্ডার ও ইভেন্টগুলো লাইভ অ্যাড রিপোর্টের বদলে Meta-র Test Events ট্যাবে যাচ্ছে।
							</p>
						</div>
					</div>
				</div>
			</div>

			<!-- Body Details & Actions -->
			<div class="p-6 space-y-4 bg-white">
				<!-- Status Info Box -->
				<div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
					<div class="flex items-center justify-between gap-2 text-xs">
						<span class="text-slate-500 font-semibold flex items-center gap-1.5">
							<AlertTriangle class="w-3.5 h-3.5 text-amber-600 shrink-0" />
							সক্রিয় টেস্ট কোড
						</span>
						<span class="font-mono font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-0.5 rounded-lg text-[11px] shadow-2xs">
							{testEventCode}
						</span>
					</div>

					<div class="h-px bg-slate-200/70"></div>

					<div class="flex items-center justify-between gap-2 text-xs">
						<span class="text-slate-500 font-semibold flex items-center gap-1.5">
							<Clock class="w-3.5 h-3.5 text-slate-400 shrink-0" />
							অটো-অফ হতে বাকি
						</span>
						<span class="font-bold text-amber-700 text-[11px]">
							{remainingLabel}
						</span>
					</div>
				</div>

				<!-- Action Buttons -->
				<div class="space-y-2.5 pt-1">
					<Button
						type="button"
						onclick={handleDisableTestMode}
						disabled={isDisabling}
						class="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm gap-2 shadow-sm cursor-pointer"
					>
						{#if isDisabling}
							<Loader2 class="w-4 h-4 animate-spin" />
							<span>টেস্ট মোড বন্ধ হচ্ছে...</span>
						{:else}
							<Power class="w-4 h-4" />
							<span>এখনই টেস্ট মোড অফ করুন (লাইভ মোড)</span>
						{/if}
					</Button>

					<div class="grid grid-cols-2 gap-2">
						<Button
							type="button"
							variant="outline"
							onclick={handleGoToSettings}
							class="h-10 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold gap-1.5 cursor-pointer"
						>
							<Settings class="w-3.5 h-3.5" />
							<span>পিক্সেল সেটিংস</span>
						</Button>

						<Button
							type="button"
							variant="ghost"
							onclick={handleSnooze}
							class="h-10 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
						>
							ক্যানসেল (৩০ মি. পর)
						</Button>
					</div>
				</div>
			</div>
	</Dialog>
{/if}
