<script lang="ts">
	import { page } from '$app/state';
	import { Dialog, Button, Input, Badge } from '#lib/components/ui';
	import { Crown, CheckCircle2, Sparkles } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import type { StoreLicenseState } from '#lib/server/license-client.server';

	interface Props {
		open?: boolean;
	}

	let { open = $bindable(false) }: Props = $props();

	const license = $derived((page.data?.storeLicense || null) as StoreLicenseState | null);
	let selectedPlanId = $state('');
	let durationMonths = $state(1);
	let paymentMethod = $state('bKash');
	let senderPhone = $state('');
	let transactionId = $state('');
	let isSubmitting = $state(false);

	$effect(() => {
		if (open && license && !selectedPlanId) {
			selectedPlanId = license.planId || license.paidPlans?.[0]?.id || 'business';
		}
	});

	const selectedPlan = $derived(
		license?.paidPlans?.find((p) => p.id === selectedPlanId) || null
	);
	const payableTotal = $derived(
		(selectedPlan?.monthlyPrice ?? license?.monthlyFee ?? 1290) * durationMonths
	);

	async function submitRenewal(e: SubmitEvent) {
		e.preventDefault();
		if (!senderPhone.trim() || !transactionId.trim()) {
			toast.error('বিকাশ/নগদ নম্বর এবং Transaction ID লিখুন।');
			return;
		}
		isSubmitting = true;
		try {
			const res = await fetch('/api/admin/license/renew', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					storeName: license?.storeName || page.data?.websiteInfo?.websiteName || 'Store',
					requestedPlanId: selectedPlan?.id || selectedPlanId,
					requestedPlanName: selectedPlan?.name || license?.planName || 'Business Plan',
					durationMonths,
					amountBdt: payableTotal,
					paymentMethod,
					senderPhone: senderPhone.trim(),
					transactionId: transactionId.trim()
				})
			});
			const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
			if (!res.ok || !data?.ok) {
				toast.error(data?.message || 'সাবমিট করতে সমস্যা হয়েছে।');
				return;
			}
			toast.success(data.message || 'রিনিউয়াল রিকোয়েস্ট জমা হয়েছে!');
			transactionId = '';
			open = false;
		} finally {
			isSubmitting = false;
		}
	}
</script>

<Dialog bind:open title="সাবস্ক্রিপশন প্ল্যান রিনিউ ও আপগ্রেড">
	<div class="space-y-4 py-1 max-h-[78vh] overflow-y-auto pr-1 font-['Anek_Bangla',sans-serif]">
		<!-- Current Plan Banner -->
		<div class="p-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-amber-950 shadow-sm flex items-center justify-between gap-3">
			<div class="flex items-center gap-3">
				<div class="w-11 h-11 rounded-xl bg-amber-600/25 border border-amber-300 flex items-center justify-center shrink-0">
					<Crown class="w-5 h-5 fill-current text-amber-950" />
				</div>
				<div>
					<h3 class="font-black text-base leading-tight">{license?.planName || 'Active Plan'}</h3>
					<p class="text-xs font-semibold text-amber-900">
						{license?.isMotherHq ? 'Mother HQ Master Control (Unlimited)' : 'ক্লাউডফ্লেয়ার এজ হোস্টিং ও স্মার্ট ই-কমার্স স্যুট'}
					</p>
				</div>
			</div>
			<div class="text-right shrink-0">
				<div class="text-[10px] font-bold uppercase text-amber-900">মেয়াদ</div>
				<div class="text-lg font-black {license?.isExpired ? 'text-rose-700' : 'text-amber-950'}">
					{#if license?.isMotherHq}
						আজন্ম সচল
					{:else if license?.isExpired}
						মেয়াদ শেষ!
					{:else}
						{license?.daysLeft ?? 30} দিন বাকি
					{/if}
				</div>
			</div>
		</div>

		{#if license?.isMotherHq}
			<div class="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-slate-800 space-y-2">
				<p class="font-bold">👑 এটি আপনার মাদার ই-কমার্স ড্যাশবোর্ড।</p>
				<p>অন্যান্য সব ক্লায়েন্ট ওয়েবসাইটের প্ল্যান, মেয়াদ ও মেনু লক নিয়ন্ত্রণ করতে বাম সাইডবারের <b>Mother HQ</b> মেনুতে যান।</p>
				<Button href="/admin/hq" onclick={() => (open = false)} class="mt-1 rounded-xl bg-[#5845eb] text-white text-xs font-bold">
					Mother HQ কন্ট্রোল সেন্টার খুলুন
				</Button>
			</div>
		{:else}
			<!-- Plan Selection Pills -->
			{#if license?.paidPlans?.length}
				<div class="space-y-1.5">
					<span class="text-xs font-black text-slate-800">প্ল্যান নির্বাচন করুন (রিনিউ বা আপগ্রেড):</span>
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
						{#each license.paidPlans as p (p.id)}
							<button
								type="button"
								onclick={() => (selectedPlanId = p.id)}
								class="p-3 rounded-2xl border text-left transition-all cursor-pointer {selectedPlanId === p.id
									? 'border-[#5845eb] bg-indigo-50/60'
									: 'border-slate-200 bg-white hover:border-indigo-200'}"
							>
								<div class="text-xs font-black text-slate-900">{p.name}</div>
								<div class="text-sm font-black text-[#5845eb] mt-0.5">৳{p.monthlyPrice}/মাস</div>
								<div class="text-[10px] text-slate-500 mt-0.5">{p.badge}</div>
							</button>
						{/each}
					</div>
				</div>
			{/if}

			{#if selectedPlan?.featuresBullets?.length}
				<div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs text-slate-700">
					{#each selectedPlan.featuresBullets as b}
						<div class="flex items-center gap-1.5">
							<CheckCircle2 class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
							<span>{b}</span>
						</div>
					{/each}
				</div>
			{/if}

			<!-- Payment Numbers -->
			<div class="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs space-y-1">
				<div>বিকাশ: <b class="font-mono">{license?.payment?.bkashNumber}</b></div>
				<div>নগদ: <b class="font-mono">{license?.payment?.nagadNumber}</b></div>
				<p class="text-[11px] text-slate-600 pt-0.5">{license?.payment?.paymentInstructions}</p>
			</div>

			<!-- Submit Form -->
			<form onsubmit={submitRenewal} class="space-y-3">
				<div class="grid grid-cols-2 gap-2.5">
					<div class="space-y-1">
						<label class="text-xs font-bold text-slate-700" for="pm-dur">মেয়াদ</label>
						<select id="pm-dur" bind:value={durationMonths} class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
							<option value={1}>১ মাস</option>
							<option value={2}>২ মাস</option>
							<option value={6}>৬ মাস</option>
							<option value={12}>১ বছর</option>
						</select>
					</div>
					<div class="space-y-1">
						<label class="text-xs font-bold text-slate-700" for="pm-meth">মাধ্যম</label>
						<select id="pm-meth" bind:value={paymentMethod} class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold">
							<option value="bKash">বিকাশ (bKash)</option>
							<option value="Nagad">নগদ (Nagad)</option>
							<option value="Rocket">রকেট / ব্যাংক</option>
						</select>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
					<Input bind:value={senderPhone} placeholder="প্রেরক বিকাশ/নগদ নম্বর *" class="h-9 text-xs font-mono" required />
					<Input bind:value={transactionId} placeholder="Transaction ID (TrxID) *" class="h-9 text-xs font-mono uppercase" required />
				</div>

				<div class="flex items-center justify-between pt-2">
					<span class="text-xs font-black text-slate-800">মোট প্রদেয়: <span class="text-[#5845eb] text-sm">৳{payableTotal.toLocaleString()}</span></span>
					<div class="flex gap-2">
						<Button type="button" variant="outline" size="sm" onclick={() => (open = false)} class="rounded-xl text-xs">বন্ধ করুন</Button>
						<Button type="submit" size="sm" disabled={isSubmitting} class="rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-bold cursor-pointer">
							<Sparkles class="w-3.5 h-3.5 mr-1" /> {isSubmitting ? 'পাঠানো হচ্ছে...' : 'রিনিউ সাবমিট করুন'}
						</Button>
					</div>
				</div>
			</form>
		{/if}
	</div>
</Dialog>
