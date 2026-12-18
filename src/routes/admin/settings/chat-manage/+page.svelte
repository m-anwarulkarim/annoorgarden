<script lang="ts">
	import { submitAction } from '#lib/client/submit-action';
	import { toast } from 'svelte-sonner';
	import { Button, Card, Input, Switch, Badge } from '#lib/components/ui';
	import {
		ArrowLeft,
		Check,
		MessageCircle,
		Phone,
		Globe,
		Sparkles,
		Loader2
	} from 'lucide-svelte';
	import FloatingChatWidget from '#lib/components/storefront/FloatingChatWidget.svelte';
	import {
		DEFAULT_CHAT_WIDGET_CONFIG,
		buildActiveChatChannels,
		type ChatWidgetConfig
	} from '#lib/utils/chat-widget';

	let { data } = $props();
	const saved = data.settings ?? DEFAULT_CHAT_WIDGET_CONFIG;

	let enableWhatsApp = $state<boolean>(saved.enableWhatsApp ?? false);
	let whatsappNumber = $state<string>(saved.whatsappNumber ?? '');
	let whatsappDefaultMessage = $state<string>(
		saved.whatsappDefaultMessage ?? DEFAULT_CHAT_WIDGET_CONFIG.whatsappDefaultMessage
	);

	let enableMessenger = $state<boolean>(saved.enableMessenger ?? false);
	let messengerPageId = $state<string>(saved.messengerPageId ?? '');

	let enableFacebook = $state<boolean>(saved.enableFacebook ?? false);
	let facebookPageUrl = $state<string>(saved.facebookPageUrl ?? '');

	let enablePhone = $state<boolean>(saved.enablePhone ?? false);
	let phoneNumber = $state<string>(saved.phoneNumber ?? '');

	let buttonPosition = $state<'bottom-right' | 'bottom-left'>(
		saved.buttonPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right'
	);
	let showOnLandingPages = $state<boolean>(
		saved.showOnLandingPages !== undefined ? Boolean(saved.showOnLandingPages) : true
	);

	let enableTawkTo = $state<boolean>(saved.enableTawkTo ?? false);
	let tawkPropertyId = $state<string>(saved.tawkPropertyId ?? '');

	let isSaving = $state(false);

	const liveConfig = $derived<ChatWidgetConfig>({
		enableWhatsApp,
		whatsappNumber,
		whatsappDefaultMessage,
		enableMessenger,
		messengerPageId,
		enableFacebook,
		facebookPageUrl,
		enablePhone,
		phoneNumber,
		buttonPosition,
		showOnLandingPages,
		enableTawkTo,
		tawkPropertyId
	});

	const activeChannels = $derived(buildActiveChatChannels(liveConfig));

	async function triggerSave() {
		if (isSaving) return;
		isSaving = true;
		const fd = new FormData();
		fd.append('settings', JSON.stringify(liveConfig));
		const res = await submitAction('?/save', fd);
		isSaving = false;
		if (!res.ok) {
			toast.error(res.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
			return;
		}
		toast.success('চ্যাট উইজেট সেটিংস সফলভাবে সংরক্ষিত হয়েছে!', {
			description: 'আপনার ওয়েবসাইটে পরিবর্তনটি এখনই লাইভ হয়ে গেছে।'
		});
	}
</script>

<svelte:head>
	<title>Chat Manage | Admin</title>
</svelte:head>

<div class="space-y-6 max-w-5xl mx-auto p-4 sm:p-6">
	<!-- Top Bar -->
	<div class="flex items-center justify-between gap-4 pb-2">
		<a href="/admin/settings">
			<Button variant="outline" size="sm" class="gap-2">
				<ArrowLeft class="w-4 h-4" />
				<span>Back to Settings</span>
			</Button>
		</a>

		<Button
			type="button"
			onclick={triggerSave}
			disabled={isSaving}
			class="gap-1.5 bg-[#1d6ee5] hover:bg-[#1557b0] text-white font-bold cursor-pointer"
		>
			{#if isSaving}
				<Loader2 class="w-4 h-4 animate-spin" />
				<span>সেভ হচ্ছে...</span>
			{:else}
				<Check class="w-4 h-4" />
				<span>Save Settings</span>
			{/if}
		</Button>
	</div>

	<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
		<!-- Left: Settings Form -->
		<Card class="lg:col-span-8 p-5 sm:p-6 space-y-5 bg-white border border-slate-200/90 shadow-2xs rounded-3xl">
			<div class="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
				<div class="flex items-center gap-3">
					<div class="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
						<MessageCircle class="w-5 h-5" />
					</div>
					<div>
						<h3 class="text-base font-bold text-slate-900">Floating Chat & Social Widget</h3>
						<p class="text-xs text-slate-500">হোয়াটসঅ্যাপ, মেসেঞ্জার, ফেইসবুক ও কল বাটন সেটআপ করুন</p>
					</div>
				</div>
				<Badge variant="outline" class="text-[11px] font-bold bg-slate-50">
					{activeChannels.length} টি চালু
				</Badge>
			</div>

			<div class="space-y-4">
				<!-- 1. WhatsApp -->
				<div class="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 space-y-3">
					<div class="flex items-center justify-between gap-3">
						<div>
							<h4 class="text-xs sm:text-sm font-bold text-emerald-950">WhatsApp Floating Chat</h4>
							<p class="text-[11px] text-emerald-700">নম্বর ও ডিফল্ট মেসেজ সেটআপ করুন — ক্লিক করলেই হোয়াটসঅ্যাপ ওপেন হবে</p>
						</div>
						<Switch bind:checked={enableWhatsApp} />
					</div>
					{#if enableWhatsApp}
						<div class="space-y-3 pt-2 border-t border-emerald-200/50">
							<div>
								<label for="chat-wa-num" class="text-[11px] font-bold text-slate-700 block mb-1">
									WhatsApp নম্বর (যেমন: 017xxxxxxxx বা 88017xxxxxxxx)
								</label>
								<Input
									id="chat-wa-num"
									type="text"
									bind:value={whatsappNumber}
									placeholder="01712345678"
									class="font-mono text-xs bg-white"
								/>
							</div>
							<div>
								<label for="chat-wa-msg" class="text-[11px] font-bold text-slate-700 block mb-1">
									ডিফল্ট মেসেজ (কাস্টমার ক্লিক করলে অটো লেখা থাকবে)
								</label>
								<Input
									id="chat-wa-msg"
									type="text"
									bind:value={whatsappDefaultMessage}
									placeholder="হ্যালো! প্রোডাক্ট সম্পর্কে বিস্তারিত জানতে চাই।"
									class="text-xs bg-white"
								/>
							</div>
						</div>
					{/if}
				</div>

				<!-- 2. Facebook Messenger -->
				<div class="p-4 rounded-2xl bg-sky-50/50 border border-sky-200/70 space-y-3">
					<div class="flex items-center justify-between gap-3">
						<div>
							<h4 class="text-xs sm:text-sm font-bold text-sky-950">Facebook Messenger</h4>
							<p class="text-[11px] text-sky-700">পেজের ইউজারনেম বা m.me লিংক যুক্ত করুন</p>
						</div>
						<Switch bind:checked={enableMessenger} />
					</div>
					{#if enableMessenger}
						<div class="pt-2 border-t border-sky-200/50">
							<label for="chat-msg-id" class="text-[11px] font-bold text-slate-700 block mb-1">
								Messenger Page Username বা m.me লিংক
							</label>
							<Input
								id="chat-msg-id"
								type="text"
								bind:value={messengerPageId}
								placeholder="oliszbd অথবা https://m.me/oliszbd"
								class="font-mono text-xs bg-white"
							/>
						</div>
					{/if}
				</div>

				<!-- 3. Facebook Page -->
				<div class="p-4 rounded-2xl bg-blue-50/50 border border-blue-200/70 space-y-3">
					<div class="flex items-center justify-between gap-3">
						<div class="flex items-center gap-2">
							<Globe class="w-4 h-4 text-blue-600 shrink-0" />
							<div>
								<h4 class="text-xs sm:text-sm font-bold text-blue-950">Facebook Page</h4>
								<p class="text-[11px] text-blue-700">আপনার অফিশিয়াল ফেইসবুক পেজের লিংক</p>
							</div>
						</div>
						<Switch bind:checked={enableFacebook} />
					</div>
					{#if enableFacebook}
						<div class="pt-2 border-t border-blue-200/50">
							<label for="chat-fb-url" class="text-[11px] font-bold text-slate-700 block mb-1">
								Facebook Page URL বা Username
							</label>
							<Input
								id="chat-fb-url"
								type="text"
								bind:value={facebookPageUrl}
								placeholder="https://facebook.com/yourpage"
								class="font-mono text-xs bg-white"
							/>
						</div>
					{/if}
				</div>

				<!-- 4. Direct Call -->
				<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
					<div class="flex items-center justify-between gap-3">
						<div class="flex items-center gap-2">
							<Phone class="w-4 h-4 text-slate-700 shrink-0" />
							<div>
								<h4 class="text-xs sm:text-sm font-bold text-slate-900">Direct Phone Call</h4>
								<p class="text-[11px] text-slate-500">কাস্টমার ১-ক্লিকে সরাসরি কল করতে পারবে</p>
							</div>
						</div>
						<Switch bind:checked={enablePhone} />
					</div>
					{#if enablePhone}
						<div class="pt-2 border-t border-slate-200/70">
							<label for="chat-phone-num" class="text-[11px] font-bold text-slate-700 block mb-1">
								হটলাইন / মোবাইল নম্বর
							</label>
							<Input
								id="chat-phone-num"
								type="text"
								bind:value={phoneNumber}
								placeholder="01712345678"
								class="font-mono text-xs bg-white"
							/>
						</div>
					{/if}
				</div>

				<!-- Display Preferences -->
				<div class="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
					<h4 class="text-xs font-bold text-slate-800">প্রদর্শনের সেটিংস (Display Settings)</h4>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
						<div>
							<label for="chat-btn-pos" class="text-[11px] font-bold text-slate-600 block mb-1">
								বাটনের অবস্থান
							</label>
							<select
								id="chat-btn-pos"
								bind:value={buttonPosition}
								class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
							>
								<option value="bottom-right">Bottom Right (নিচে ডানে)</option>
								<option value="bottom-left">Bottom Left (নিচে বামে)</option>
							</select>
						</div>

						<div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
							<div>
								<div class="text-xs font-bold text-slate-800">ল্যান্ডিং পেজেও দেখান</div>
								<div class="text-[10px] text-slate-500">/lp/* পেজগুলোতে ফ্লোটিং বাটন দেখাবে</div>
							</div>
							<Switch bind:checked={showOnLandingPages} />
						</div>
					</div>
				</div>
			</div>
		</Card>

		<!-- Right: Interactive Live Preview -->
		<Card class="lg:col-span-4 p-5 bg-white border border-slate-200/90 shadow-2xs rounded-3xl space-y-4 lg:sticky lg:top-6">
			<div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
				<span class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
					<Sparkles class="w-4 h-4 text-emerald-600" />
					লাইভ প্রিভিউ (ক্লিক করে দেখুন)
				</span>
				<Badge variant="outline" class="text-[10px]">
					{activeChannels.length <= 1 ? 'সিঙ্গেল আইকন' : 'মাল্টি স্পিড-ডায়াল'}
				</Badge>
			</div>

			<div
				class="relative h-72 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 border border-dashed border-slate-300/90 p-5 flex items-end {buttonPosition === 'bottom-left'
					? 'justify-start'
					: 'justify-end'} overflow-hidden"
			>
				{#if activeChannels.length === 0}
					<div class="m-auto text-center space-y-1.5 px-3">
						<p class="text-xs font-bold text-slate-600">কোনো চ্যানেল চালু নেই</p>
						<p class="text-[11px] text-slate-400">
							বাম পাশ থেকে হোয়াটসঅ্যাপ বা অন্য চ্যানেল অন করে নম্বর/লিংক দিন।
						</p>
					</div>
				{:else}
					<FloatingChatWidget config={liveConfig} preview={true} />
				{/if}
			</div>

			<p class="text-[11px] text-slate-500 leading-relaxed">
				{#if activeChannels.length <= 1}
					১টি চ্যানেল চালু থাকলে সরাসরি সেই অ্যানিমেটেড আইকনটিই ওয়েবসাইটে ভাসমান দেখাবে।
				{:else}
					একাধিক চ্যানেল চালু থাকায় ১টি মেইন অ্যানিমেটেড বাটন দেখাবে — ক্লিক করলে বাকি {activeChannels.length}টি আইকন অ্যানিমেশনসহ খুলে আসবে!
				{/if}
			</p>
		</Card>
	</div>
</div>
