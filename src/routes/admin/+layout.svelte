<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { Megaphone, AlertTriangle, Lock, Sparkles } from 'lucide-svelte';
	import { ADMIN_MENU_LIST, getMenuIdFromPath } from '#lib/constants/admin-permissions';
	import { playNotificationSound } from '#lib/utils/notificationSound';
	import { installFetchInterceptor } from '#lib/stores/admin-loading.svelte';
	import { network } from '#lib/stores/network.svelte';
	import {
		AdminSidebar,
		AdminNavbar,
		AdminMobileBottomNav,
		AdminSearchModal,
		AdminLoadingBar,
		AdminOfflineBanner
	} from './_components/layout';
	import {
		PackageProModal
	} from './_components/modals';
	import PixelTestModeReminderModal from './_components/common/PixelTestModeReminderModal.svelte';
	import AdminIncomingCallModal from './_components/common/AdminIncomingCallModal.svelte';
	import AdminCopilotDrawer from './_components/common/AdminCopilotDrawer.svelte';
	import PlanUpgradeGate from './_components/common/PlanUpgradeGate.svelte';
	import ProMenuUnlockModal from './_components/common/ProMenuUnlockModal.svelte';

	let { data, children }: { data: any; children: Snippet } = $props();

	const storeLicense = $derived(data?.storeLicense || null);
	const currentMenuId = $derived(getMenuIdFromPath(page.url.pathname));
	const isAdminLockedByExpiry = $derived(
		Boolean(
			storeLicense &&
				!storeLicense.isMotherHq &&
				storeLicense.isExpired &&
				storeLicense.lockMode !== 'warning'
		)
	);
	const isCurrentMenuHidden = $derived(
		Boolean(
			storeLicense &&
				!storeLicense.isMotherHq &&
				currentMenuId &&
				Array.isArray(storeLicense.hiddenMenus) &&
				storeLicense.hiddenMenus.includes(currentMenuId)
		)
	);
	const isCurrentMenuPlanLocked = $derived(
		Boolean(
			!isCurrentMenuHidden &&
				storeLicense &&
				!storeLicense.isMotherHq &&
				currentMenuId &&
				Array.isArray(storeLicense.allowedMenus) &&
				!storeLicense.allowedMenus.includes('*') &&
				!storeLicense.allowedMenus.includes(currentMenuId)
		)
	);

	$effect(() => {
		if (isCurrentMenuHidden && page.url.pathname !== '/admin/profile') {
			goto('/admin', { replaceState: true });
		}
	});
	const activeNotices = $derived(
		(storeLicense?.broadcasts || []).filter((b: any) => b.type === 'notice')
	);
	const showAiTools = $derived(
		Boolean(data?.merchantAiEnabled) && (storeLicense?.limits?.showAiFeatures ?? true)
	);

	let isSidebarCollapsed = $state(false);
	let isMobileSidebarOpen = $state(false);
	let isPackageModalOpen = $state(false);
	let isProUnlockModalOpen = $state(false);

	const currentLockedMenuMeta = $derived(
		currentMenuId ? ADMIN_MENU_LIST.find((m) => m.id === currentMenuId) || null : null
	);
	const currentLockedMenuPrice = $derived(
		currentMenuId && storeLicense?.menuPrices ? Number(storeLicense.menuPrices[currentMenuId] || 0) : 0
	);

	function handleProPreviewIntercept(e: Event) {
		e.preventDefault();
		e.stopPropagation();
		isProUnlockModalOpen = true;
	}

	let unreadCount = $state<number>(data?.unreadNotificationsCount ?? 0);
	let lastSeenNotifId = $state<string | null>(null);

	$effect(() => {
		if (data?.unreadNotificationsCount !== undefined) {
			unreadCount = data.unreadNotificationsCount;
		}
	});

	onMount(() => {
		const removeFetchInterceptor = installFetchInterceptor();
		const removeNetworkListeners = network.init();
		let isFirstCheck = true;

		async function checkLiveNotifications() {
			try {
				const res = await fetch('/api/admin/notifications/poll');
				if (res.ok) {
					const result: any = await res.json();
					if (result.success) {
						const freshUnread = result.unreadCount ?? 0;
						const latest = result.latest;

						if (isFirstCheck) {
							// Record initial latest ID without ringing sound
							if (latest) lastSeenNotifId = latest.id;
							isFirstCheck = false;
							unreadCount = freshUnread;
							return;
						}

						// If a fresh unread notification arrived
						if (latest && !latest.isRead && latest.id !== lastSeenNotifId) {
							lastSeenNotifId = latest.id;
							unreadCount = freshUnread;

							// 1. Play dual-tone notification chime
							playNotificationSound();

							// 2. Instant Toast notification
							toast.info(`🔔 ${latest.title}`, {
								description: latest.description,
								duration: 8000,
								action: {
									label: 'অর্ডার দেখুন',
									onClick: () => goto(latest.link || '/admin/orders')
								}
							});
						} else {
							unreadCount = freshUnread;
						}
					}
				}
			} catch {
				// background polling error ignored
			}
		}

		// Initial check
		checkLiveNotifications();

		// Check every 12 seconds
		const pollInterval = setInterval(checkLiveNotifications, 12000);

		return () => {
			clearInterval(pollInterval);
			removeFetchInterceptor();
			removeNetworkListeners?.();
		};
	});
</script>

<svelte:head>
	<title>{data?.websiteInfo?.websiteName || 'Haq Plus'} Control Deck | অ্যাডমিন ড্যাশবোর্ড</title>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
</svelte:head>

<AdminLoadingBar />
<AdminOfflineBanner />

<!-- Fullscreen Warm Ivory Executive Frame with Pure White SaaS Sidebar -->
<div class="admin-theme min-h-screen bg-[#faf7f2] text-slate-800 flex flex-col md:flex-row font-['Anek_Bangla',sans-serif] selection:bg-[#5845eb]/20 selection:text-[#5845eb] antialiased">
	<!-- 1. Executive White SaaS Sidebar -->
	<AdminSidebar
		bind:collapsed={isSidebarCollapsed}
		bind:mobileOpen={isMobileSidebarOpen}
		{data}
	/>

	<!-- Mobile Backdrop -->
	{#if isMobileSidebarOpen}
		<button
			type="button"
			onclick={() => (isMobileSidebarOpen = false)}
			class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-40 md:hidden cursor-default"
			aria-label="Close sidebar"
		></button>
	{/if}

	<!-- 2. Main Executive Workspace Canvas -->
	<div class="flex-1 flex flex-col min-w-0 min-h-screen">
		<!-- Top Command Bar -->
		<AdminNavbar
			{unreadCount}
			liveCallStatus={data?.adminLiveCallStatus ?? 'disabled'}
			onOpenPackage={() => (isPackageModalOpen = true)}
		/>

		<!-- Page View Slot (with bottom padding for mobile floating bar) -->
		<main class="flex-1 p-4 md:p-8 pb-24 md:pb-8 space-y-4">
			{#if storeLicense && !storeLicense.isMotherHq && storeLicense.isExpired && storeLicense.lockMode === 'warning'}
				<div class="max-w-7xl mx-auto p-3.5 rounded-2xl bg-rose-600 text-white text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-sm print:hidden">
					<div class="flex items-center gap-2">
						<AlertTriangle class="w-4 h-4 shrink-0" />
						<span>আপনার সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে (গ্রেস পিরিয়ড চলছে)। প্যানেল লক হওয়া এড়াতে দ্রুত রিনিউ করুন।</span>
					</div>
					<button
						type="button"
						onclick={() => (isPackageModalOpen = true)}
						class="px-3 py-1 rounded-xl bg-white text-rose-700 font-black cursor-pointer"
					>
						এখনই রিনিউ করুন
					</button>
				</div>
			{/if}

			{#each activeNotices as notice (notice.id)}
				<div class="max-w-7xl mx-auto p-3 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex flex-wrap items-center justify-between gap-2 print:hidden">
					<div class="flex items-center gap-2">
						<Megaphone class="w-4 h-4 text-[#5845eb] shrink-0" />
						<span><b>{notice.title}:</b> {notice.content}</span>
					</div>
					{#if notice.videoUrl}
						<a href={notice.videoUrl} target="_blank" class="font-bold text-[#5845eb] hover:underline">বিস্তারিত দেখুন →</a>
					{/if}
				</div>
			{/each}

			{#if isAdminLockedByExpiry && storeLicense}
				<PlanUpgradeGate license={storeLicense} reason="expired" />
			{:else if isCurrentMenuHidden}
				<div class="max-w-xl mx-auto my-16 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-2 shadow-xs">
					<h2 class="text-base font-black text-slate-900">এই পেজটি পাওয়া যায়নি</h2>
					<p class="text-xs text-slate-500">আপনাকে ড্যাশবোর্ডে ফিরিয়ে নেওয়া হচ্ছে...</p>
				</div>
			{:else if isCurrentMenuPlanLocked && storeLicense}
				<!-- PRO Preview-Only Sticky Banner -->
				<div class="sticky top-2 z-30 max-w-7xl mx-auto p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-indigo-50 border border-amber-300/90 shadow-md flex flex-wrap items-center justify-between gap-3 print:hidden">
					<div class="flex items-center gap-2.5 min-w-0">
						<div class="w-9 h-9 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shrink-0 shadow-2xs">
							<Lock class="w-4 h-4" />
						</div>
						<div class="min-w-0">
							<div class="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2 flex-wrap">
								<span>🔒 {currentLockedMenuMeta?.name || 'এই ফিচারটি'} — PRO প্রিভিউ মোড</span>
								{#if currentLockedMenuPrice > 0}
									<span class="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-black">
										আনলক ফি: ৳{currentLockedMenuPrice.toLocaleString('bn-BD')}
									</span>
								{/if}
							</div>
							<p class="text-[11px] text-slate-600">
								আপনি এই পেজটি ঘুরে দেখতে পারবেন — যেকোনো বাটন বা অপশনে কাজ করতে হলে ফিচারটি আনলক করুন।
							</p>
						</div>
					</div>
					<button
						type="button"
						onclick={() => (isProUnlockModalOpen = true)}
						class="px-4 py-2 rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors shrink-0"
					>
						<Sparkles class="w-3.5 h-3.5" />
						{currentLockedMenuPrice > 0
							? `এখনই আনলক করুন (৳${currentLockedMenuPrice.toLocaleString('bn-BD')})`
							: 'এখনই আনলক করুন'}
					</button>
				</div>

				<!-- Real Page Rendered in Preview-Only Mode: Any Click/Submit Pops Up Unlock Modal -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					class="relative select-none"
					onclickcapture={handleProPreviewIntercept}
					onsubmitcapture={handleProPreviewIntercept}
					onkeydowncapture={(e) => {
						if (e.key === 'Enter' || e.key === ' ') handleProPreviewIntercept(e);
					}}
				>
					{@render children()}
				</div>

				<ProMenuUnlockModal
					bind:open={isProUnlockModalOpen}
					license={storeLicense}
					lockedMenuId={currentMenuId}
				/>
			{:else}
				{@render children()}
			{/if}
		</main>
	</div>

	<!-- 3. Mobile Bottom Navigation Bar -->
	<AdminMobileBottomNav
		{unreadCount}
		onToggleMenu={() => (isMobileSidebarOpen = !isMobileSidebarOpen)}
	/>

	<!-- 4. Top Navbar Interactive Modals -->
	<PackageProModal bind:open={isPackageModalOpen} />
	<AdminSearchModal />
	<PixelTestModeReminderModal
		testEventCode={data?.pixelConfig?.testEventCode}
		testModeEnabledAt={data?.pixelConfig?.testModeEnabledAt}
	/>
	<AdminIncomingCallModal enabled={Boolean(data?.adminLiveCallEnabled && showAiTools)} />
	{#if showAiTools}
		<AdminCopilotDrawer {data} />
	{/if}
</div>

<style>
	:global(.admin-theme) {
		color-scheme: light !important;
	}
	:global(.no-scrollbar) {
		-ms-overflow-style: none !important;
		scrollbar-width: none !important;
	}
	:global(.no-scrollbar::-webkit-scrollbar) {
		display: none !important;
		width: 0 !important;
		height: 0 !important;
		background: transparent !important;
	}
</style>
