<script lang="ts">
	import { submitAction } from '#lib/client/submit-action';
	import { toast } from 'svelte-sonner';
	import {
		ArrowLeft,
		Bot,
		Check,
		KeyRound,
		RotateCw,
		Zap,
		CheckCircle2,
		AlertCircle,
		Copy
	} from 'lucide-svelte';
	import { Button, Input, Card, Switch } from '#lib/components/ui';
	import SecretField from './_components/SecretField.svelte';
	import EndpointsCard from './_components/EndpointsCard.svelte';
	import StatusVocabularyCard from './_components/StatusVocabularyCard.svelte';

	let { data } = $props();
	const saved = data.settings;

	let enabled = $state(Boolean(saved.enabled));
	let showWidget = $state(Boolean(saved.showWidget));
	let enableLiveCall = $state(Boolean(saved.enableLiveCall));
	let apiUrl = $state(saved.apiUrl ?? '');
	let widgetUrl = $state(saved.widgetUrl ?? '');
	let publicKey = $state(saved.publicKey ?? '');
	let storeUrl = $state(saved.storeUrl ?? '');
	let apiToken = $state(saved.apiToken ?? '');
	let webhookSecret = $state(saved.webhookSecret ?? '');
	let tenantSecretKey = $state(saved.tenantSecretKey ?? '');

	let isSaving = $state(false);
	let isGenerating = $state(false);
	let isTesting = $state(false);
	let generatedToken = $state('');
	let testResult = $state<{
		access: { ok: boolean; status: number | null };
		webhook: { ok: boolean; status: number | null; skipped?: boolean };
	} | null>(null);

	const tokenSet = $derived(Boolean(apiToken) || data.hasToken);

	async function handleSave() {
		if (isSaving) return;
		isSaving = true;
		const fd = new FormData();
		fd.append(
			'settings',
			JSON.stringify({
				enabled,
				showWidget,
				enableLiveCall,
				apiUrl,
				widgetUrl,
				publicKey,
				storeUrl,
				apiToken,
				webhookSecret,
				tenantSecretKey
			})
		);
		const res = await submitAction('?/save', fd, 'সংরক্ষণ ব্যর্থ হয়েছে');
		isSaving = false;
		if (!res.ok) return void toast.error(res.message);
		toast.success('HaqPlus AI সেটিংস সংরক্ষিত হয়েছে!');
	}

	async function handleGenerate() {
		if (isGenerating) return;
		isGenerating = true;
		const res = await submitAction('?/generateToken', new FormData(), 'টোকেন তৈরি করা যায়নি');
		isGenerating = false;
		if (!res.ok) return void toast.error(res.message);
		generatedToken = String(res.data.generatedToken ?? '');
		apiToken = '••••••••';
		toast.success('নতুন টোকেন তৈরি হয়েছে। এখনই কপি করে HaqPlus-এ বসান।');
	}

	async function copyToken() {
		try {
			await navigator.clipboard.writeText(generatedToken);
			toast.success('টোকেন কপি হয়েছে');
		} catch {
			toast.error('কপি করা যায়নি, হাতে সিলেক্ট করে কপি করুন।');
		}
	}

	async function handleTest() {
		if (isTesting) return;
		isTesting = true;
		testResult = null;
		const res = await submitAction('?/testConnection', new FormData(), 'পরীক্ষা ব্যর্থ হয়েছে');
		isTesting = false;
		if (!res.ok) return void toast.error(res.message);
		testResult = res.data.test;
	}
</script>

<svelte:head>
	<title>HaqPlus AI Assistant | Admin</title>
</svelte:head>

<div class="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
	<div class="flex items-center justify-between gap-4 pb-2">
		<a href="/admin/settings">
			<Button variant="outline" size="sm" class="gap-2">
				<ArrowLeft class="h-4 w-4" />
				<span>Back to Settings</span>
			</Button>
		</a>
		<Button
			type="button"
			onclick={handleSave}
			disabled={isSaving}
			class="gap-1.5 bg-[#6d5bd0] font-bold text-white hover:bg-[#5b4ab8]"
		>
			{#if isSaving}
				<RotateCw class="h-4 w-4 animate-spin" /><span>সংরক্ষণ হচ্ছে...</span>
			{:else}
				<Check class="h-4 w-4" /><span>Save Settings</span>
			{/if}
		</Button>
	</div>

	<Card class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs">
		<div class="mb-4 flex items-center gap-3">
			<div
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6d5bd0] text-white"
			>
				<Bot class="h-4 w-4" />
			</div>
			<div>
				<h3 class="text-sm font-bold text-slate-900">HaqPlus AI শপিং সহকারী</h3>
				<p class="text-[11px] text-slate-500">
					AI সহকারী পণ্য খুঁজে দেয়, স্টক বলে এবং গ্রাহকের চ্যাট থেকে সরাসরি অর্ডার নেয়। বন্ধ থাকলে
					স্টোরে কিছুই বদলায় না।
				</p>
			</div>
		</div>

		<div class="space-y-3">
			<div
				class="flex items-center justify-between gap-4 rounded-2xl border border-violet-100 bg-violet-50/60 p-3.5"
			>
				<div>
					<h4 class="text-xs font-bold text-slate-900">Assistant চালু করুন</h4>
					<p class="mt-0.5 text-[11px] text-slate-500">
						বন্ধ থাকলে HaqPlus-এর API, ওয়েবহুক ও উইজেট সবকিছু নিষ্ক্রিয়।
					</p>
				</div>
				<Switch bind:checked={enabled} />
			</div>
			<div
				class="flex items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-3.5"
			>
				<div>
					<h4 class="text-xs font-bold text-slate-900">স্টোরফ্রন্টে চ্যাট উইজেট দেখান</h4>
					<p class="mt-0.5 text-[11px] text-slate-500">
						অ্যাডমিন, চেকআউট ও লগইন পেজে কখনো দেখা যায় না।
					</p>
				</div>
				<Switch bind:checked={showWidget} />
			</div>

			<div class="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
				<div>
					<h4 class="text-xs font-bold text-emerald-950">ওয়েবসাইট টু অ্যাডমিন লাইভ ভয়েস কল (LiveKit)</h4>
					<p class="mt-0.5 text-[11px] text-emerald-700">
						কাস্টমাররা ওয়েবসাইট থেকে সরাসরি ফ্রি ভয়েস কল দিতে পারবে এবং অ্যাডমিন প্যানেলে রিংটোনসহ রিসিভ করা যাবে।
					</p>
				</div>
				<Switch bind:checked={enableLiveCall} />
			</div>
			{#if enableLiveCall && !tenantSecretKey}
				<div class="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[11px] font-medium text-amber-900 flex items-start gap-2">
					<AlertCircle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
					<span>
						অ্যাডমিন প্যানেলে ইনকামিং কল রিসিভ করতে নিচের <strong>HaqPlus Tenant Secret Key (sk_...)</strong> ঘরে আপনার সিক্রেট কী-টি অবশ্যই বসিয়ে Save করুন।
					</span>
				</div>
			{/if}

			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<label class="space-y-1.5 text-xs font-bold text-slate-700">
					HaqPlus API URL
					<Input
						bind:value={apiUrl}
						placeholder="https://api.haqplus.com/api/v1"
						class="font-mono text-xs font-normal"
					/>
				</label>
				<label class="space-y-1.5 text-xs font-bold text-slate-700">
					Widget script URL
					<Input
						bind:value={widgetUrl}
						placeholder="https://app.haqplus.com/widget.js"
						class="font-mono text-xs font-normal"
					/>
				</label>
				<label class="space-y-1.5 text-xs font-bold text-slate-700">
					Public key
					<Input
						bind:value={publicKey}
						placeholder="pk_..."
						class="font-mono text-xs font-normal"
					/>
				</label>
				<label class="space-y-1.5 text-xs font-bold text-slate-700">
					স্টোরের পাবলিক বেস URL (ঐচ্ছিক)
					<Input
						bind:value={storeUrl}
						placeholder="https://myshop.com"
						class="font-mono text-xs font-normal"
					/>
				</label>
			</div>
			<p class="text-[11px] text-slate-400">
				বেস URL দিলে পণ্যের লিংক ও ছবির URL এই ঠিকানা দিয়ে তৈরি হয় (খালি রাখলে বর্তমান ডোমেইন)।
			</p>
		</div>
	</Card>

	<Card class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs">
		<div class="mb-4 flex items-center gap-3">
			<div
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white"
			>
				<KeyRound class="h-4 w-4" />
			</div>
			<div>
				<h3 class="text-sm font-bold text-slate-900">নিরাপত্তা ও সংযোগ</h3>
				<p class="text-[11px] text-slate-500">
					HaqPlus এই টোকেন দিয়ে স্টোরের API ডাকে; ওয়েবহুক সিক্রেট দিয়ে স্টোর HaqPlus-কে ইভেন্ট
					পাঠায়।
				</p>
			</div>
		</div>

		<div class="space-y-4">
			<div class="space-y-2">
				<SecretField
					bind:value={tenantSecretKey}
					label="HaqPlus Tenant Secret Key (লাইভ কল রিসিভ করার জন্য — sk_...)"
					placeholder="sk_... (HaqPlus AI ড্যাশবোর্ড থেকে কপি করে বসান)"
				/>
			</div>

			<div class="space-y-2">
				<SecretField
					bind:value={apiToken}
					label="স্টোর API token (HaqPlus থেকে আসা কল যাচাই)"
					placeholder={tokenSet
						? 'সংরক্ষিত আছে — বদলাতে নতুন মান লিখুন'
						: 'Generate চাপুন বা নিজের টোকেন বসান'}
					hint="কমপক্ষে ২৪ অক্ষর। HaqPlus ড্যাশবোর্ডে Authorization: Bearer <token> হিসেবে দিন।"
				/>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={handleGenerate}
					disabled={isGenerating}
					class="gap-1.5"
				>
					{#if isGenerating}<RotateCw class="h-3.5 w-3.5 animate-spin" />{:else}<KeyRound
							class="h-3.5 w-3.5"
						/>{/if}
					<span>Generate secure token</span>
				</Button>
				{#if generatedToken}
					<div class="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
						<p class="text-[11px] font-semibold text-amber-900">
							এই টোকেনটি শুধু এখনই দেখা যাচ্ছে। কপি করে HaqPlus-এ বসান। পুরোনো টোকেন আর কাজ করবে না।
						</p>
						<div class="flex items-center gap-2">
							<Input
								readonly
								value={generatedToken}
								class="min-w-0 flex-1 font-mono text-xs"
								aria-label="নতুন টোকেন"
							/>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onclick={copyToken}
								class="shrink-0 gap-1.5"
							>
								<Copy class="h-3.5 w-3.5" /><span class="hidden sm:inline">Copy</span>
							</Button>
						</div>
					</div>
				{/if}
			</div>

			<SecretField
				bind:value={webhookSecret}
				label="Webhook signing secret (whsec_...)"
				placeholder={data.hasWebhookSecret
					? 'সংরক্ষিত আছে — বদলাতে নতুন মান লিখুন'
					: 'HaqPlus থেকে পাওয়া সিক্রেট পেস্ট করুন'}
				hint="HaqPlus-এ Webhook চালু/Rotate করলে একবার দেখানো সিক্রেট। পণ্য, স্টক ও অর্ডার বদলালে স্টোর সাথে সাথে HaqPlus-কে জানাবে।"
			/>

			<div class="border-t border-slate-100 pt-4">
				<Button
					type="button"
					variant="outline"
					onclick={handleTest}
					disabled={isTesting}
					class="gap-1.5"
				>
					{#if isTesting}<RotateCw class="h-3.5 w-3.5 animate-spin" /><span>পরীক্ষা চলছে...</span
						>{:else}<Zap class="h-3.5 w-3.5" /><span>Test connection</span>{/if}
				</Button>
				<p class="mt-1 text-[11px] text-slate-400">
					আগে সেটিংস সংরক্ষণ করুন; পরীক্ষা সংরক্ষিত মান ব্যবহার করে।
				</p>
				{#if testResult}
					<ul class="mt-3 space-y-2 text-xs">
						<li
							class="flex items-start gap-2 rounded-xl border p-2.5 {testResult.access.ok
								? 'border-emerald-200 bg-emerald-50 text-emerald-800'
								: 'border-red-200 bg-red-50 text-red-800'}"
						>
							{#if testResult.access.ok}<CheckCircle2
									class="mt-0.5 h-3.5 w-3.5 shrink-0"
								/>{:else}<AlertCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" />{/if}
							<span
								>HaqPlus API: {testResult.access.ok ? 'সংযোগ সফল' : 'সংযোগ ব্যর্থ'} (HTTP {testResult
									.access.status ?? 'কোনো উত্তর নেই'})</span
							>
						</li>
						<li
							class="flex items-start gap-2 rounded-xl border p-2.5 {testResult.webhook.skipped
								? 'border-slate-200 bg-slate-50 text-slate-600'
								: testResult.webhook.ok
									? 'border-emerald-200 bg-emerald-50 text-emerald-800'
									: 'border-red-200 bg-red-50 text-red-800'}"
						>
							{#if testResult.webhook.skipped}<AlertCircle
									class="mt-0.5 h-3.5 w-3.5 shrink-0"
								/>{:else if testResult.webhook.ok}<CheckCircle2
									class="mt-0.5 h-3.5 w-3.5 shrink-0"
								/>{:else}<AlertCircle class="mt-0.5 h-3.5 w-3.5 shrink-0" />{/if}
							<span>
								{#if testResult.webhook.skipped}Webhook: সিক্রেট সেট নেই, পরীক্ষা বাদ।
								{:else}Webhook (signed): {testResult.webhook.ok ? 'গৃহীত' : 'প্রত্যাখ্যাত'} (HTTP {testResult
										.webhook.status ?? 'কোনো উত্তর নেই'}){/if}
							</span>
						</li>
					</ul>
				{/if}
			</div>
		</div>
	</Card>

	<EndpointsCard endpoints={data.endpoints} />
	<StatusVocabularyCard
		orderStatusMap={data.orderStatusMap}
		paymentStatusMap={data.paymentStatusMap}
	/>
</div>
