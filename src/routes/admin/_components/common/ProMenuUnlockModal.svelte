<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Lock, Sparkles, Crown, CreditCard, RefreshCw, CheckCircle2 } from 'lucide-svelte';
	import { Dialog, Button, Input, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { ADMIN_MENU_LIST } from '#lib/constants/admin-permissions';
	import type { StoreLicenseState } from '#lib/server/license-client.server';

	interface Props {
		open: boolean;
		license: StoreLicenseState;
		lockedMenuId: string | null;
	}

	let { open = $bindable(false), license, lockedMenuId = null }: Props = $props();

	const lockedMenu = $derived(
		lockedMenuId ? ADMIN_MENU_LIST.find((m) => m.id === lockedMenuId) || null : null
	);

	const addonPrice = $derived(
		lockedMenuId && license?.menuPrices ? Number(license.menuPrices[lockedMenuId] || 0) : 0
	);

	const hasAddonPrice = $derived(addonPrice > 0);

	const defaultTargetPlan = $derived.by(() => {
		const plans = license?.paidPlans || [];
		if (lockedMenuId) {
			const unlockingPlan = plans.find(
				(p) => p.allowedMenus.includes('*') || p.allowedMenus.includes(lockedMenuId)
			);
			if (unlockingPlan) return unlockingPlan.id;
		}
		return plans[1]?.id || plans[0]?.id || 'business';
	});

	let purchaseMode = $state<'menu_addon' | 'plan'>('menu_addon');
	let selectedPlanId = $state('');
	let durationMonths = $state(1);
	let paymentMethod = $state('bKash');
	let senderPhone = $state('');
	let transactionId = $state('');
	let isSubmitting = $state(false);
	let isRefreshing = $state(false);
	let submittedSuccess = $state(false);

	$effect(() => {
		if (open) {
			purchaseMode = hasAddonPrice ? 'menu_addon' : 'plan';
			if (!selectedPlanId && defaultTargetPlan) {
				selectedPlanId = defaultTargetPlan;
			}
			submittedSuccess = false;
		}
	});

	const selectedPlan = $derived(
		(license?.paidPlans || []).find((p) => p.id === selectedPlanId) || null
	);

	const payableTotal = $derived(
		purchaseMode === 'menu_addon' && hasAddonPrice
			? addonPrice
			: (selectedPlan?.monthlyPrice ?? license?.monthlyFee ?? 1290) * durationMonths
	);

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!senderPhone.trim() || !transactionId.trim()) {
			toast.error('অনুগ্রহ করে প্রেরক নম্বর এবং Transaction ID (TrxID) লিখুন।');
			return;
		}
		isSubmitting = true;
		try {
			const isAddon = purchaseMode === 'menu_addon' && hasAddonPrice && Boolean(lockedMenuId);
			const res = await fetch('/api/admin/license/renew', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					storeName: license.storeName,
					unlockType: isAddon ? 'menu_addon' : 'plan',
					targetMenuId: isAddon ? lockedMenuId : '',
					targetMenuName: isAddon ? lockedMenu?.name || lockedMenuId : '',
					requestedPlanId: isAddon ? license.planId : selectedPlan?.id || selectedPlanId,
					requestedPlanName: isAddon
						? `মেনু আনলক: ${lockedMenu?.name || lockedMenuId}`
						: selectedPlan?.name || license.planName,
					durationMonths: isAddon ? 1 : durationMonths,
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
			submittedSuccess = true;
			transactionId = '';
			toast.success(data.message || 'পেমেন্ট রিকোয়েস্ট জমা হয়েছে!');
		} finally {
			isSubmitting = false;
		}
	}

	async function handleRefreshStatus() {
		isRefreshing = true;
		try {
			await fetch('/api/admin/license/renew', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'refresh' })
			});
			await invalidateAll();
			toast.success('লাইসেন্স স্ট্যাটাস রিফ্রেশ হয়েছে!');
		} finally {
			isRefreshing = false;
		}
	}
</script>

<Dialog
	bind:open
	title={lockedMenu ? `🔒 ${lockedMenu.name} — PRO ফিচার আনলক করুন` : '🔒 PRO ফিচার আনলক করুন'}
>
	<div class="space-y-4 max-h-[78vh] overflow-y-auto pr-1 font-['Anek_Bangla',sans-serif]">
		<!-- Highlight Banner -->
		<div class="p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-amber-50/80 border border-indigo-200/80 flex items-start gap-3">
			<div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#5845eb] to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
				<Lock class="w-5 h-5" />
			</div>
			<div class="space-y-1 min-w-0">
				<div class="flex items-center gap-2 flex-wrap">
					<h3 class="text-sm font-black text-slate-900">
						{lockedMenu?.name || 'এই PRO ফিচারটি'} ব্যবহার করতে আনলক করুন
					</h3>
					{#if hasAddonPrice}
						<Badge class="bg-amber-100 text-amber-900 border-amber-300 text-[11px] font-black">
							মাত্র ৳{addonPrice.toLocaleString('bn-BD')}
						</Badge>
					{/if}
				</div>
				<p class="text-xs text-slate-600">
					{#if hasAddonPrice}
						আপনি এখন প্রিভিউ মোডে আছেন। মাত্র <b>৳{addonPrice.toLocaleString('bn-BD')}</b> পেমেন্ট করে শুধু এই মেনুটি আনলক করতে পারবেন অথবা সম্পূর্ণ প্ল্যান আপগ্রেড করতে পারবেন।
					{:else}
						আপনি এখন প্রিভিউ মোডে আছেন। এই ফিচারে কাজ করতে নিচের যেকোনো উপযুক্ত প্ল্যানে আপগ্রেড করুন।
					{/if}
				</p>
			</div>
		</div>

		{#if submittedSuccess}
			<div class="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2.5">
				<div class="w-11 h-11 mx-auto rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
					<CheckCircle2 class="w-6 h-6" />
				</div>
				<h4 class="text-sm font-black text-emerald-900">আপনার পেমেন্ট রিকোয়েস্ট জমা হয়েছে!</h4>
				<p class="text-xs text-emerald-800">
					অ্যাডমিন যাচাই করে অনুমোদন দেওয়া মাত্রই <b>{lockedMenu?.name || 'ফিচারটি'}</b> অটোমেটিক আনলক হয়ে যাবে।
				</p>
				<div class="flex items-center justify-center gap-2 pt-1">
					<Button
						type="button"
						size="sm"
						variant="outline"
						disabled={isRefreshing}
						onclick={handleRefreshStatus}
						class="rounded-xl border-emerald-300 text-emerald-800 bg-white text-xs font-bold cursor-pointer"
					>
						<RefreshCw class="w-3.5 h-3.5 mr-1.5 {isRefreshing ? 'animate-spin' : ''}" />
						স্ট্যাটাস রিফ্রেশ করুন
					</Button>
					<Button
						type="button"
						size="sm"
						onclick={() => (open = false)}
						class="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
					>
						ঠিক আছে
					</Button>
				</div>
			</div>
		{:else}
			<!-- Mode Switcher (Only if Per-Menu Price is configured) -->
			{#if hasAddonPrice}
				<div class="grid grid-cols-2 gap-2">
					<button
						type="button"
						onclick={() => (purchaseMode = 'menu_addon')}
						class="p-3 rounded-2xl border text-left transition-all cursor-pointer {purchaseMode === 'menu_addon'
							? 'border-[#5845eb] bg-indigo-50/70 ring-2 ring-[#5845eb]/20'
							: 'border-slate-200 bg-white hover:bg-slate-50'}"
					>
						<div class="flex items-center gap-1.5 text-xs font-black text-slate-900">
							<Sparkles class="w-3.5 h-3.5 text-[#5845eb]" /> শুধু এই মেনুটি আনলক
						</div>
						<div class="text-base font-black text-[#5845eb] mt-0.5">৳{addonPrice.toLocaleString('bn-BD')}</div>
						<div class="text-[10px] text-slate-500">প্ল্যান না বদলে শুধু {lockedMenu?.name}</div>
					</button>

					<button
						type="button"
						onclick={() => (purchaseMode = 'plan')}
						class="p-3 rounded-2xl border text-left transition-all cursor-pointer {purchaseMode === 'plan'
							? 'border-[#5845eb] bg-indigo-50/70 ring-2 ring-[#5845eb]/20'
							: 'border-slate-200 bg-white hover:bg-slate-50'}"
					>
						<div class="flex items-center gap-1.5 text-xs font-black text-slate-900">
							<Crown class="w-3.5 h-3.5 text-amber-500" /> সম্পূর্ণ প্ল্যান আপগ্রেড
						</div>
						<div class="text-base font-black text-slate-900 mt-0.5">
							৳{(selectedPlan?.monthlyPrice ?? 1290).toLocaleString('bn-BD')}/মাস
						</div>
						<div class="text-[10px] text-slate-500">সব PRO মেনু একসাথে আনলক</div>
					</button>
				</div>
			{/if}

			<!-- Plan Picker when in 'plan' mode -->
			{#if purchaseMode === 'plan' && (license.paidPlans || []).length > 0}
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
					{#each license.paidPlans as plan (plan.id)}
						<button
							type="button"
							onclick={() => (selectedPlanId = plan.id)}
							class="p-2.5 rounded-xl border text-left transition-all cursor-pointer {selectedPlanId === plan.id
								? 'border-[#5845eb] bg-indigo-50/70'
								: 'border-slate-200 bg-white hover:bg-slate-50'}"
						>
							<div class="text-xs font-black text-slate-900 truncate">{plan.name}</div>
							<div class="text-sm font-black text-[#5845eb]">৳{plan.monthlyPrice}/মাস</div>
							{#if plan.badge}
								<div class="text-[10px] text-slate-500 truncate">{plan.badge}</div>
							{/if}
						</button>
					{/each}
				</div>
			{/if}

			<!-- bKash / Nagad Number Box -->
			<div class="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1 text-xs">
				<div class="font-black text-amber-950 flex items-center gap-1.5">
					<CreditCard class="w-4 h-4 text-amber-700" /> পেমেন্ট নম্বর (Send Money):
				</div>
				{#if license.payment?.bkashNumber}
					<div class="text-slate-800">বিকাশ: <b class="font-mono text-slate-950">{license.payment.bkashNumber}</b></div>
				{/if}
				{#if license.payment?.nagadNumber}
					<div class="text-slate-800">নগদ: <b class="font-mono text-slate-950">{license.payment.nagadNumber}</b></div>
				{/if}
				<p class="text-[11px] text-amber-900/90 pt-0.5">
					নির্ধারিত <b>৳{payableTotal.toLocaleString('bn-BD')}</b> Send Money করে নিচে আপনার নম্বর ও Transaction ID জমা দিন।
				</p>
			</div>

			<!-- Payment Submission Form -->
			<form onsubmit={handleSubmit} class="space-y-3">
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
					{#if purchaseMode === 'plan'}
						<div class="space-y-1">
							<label class="text-xs font-bold text-slate-700" for="pro-modal-dur">মেয়াদ</label>
							<select
								id="pro-modal-dur"
								bind:value={durationMonths}
								class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
							>
								<option value={1}>১ মাস</option>
								<option value={2}>২ মাস</option>
								<option value={3}>৩ মাস</option>
								<option value={6}>৬ মাস</option>
								<option value={12}>১ বছর (১২ মাস)</option>
							</select>
						</div>
					{/if}

					<div class="space-y-1 {purchaseMode === 'menu_addon' ? 'sm:col-span-2' : ''}">
						<label class="text-xs font-bold text-slate-700" for="pro-modal-method">পেমেন্ট মাধ্যম</label>
						<select
							id="pro-modal-method"
							bind:value={paymentMethod}
							class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
						>
							<option value="bKash">বিকাশ (bKash)</option>
							<option value="Nagad">নগদ (Nagad)</option>
							<option value="Rocket">রকেট (Rocket)</option>
						</select>
					</div>

					<div class="space-y-1">
						<label class="text-xs font-bold text-slate-700" for="pro-modal-phone">প্রেরক মোবাইল নম্বর *</label>
						<Input
							id="pro-modal-phone"
							bind:value={senderPhone}
							placeholder="01XXXXXXXXX"
							class="h-9 rounded-xl text-xs font-mono"
							required
						/>
					</div>

					<div class="space-y-1">
						<label class="text-xs font-bold text-slate-700" for="pro-modal-trx">Transaction ID (TrxID) *</label>
						<Input
							id="pro-modal-trx"
							bind:value={transactionId}
							placeholder="যেমন: BI74K92LP"
							class="h-9 rounded-xl text-xs font-mono uppercase"
							required
						/>
					</div>
				</div>

				<div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
					<div class="text-xs font-bold text-slate-600">
						মোট প্রদেয়: <span class="text-base font-black text-[#5845eb]">৳{payableTotal.toLocaleString('bn-BD')}</span>
					</div>
					<div class="flex items-center gap-2">
						<Button type="button" variant="outline" size="sm" onclick={() => (open = false)} class="rounded-xl text-xs">
							বন্ধ করুন
						</Button>
						<Button
							type="submit"
							size="sm"
							disabled={isSubmitting}
							class="rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-black cursor-pointer"
						>
							<Sparkles class="w-3.5 h-3.5 mr-1.5" />
							{isSubmitting ? 'জমা হচ্ছে...' : 'পেমেন্ট সাবমিট করুন'}
						</Button>
					</div>
				</div>
			</form>
		{/if}
	</div>
</Dialog>
