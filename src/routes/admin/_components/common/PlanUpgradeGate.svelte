<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Lock, Crown, CheckCircle2, RefreshCw, Sparkles, CreditCard } from 'lucide-svelte';
	import { Card, Button, Input, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { ADMIN_MENU_LIST } from '#lib/constants/admin-permissions';
	import type { StoreLicenseState } from '#lib/server/license-client.server';

	interface Props {
		license: StoreLicenseState;
		lockedMenuId?: string | null;
		reason: 'expired' | 'menu_locked';
	}

	let { license, lockedMenuId = null, reason }: Props = $props();

	const lockedMenu = $derived(
		lockedMenuId ? ADMIN_MENU_LIST.find((m) => m.id === lockedMenuId) : null
	);

	const defaultTargetPlan = $derived.by(() => {
		const plans = license.paidPlans || [];
		if (reason === 'menu_locked' && lockedMenuId) {
			const unlockingPlan = plans.find(
				(p) => p.allowedMenus.includes('*') || p.allowedMenus.includes(lockedMenuId)
			);
			if (unlockingPlan) return unlockingPlan.id;
		}
		return license.planId || plans[1]?.id || plans[0]?.id || 'business';
	});

	let selectedPlanId = $state('');
	let durationMonths = $state(1);
	let paymentMethod = $state('bKash');
	let senderPhone = $state('');
	let transactionId = $state('');
	let isSubmitting = $state(false);
	let isChecking = $state(false);

	$effect(() => {
		if (!selectedPlanId && defaultTargetPlan) {
			selectedPlanId = defaultTargetPlan;
		}
	});

	const selectedPlan = $derived(
		(license.paidPlans || []).find((p) => p.id === selectedPlanId) || null
	);

	const payableTotal = $derived(
		(selectedPlan?.monthlyPrice ?? license.monthlyFee ?? 1290) * durationMonths
	);

	async function handleSubmitPayment(e: SubmitEvent) {
		e.preventDefault();
		if (!senderPhone.trim() || !transactionId.trim()) {
			toast.error('অনুগ্রহ করে বিকাশ/নগদ নম্বর এবং Transaction ID লিখুন।');
			return;
		}
		isSubmitting = true;
		try {
			const res = await fetch('/api/admin/license/renew', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					storeName: license.storeName,
					requestedPlanId: selectedPlan?.id || selectedPlanId,
					requestedPlanName: selectedPlan?.name || license.planName,
					durationMonths,
					amountBdt: payableTotal,
					paymentMethod,
					senderPhone: senderPhone.trim(),
					transactionId: transactionId.trim()
				})
			});
			const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
			if (!res.ok || !data?.ok) {
				toast.error(data?.message || 'রিকোয়েস্ট পাঠানো যায়নি।');
				return;
			}
			toast.success(data.message || 'রিনিউয়াল রিকোয়েস্ট জমা হয়েছে!');
			transactionId = '';
		} finally {
			isSubmitting = false;
		}
	}

	async function handleRefreshStatus() {
		isChecking = true;
		try {
			await fetch('/api/admin/license/renew', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'refresh' })
			});
			await invalidateAll();
			toast.success('লাইসেন্স স্ট্যাটাস রিফ্রেশ করা হয়েছে!');
		} finally {
			isChecking = false;
		}
	}
</script>

<div class="max-w-5xl mx-auto py-4 space-y-6 font-['Anek_Bangla',sans-serif]">
	<!-- Hero Lock / Upgrade Banner -->
	<div class="rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 text-white p-6 sm:p-8 shadow-xl border border-indigo-500/20 flex flex-col md:flex-row md:items-center justify-between gap-5">
		<div class="flex items-start gap-4">
			<div class="w-14 h-14 rounded-2xl bg-amber-400 text-amber-950 flex items-center justify-center shadow-lg shrink-0">
				{#if reason === 'expired'}
					<Crown class="w-7 h-7 fill-current" />
				{:else}
					<Lock class="w-7 h-7" />
				{/if}
			</div>
			<div class="space-y-1.5">
				<Badge class="bg-amber-400/20 text-amber-300 border-amber-400/40 text-[11px] font-bold">
					{reason === 'expired' ? 'সাবস্ক্রিপশন রিনিউয়াল প্রয়োজন' : `বর্তমান প্ল্যান: ${license.planName}`}
				</Badge>
				<h1 class="text-xl sm:text-2xl font-black tracking-tight">
					{#if reason === 'expired'}
						আপনার স্টোরের সাবস্ক্রিপশন মেয়াদ শেষ হয়েছে
					{:else}
						“{lockedMenu?.name || 'প্রিমিয়াম মেনু'}” আনলক করতে প্ল্যান আপগ্রেড করুন
					{/if}
				</h1>
				<p class="text-xs sm:text-sm text-indigo-200 max-w-2xl leading-relaxed">
					{#if reason === 'expired'}
						চিন্তার কিছু নেই — আপনার কাস্টমার স্টোরফ্রন্ট সুরক্ষিত আছে। নিচে আপনার পছন্দের মেয়াদ সিলেক্ট করে বিকাশ/নগদ পেমেন্ট সাবমিট করলেই অ্যাডমিন প্যানেল সাথে সাথে আনলক হয়ে যাবে।
					{:else}
						{lockedMenu?.desc || 'এই প্রিমিয়াম ফিচারটি আপনার ব্যবসার সেলস ও অটোমেশন কয়েকগুণ বাড়িয়ে দেবে।'} নিচের যেকোনো আনলকড পেইড প্ল্যানে আপগ্রেড করলেই এই মেনুতে সম্পূর্ণ কাজ করতে পারবেন।
					{/if}
				</p>
			</div>
		</div>

		<Button
			type="button"
			variant="outline"
			onclick={handleRefreshStatus}
			disabled={isChecking}
			class="rounded-2xl bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold cursor-pointer shrink-0"
		>
			<RefreshCw class="w-3.5 h-3.5 mr-1.5 {isChecking ? 'animate-spin' : ''}" />
			স্ট্যাটাস রিফ্রেশ করুন
		</Button>
	</div>

	<!-- Paid Plan Tier Comparison Cards -->
	{#if license.paidPlans?.length > 0}
		<div class="space-y-2.5">
			<h2 class="text-sm font-black text-slate-900">আপনার পছন্দের পেইড প্ল্যান নির্বাচন করুন:</h2>
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				{#each license.paidPlans as plan (plan.id)}
					{@const unlocksThisMenu =
						!lockedMenuId || plan.allowedMenus.includes('*') || plan.allowedMenus.includes(lockedMenuId)}
					{@const isSelected = selectedPlanId === plan.id}
					<button
						type="button"
						onclick={() => (selectedPlanId = plan.id)}
						class="text-left p-5 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 cursor-pointer {isSelected
							? 'border-[#5845eb] bg-indigo-50/40 shadow-md'
							: 'border-slate-200 bg-white hover:border-indigo-200'}"
					>
						<div class="space-y-2">
							<div class="flex items-center justify-between gap-2">
								<Badge class={isSelected ? 'bg-[#5845eb] text-white text-[10px]' : 'bg-slate-100 text-slate-700 text-[10px]'}>
									{plan.badge || 'প্যাকেজ'}
								</Badge>
								{#if reason === 'menu_locked'}
									{#if unlocksThisMenu}
										<span class="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
											✓ এই মেনু আনলক হবে
										</span>
									{:else}
										<span class="text-[10px] font-bold text-slate-400">বেসিক টিয়ার</span>
									{/if}
								{/if}
							</div>

							<h3 class="text-lg font-black text-slate-900">{plan.name}</h3>
							<div class="text-2xl font-black text-[#5845eb]">
								৳{plan.monthlyPrice.toLocaleString()} <span class="text-xs font-semibold text-slate-500">/ মাস</span>
							</div>
							<p class="text-xs text-slate-600">{plan.description}</p>

							{#if plan.featuresBullets?.length}
								<ul class="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
									{#each plan.featuresBullets as b}
										<li class="flex items-start gap-1.5">
											<CheckCircle2 class="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
											<span>{b}</span>
										</li>
									{/each}
								</ul>
							{/if}
						</div>

						<div class="w-full py-2 rounded-xl text-center text-xs font-black {isSelected ? 'bg-[#5845eb] text-white' : 'bg-slate-100 text-slate-700'}">
							{isSelected ? '✓ নির্বাচিত প্ল্যান' : 'এই প্ল্যান বেছে নিন'}
						</div>
					</button>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Instant bKash / Nagad Upgrade & Renewal Form -->
	<Card class="p-5 sm:p-6 rounded-3xl border border-slate-200/90 bg-white shadow-xs space-y-4">
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
			<div class="flex items-center gap-2.5">
				<div class="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
					<CreditCard class="w-5 h-5" />
				</div>
				<div>
					<h3 class="text-sm sm:text-base font-black text-slate-900">১-মিনিটে বিকাশ / নগদ পেমেন্ট ও অ্যাক্টিভেশন</h3>
					<p class="text-xs text-slate-500">{license.payment?.paymentInstructions}</p>
				</div>
			</div>

			<div class="px-4 py-2 rounded-2xl bg-indigo-50 border border-indigo-200 text-right shrink-0">
				<div class="text-[10px] font-bold text-slate-500">সর্বমোট প্রদেয় ({durationMonths} মাস)</div>
				<div class="text-xl font-black text-[#5845eb]">৳{payableTotal.toLocaleString()}</div>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs">
			<div><span class="font-bold text-slate-600">বিকাশ (bKash):</span> <b class="font-mono text-slate-900">{license.payment?.bkashNumber}</b></div>
			<div><span class="font-bold text-slate-600">নগদ (Nagad):</span> <b class="font-mono text-slate-900">{license.payment?.nagadNumber}</b></div>
			{#if license.payment?.rocketNumber}
				<div><span class="font-bold text-slate-600">রকেট / ব্যাংক:</span> <b class="font-mono text-slate-900">{license.payment.rocketNumber}</b></div>
			{/if}
			{#if license.payment?.supportWhatsapp}
				<div><span class="font-bold text-slate-600">হেল্পলাইন / WhatsApp:</span> <b class="font-mono text-slate-900">{license.payment.supportWhatsapp}</b></div>
			{/if}
		</div>

		<form onsubmit={handleSubmitPayment} class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
			<div class="space-y-1">
				<label class="text-xs font-bold text-slate-700" for="ug-dur">মেয়াদ নির্বাচন</label>
				<select id="ug-dur" bind:value={durationMonths} class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold">
					<option value={1}>১ মাস</option>
					<option value={2}>২ মাস</option>
					<option value={3}>৩ মাস</option>
					<option value={6}>৬ মাস</option>
					<option value={12}>১ বছর (১২ মাস)</option>
				</select>
			</div>

			<div class="space-y-1">
				<label class="text-xs font-bold text-slate-700" for="ug-method">পেমেন্ট মাধ্যম</label>
				<select id="ug-method" bind:value={paymentMethod} class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold">
					<option value="bKash">বিকাশ (bKash)</option>
					<option value="Nagad">নগদ (Nagad)</option>
					<option value="Rocket">রকেট / ব্যাংক</option>
				</select>
			</div>

			<div class="space-y-1">
				<label class="text-xs font-bold text-slate-700" for="ug-sender">প্রেরক মোবাইল নম্বর *</label>
				<Input id="ug-sender" bind:value={senderPhone} placeholder="017XXXXXXXX" class="h-10 text-xs font-mono" required />
			</div>

			<div class="space-y-1">
				<label class="text-xs font-bold text-slate-700" for="ug-trx">Transaction ID (TrxID) *</label>
				<Input id="ug-trx" bind:value={transactionId} placeholder="যেমন: BGH78K9L2P" class="h-10 text-xs font-mono uppercase" required />
			</div>

			<div class="sm:col-span-4 flex justify-end pt-1">
				<Button
					type="submit"
					disabled={isSubmitting}
					class="h-10 px-6 rounded-2xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-black shadow-md cursor-pointer"
				>
					<Sparkles class="w-4 h-4 mr-1.5" />
					{isSubmitting ? 'সাবমিট হচ্ছে...' : `পেমেন্ট জমা দিয়ে প্ল্যান অ্যাক্টিভ করুন (৳${payableTotal.toLocaleString()})`}
				</Button>
			</div>
		</form>
	</Card>
</div>
