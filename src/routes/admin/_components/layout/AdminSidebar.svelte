<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { confirmModal } from '#lib/stores/confirm.svelte';
	import { adminCall } from '#lib/stores/admin-call.svelte';
	import { adminSearch } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import {
		Flame,
		Search,
		ChevronDown,
		X,
		Headphones,
		User,
		LogOut,
		PanelLeftOpen,
		BadgeCheck,
		Target,
		Package,
		SlidersHorizontal,
		Activity,
		ShieldCheck,
		Tag,
		Eye,
		MessageSquare,
		Truck,
		Crown
	} from 'lucide-svelte';
	import { hasMenuAccess } from '#lib/constants/admin-permissions';
	import ProLockBadge from '../common/ProLockBadge.svelte';

	const HAS_MOTHER_HQ =
		Object.keys(import.meta.glob('/src/routes/admin/hq/+page.svelte')).length > 0;

	interface Props {
		collapsed?: boolean;
		mobileOpen?: boolean;
		data: any;
	}

	let {
		collapsed = $bindable(false),
		mobileOpen = $bindable(false),
		data
	}: Props = $props();

	type SubmenuType = 'dashboard' | 'orders' | 'customization' | 'catalog' | 'reports';
	let openSubmenu = $state<SubmenuType | null>(null);
	let orderSearchQuery = $state('');

	// Active admin permissions and details
	let currentPermissions = $derived(data?.currentAdmin?.permissions || ['*']);
	let planAllowedMenus = $derived<string[]>(data?.storeLicense?.allowedMenus || ['*']);
	let planHiddenMenus = $derived<string[]>(
		data?.storeLicense?.isMotherHq ? [] : data?.storeLicense?.hiddenMenus || []
	);
	let isHqActive = $derived(page.url.pathname.startsWith('/admin/hq'));

	function canSeeMenu(menuId: string): boolean {
		return hasMenuAccess(currentPermissions, menuId) && !planHiddenMenus.includes(menuId);
	}

	// Synchronize open submenu with current active route
	$effect(() => {
		const path = page.url.pathname;
		if (
			path === '/admin' ||
			path.startsWith('/admin/my-activity') ||
			path.startsWith('/admin/bot-activity') ||
			path.startsWith('/admin/visitors')
		) {
			openSubmenu = 'dashboard';
		} else if (path.startsWith('/admin/orders')) {
			openSubmenu = 'orders';
		} else if (path.startsWith('/admin/customization')) {
			openSubmenu = 'customization';
		} else if (path.startsWith('/admin/catalog')) {
			openSubmenu = 'catalog';
		} else if (path.startsWith('/admin/reports')) {
			openSubmenu = 'reports';
		} else {
			openSubmenu = null; // Auto-close all submenus when visiting single-page routes
		}
	});

	function toggleSubmenu(menu: SubmenuType) {
		if (collapsed) collapsed = false;
		openSubmenu = openSubmenu === menu ? null : menu;
	}

	function handleParentClick(menu: SubmenuType, defaultHref: string) {
		if (collapsed) collapsed = false;

		if (currentPath === defaultHref) {
			// Already on this starting page, toggle the submenu accordion
			openSubmenu = openSubmenu === menu ? null : menu;
		} else {
			// Navigate to the default starting sub-item and open submenu
			openSubmenu = menu;
			if (mobileOpen) mobileOpen = false;
			goto(defaultHref);
		}
	}

	function closeAllSubmenus() {
		openSubmenu = null;
	}

	let isDashboardOpen = $derived(openSubmenu === 'dashboard');
	let isOrdersOpen = $derived(openSubmenu === 'orders');
	let isCustomizationOpen = $derived(openSubmenu === 'customization');
	let isCatalogOpen = $derived(openSubmenu === 'catalog');
	let isReportsOpen = $derived(openSubmenu === 'reports');

	// Derived counts from layout data
	let counts = $derived(data?.sidebarCounts);

	// Active route helpers
	let currentPath = $derived(page.url.pathname);
	let isDashboard = $derived(currentPath === '/admin');
	let isMyActivityActive = $derived(currentPath.startsWith('/admin/my-activity'));
	let isBotActivityActive = $derived(currentPath.startsWith('/admin/bot-activity'));
	let isVisitorsActive = $derived(currentPath.startsWith('/admin/visitors'));
	let isDashboardGroupActive = $derived(isDashboard || isMyActivityActive || isBotActivityActive || isVisitorsActive);
	let isOrdersActive = $derived(currentPath.startsWith('/admin/orders'));
	let isCourierActive = $derived(currentPath.startsWith('/admin/courier'));
	let isProductsActive = $derived(currentPath.startsWith('/admin/products'));
	let isCustomizationActive = $derived(currentPath.startsWith('/admin/customization'));
	let isSettingsActive = $derived(currentPath.startsWith('/admin/settings'));
	let isCatalogActive = $derived(currentPath.startsWith('/admin/catalog'));
	let isCustomerActive = $derived(currentPath.startsWith('/admin/customers'));
	let isReviewsActive = $derived(currentPath.startsWith('/admin/reviews'));
	let isDatabaseActive = $derived(currentPath.startsWith('/admin/database'));
	let isIpBlockActive = $derived(currentPath.startsWith('/admin/ip-block'));
	let isGalleryActive = $derived(currentPath.startsWith('/admin/gallery'));
	let isProfileActive = $derived(currentPath.startsWith('/admin/profile'));
	let isSupportActive = $derived(currentPath.startsWith('/admin/support'));
	let isLandingPagesActive = $derived(currentPath.startsWith('/admin/landing-pages'));
	let isTutorialsActive = $derived(currentPath.startsWith('/admin/tutorials'));
	let isNewReleaseActive = $derived(currentPath.startsWith('/admin/new-release'));
	let isAdminControlActive = $derived(currentPath.startsWith('/admin/admin-control'));
	let isReportsActive = $derived(currentPath.startsWith('/admin/reports'));
	let isDailySummaryActive = $derived(currentPath === '/admin/reports/daily-business-summary' || currentPath === '/admin/reports');
	let isAssetValuationActive = $derived(currentPath === '/admin/reports/asset-valuation');
	let isDailyTargetActive = $derived(currentPath.startsWith('/admin/daily-target'));
	let isCouponActive = $derived(currentPath.startsWith('/admin/coupon'));
</script>

<aside
	class="admin-sidebar bg-white text-slate-700 border-r border-slate-200/90 flex flex-col justify-between transition-all duration-300 z-50 fixed md:sticky top-0 h-screen shrink-0 shadow-sm {collapsed ? 'w-20' : 'w-72'} {mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}"
>
	<!-- Fixed Top Header Section of Sidebar (Always Sticky, Never Scrolls) -->
	<div class="shrink-0 bg-white z-20">
		<!-- Header (Haq Plus Store Brand + <> Toggle Button) -->
		<div class="h-16 md:h-20 flex items-center {collapsed ? 'justify-center flex-col gap-2.5 py-3' : 'justify-between px-5'} border-b border-slate-100">
			{#if !collapsed}
				<a href="/admin" class="flex items-center gap-3 group">
					<div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#5845eb] via-[#7c3aed] to-[#9333ea] p-[1.5px] shadow-md shadow-indigo-600/20 transition-transform group-hover:scale-105">
						<div class="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
							<Flame class="w-5 h-5 text-[#5845eb]" />
						</div>
					</div>
					
					<div class="flex flex-col">
						<div class="flex items-center gap-1.5">
							<span class="font-['Outfit'] font-black text-lg text-slate-900 tracking-wide">{page.data?.websiteInfo?.websiteName || 'Haq Plus'}</span>
							<span class="px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-200">
								PRO
							</span>
						</div>
						<span class="text-[11px] text-slate-400 font-mono -mt-0.5">{page.url.host}</span>
					</div>
				</a>

				<div class="flex items-center gap-1.5">
					<!-- Desktop <> Toggle Button -->
					<button
						type="button"
						onclick={() => (collapsed = true)}
						class="hidden md:flex w-9 h-9 rounded-2xl border border-slate-200/90 items-center justify-center text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer"
						title="সাইডবার সংকুচিত করুন"
						aria-label="Collapse sidebar"
					>
						<svg class="w-4 h-4 text-slate-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
							<polyline points="16 18 22 12 16 6" />
							<polyline points="8 6 2 12 8 18" />
						</svg>
					</button>

					<!-- Mobile Close Button (X) -->
					<button
						type="button"
						onclick={() => (mobileOpen = false)}
						class="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
						aria-label="Close sidebar"
					>
						<X class="w-5 h-5" />
					</button>
				</div>
			{:else}
				<!-- Collapsed Mode Header -->
				<div class="flex flex-col items-center gap-2.5 py-3">
					<div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#5845eb] via-[#7c3aed] to-[#9333ea] p-[1.5px] shadow-sm">
						<div class="w-full h-full bg-white rounded-[14px] flex items-center justify-center">
							<Flame class="w-5 h-5 text-[#5845eb]" />
						</div>
					</div>
					<button
						type="button"
						onclick={() => (collapsed = false)}
						class="w-9 h-9 rounded-2xl border border-slate-200/90 flex items-center justify-center text-slate-900 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer"
						title="সাইডবার প্রসারিত করুন"
						aria-label="Expand sidebar"
					>
						<svg class="w-4 h-4 text-slate-900" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
							<polyline points="16 18 22 12 16 6" />
							<polyline points="8 6 2 12 8 18" />
						</svg>
					</button>
				</div>
			{/if}
		</div>

		<!-- Quick Global Search (Visible when expanded) -->
		{#if !collapsed}
			<div class="p-3 pb-2 border-b border-slate-100/60 bg-white">
				<button
					type="button"
					onclick={() => adminSearch.open(orderSearchQuery)}
					class="w-full relative text-left cursor-pointer group block"
					title="গ্লোবাল সার্চ খুলুন (Ctrl + K)"
				>
					<Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-[#5845eb] transition-colors" />
					<input
						type="text"
						readonly
						placeholder="অর্ডার বা কাস্টমার খুঁজুন..."
						bind:value={orderSearchQuery}
						tabindex="-1"
						class="w-full bg-slate-50 group-hover:bg-slate-100/90 border border-slate-200/90 rounded-2xl pl-10 pr-14 py-2 text-xs text-slate-800 placeholder-slate-400 cursor-pointer focus:outline-none focus:border-[#5845eb] transition-all shadow-2xs pointer-events-none"
					/>
					<div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none">
						<kbd class="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-white border border-slate-200 text-slate-400 rounded-md shadow-2xs">Ctrl</kbd>
						<kbd class="px-1 py-0.5 text-[9px] font-mono font-bold bg-white border border-slate-200 text-slate-400 rounded-md shadow-2xs">K</kbd>
					</div>
				</button>
			</div>
		{/if}
	</div>

	<!-- Scrollable Navigation Links Menu -->
	<div class="flex-1 flex flex-col min-h-0 overflow-y-auto no-scrollbar">
		<nav class="p-3 space-y-1.5 font-['Anek_Bangla',sans-serif]">
			<!-- 0. Exclusive Mother HQ Menu (Compiled ONLY in Test Dashboard, strictly Owner-only) -->
			{#if HAS_MOTHER_HQ && data?.currentAdmin?.role === 'Owner'}
				<a
					href="/admin/hq"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-black text-[15px] mb-2 border {isHqActive
						? 'bg-gradient-to-r from-amber-500 to-amber-600 text-amber-950 border-amber-400 shadow-md'
						: 'bg-amber-50/90 text-amber-950 border-amber-200 hover:bg-amber-100'}"
					title="Mother HQ Control Center"
				>
					<div class="flex items-center gap-3.5">
						<Crown class="w-5 h-5 shrink-0 fill-amber-500 text-amber-900" />
						{#if !collapsed}
							<span>Mother HQ</span>
						{/if}
					</div>
					{#if !collapsed}
						<span class="text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-950 text-amber-300">
							MASTER
						</span>
					{/if}
				</a>
			{/if}
			
			<!-- 1. Dashboard Dropdown (With Overview, My Activity, Bot Activity) -->
			{#if canSeeMenu('dashboard')}
				<div class="space-y-1 relative">
					<div
						class="w-full flex items-center {collapsed ? 'justify-center' : 'justify-between'} rounded-2xl transition-all font-semibold text-[15px] {isDashboardGroupActive
							? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
							: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					>
						<button
							type="button"
							onclick={() => handleParentClick('dashboard', '/admin')}
							class="flex-1 flex items-center gap-3.5 {collapsed ? 'p-3 justify-center' : 'px-4 py-3.5'} text-left cursor-pointer transition-colors"
							title="Dashboard"
						>
							<svg class="w-5 h-5 shrink-0 {isDashboardGroupActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="currentColor">
								<rect x="3" y="3" width="7.5" height="7.5" rx="2" />
								<rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
								<rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
								<rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
							</svg>
							{#if !collapsed}
								<span>Dashboard</span>
							{/if}
						</button>
						{#if !collapsed}
							<button
								type="button"
								onclick={(e) => {
									e.stopPropagation();
									toggleSubmenu('dashboard');
								}}
								class="px-3.5 py-3.5 flex items-center justify-center cursor-pointer rounded-r-2xl transition-colors {isDashboardGroupActive ? 'hover:bg-white/10' : 'hover:bg-slate-200/50'}"
								aria-label="Toggle Dashboard submenu"
								title="টগল সাবমেনু"
							>
								<ChevronDown class="w-4 h-4 transition-transform duration-200 {isDashboardOpen ? 'rotate-180' : ''} {isDashboardGroupActive ? 'text-white' : 'text-slate-400'}" />
							</button>
						{/if}
					</div>

					<!-- Dashboard Submenu -->
					{#if !collapsed && isDashboardOpen}
						<div class="pl-4 pr-1 py-1 space-y-1 ml-4 my-1 animate-in fade-in duration-150 text-sm">
							<!-- 1. Overview -->
							<a
								href="/admin"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Overview</span>
							</a>

							<!-- 2. My Activity -->
							<a
								href="/admin/my-activity"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/my-activity'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/my-activity' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>My Activity</span>
							</a>

							<!-- 3. Visitor Analytics -->
							<a
								href="/admin/visitors"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/visitors'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<div class="flex items-center gap-2.5">
									<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/visitors' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
									<span>Visitor Analytics</span>
								</div>
								<span class="flex items-center gap-1 text-[9.5px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200">
									<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
									Live
								</span>
							</a>

							<!-- 4. Bot Activity -->
							<a
								href="/admin/bot-activity"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/bot-activity'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/bot-activity' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Bot Activity</span>
							</a>
						</div>
					{/if}
				</div>
			{/if}

			<!-- 2. Orders Dropdown -->
			{#if canSeeMenu('orders')}
				<div class="space-y-1 relative">
					<div
						class="w-full flex items-center {collapsed ? 'justify-center' : 'justify-between'} rounded-2xl transition-all font-semibold text-[15px] {isOrdersActive
							? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
							: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					>
						<button
							type="button"
							onclick={() => handleParentClick('orders', '/admin/orders')}
							class="flex-1 flex items-center gap-3.5 {collapsed ? 'p-3 justify-center' : 'px-4 py-3.5'} text-left cursor-pointer transition-colors"
							title="Orders"
						>
							<svg class="w-5 h-5 shrink-0 {isOrdersActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="currentColor">
								<path fill-rule="evenodd" clip-rule="evenodd" d="M6 5C4.89543 5 4 5.89543 4 7L3.1 17C2.98 18.3 3.99 19.5 5.3 19.5H18.7C20.01 19.5 21.02 18.3 20.9 17L20 7C20 5.89543 19.1046 5 18 5H6ZM8 8C8 7.44772 8.44772 7 9 7H15C15.5523 7 16 7.44772 16 8C16 10.2091 14.2091 12 12 12C9.79086 12 8 10.2091 8 8Z" />
							</svg>
							{#if !collapsed}
								<span>Orders</span>
							{/if}
						</button>
						{#if !collapsed}
							<div class="flex items-center gap-1 pr-2">
								<span class="text-xs font-bold px-2 py-0.5 rounded-full {isOrdersActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
									{(counts?.web ?? 0) + (counts?.orderList ?? 0) + (counts?.incomplete ?? 0)}
								</span>
								<button
									type="button"
									onclick={(e) => {
										e.stopPropagation();
										toggleSubmenu('orders');
									}}
									class="p-1.5 flex items-center justify-center cursor-pointer rounded-lg transition-colors {isOrdersActive ? 'hover:bg-white/10' : 'hover:bg-slate-200/50'}"
									aria-label="Toggle Orders submenu"
									title="টগল সাবমেনু"
								>
									<ChevronDown class="w-4 h-4 transition-transform duration-200 {isOrdersOpen ? 'rotate-180' : ''} {isOrdersActive ? 'text-white' : 'text-slate-400'}" />
								</button>
							</div>
						{/if}
					</div>

					<!-- Orders Submenu -->
					{#if !collapsed && isOrdersOpen}
						<div class="pl-3 pr-1 py-1 space-y-1 border-l-2 border-slate-100 ml-6 my-1 animate-in fade-in duration-150">
							<!-- 1. New Order (Manual) -->
							<a
								href="/admin/orders/new"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders/new'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span>New Order</span>
								<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
									Manual
								</span>
							</a>

							<!-- 2. Web Orders -->
							<a
								href="/admin/orders"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span>Web Orders</span>
								<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
									{counts?.web ?? 0}
								</span>
							</a>

							<!-- 3. Incomplete Orders (NEW) -->
							<a
								href="/admin/orders/incomplete"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders/incomplete'
									? 'bg-amber-50 text-amber-800 font-bold border border-amber-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-amber-800 hover:bg-amber-50/50'}"
							>
								<div class="flex items-center gap-1.5">
									<span>Incomplete Orders</span>
								</div>
								{#if (counts?.incomplete ?? 0) > 0}
									<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200/90">
										{counts?.incomplete ?? 0}
									</span>
								{/if}
							</a>

							<!-- 4. Order List -->
							<a
								href="/admin/orders/list"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders/list'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span>Order List</span>
								<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
									{counts?.orderList ?? 0}
								</span>
							</a>

							<!-- 4. Pre-Orders -->
							<a
								href="/admin/orders/pre"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders/pre'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span>Pre-Orders</span>
								{#if (counts?.preOrders ?? 0) > 0}
									<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
										{counts?.preOrders ?? 0}
									</span>
								{/if}
							</a>

							<!-- 5. Trash -->
							<a
								href="/admin/orders/trash"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all {currentPath === '/admin/orders/trash'
									? 'bg-rose-50 text-rose-700 font-bold border border-rose-200 shadow-2xs'
									: 'text-slate-600 hover:text-rose-600 hover:bg-rose-50/60'}"
							>
								<span>Trash</span>
								{#if (counts?.trashed ?? 0) > 0}
									<span class="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
										{counts?.trashed ?? 0}
									</span>
								{/if}
							</a>
						</div>
					{/if}
				</div>
			{/if}

			<!-- Courier Hub -->
			{#if canSeeMenu('courier')}
				<a
					href="/admin/courier"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isCourierActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="কুরিয়ার হাব (Courier Hub)"
				>
					<div class="flex items-center gap-3.5">
						<Truck class="w-5 h-5 shrink-0 {isCourierActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
						{#if !collapsed}
							<span>কুরিয়ার হাব</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="courier" allowedMenus={planAllowedMenus} active={isCourierActive} />
							<span class="text-[11px] font-bold px-2 py-0.5 rounded-full {isCourierActive ? 'bg-white/25 text-white' : 'bg-indigo-50 text-[#5845eb]'}">
								Hub
							</span>
						</div>
					{/if}
				</a>
			{/if}

			<!-- 3. Products -->
			{#if canSeeMenu('products')}
				<a
					href="/admin/products"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isProductsActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Products"
				>
					<div class="flex items-center gap-3.5">
						<Package class="w-5 h-5 shrink-0 {isProductsActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
						{#if !collapsed}
							<span>Products</span>
						{/if}
					</div>
					{#if !collapsed}
						<span class="text-xs font-bold px-2 py-0.5 rounded-full {isProductsActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
							{counts?.products ?? 0}
						</span>
					{/if}
				</a>
			{/if}

			<!-- 4. Customization Dropdown -->
			{#if canSeeMenu('customization')}
				<div class="space-y-1 relative">
					<div
						class="w-full flex items-center {collapsed ? 'justify-center' : 'justify-between'} rounded-2xl transition-all font-semibold text-[15px] {isCustomizationActive
							? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
							: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					>
						<button
							type="button"
							onclick={() => handleParentClick('customization', '/admin/customization/carousel')}
							class="flex-1 flex items-center gap-3.5 {collapsed ? 'p-3 justify-center' : 'px-4 py-3.5'} text-left cursor-pointer transition-colors"
							title="Customization"
						>
							<SlidersHorizontal class="w-5 h-5 shrink-0 {isCustomizationActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
							{#if !collapsed}
								<span>Customization</span>
								<ProLockBadge menuId="customization" allowedMenus={planAllowedMenus} active={isCustomizationActive} />
							{/if}
						</button>
						{#if !collapsed}
							<button
								type="button"
								onclick={(e) => {
									e.stopPropagation();
									toggleSubmenu('customization');
								}}
								class="px-3.5 py-3.5 flex items-center justify-center cursor-pointer rounded-r-2xl transition-colors {isCustomizationActive ? 'hover:bg-white/10' : 'hover:bg-slate-200/50'}"
								aria-label="Toggle Customization submenu"
								title="টগল সাবমেনু"
							>
								<ChevronDown class="w-4 h-4 transition-transform duration-200 {isCustomizationOpen ? 'rotate-180' : ''} {isCustomizationActive ? 'text-white' : 'text-slate-400'}" />
							</button>
						{/if}
					</div>

					<!-- Customization Submenu -->
					{#if !collapsed && isCustomizationOpen}
						<div class="pl-4 pr-1 py-1 space-y-1 ml-4 my-1 animate-in fade-in duration-150 text-sm">
							<!-- 1. Carousel -->
							<a
								href="/admin/customization/carousel"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/customization/carousel'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/customization/carousel' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Carousel</span>
							</a>

							<!-- 2. Banner -->
							<a
								href="/admin/customization/banner"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/customization/banner'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/customization/banner' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Banner</span>
							</a>

							<!-- 3. PopUp -->
							<a
								href="/admin/customization/popup"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/customization/popup') || currentPath.startsWith('/admin/customization/all-popup')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/customization/popup') || currentPath.startsWith('/admin/customization/all-popup') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>PopUp</span>
							</a>

							<!-- 4. Website Information -->
							<a
								href="/admin/customization/website-information"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/customization/website-information'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath === '/admin/customization/website-information' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Website Information</span>
							</a>

							<!-- 5. Theme View -->
							<a
								href="/admin/customization/theme-view"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath === '/admin/customization/theme-view' || currentPath.startsWith('/admin/customization/theme-view')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/customization/theme-view') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Theme View</span>
							</a>
						</div>
					{/if}
				</div>
			{/if}

			<!-- 5. Settings -->
			{#if canSeeMenu('settings')}
				<a
					href="/admin/settings"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isSettingsActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Settings"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isSettingsActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="currentColor">
							<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.5a2.25 2.25 0 0 0-2.228 1.93l-.11.758a1.25 1.25 0 0 1-1.385.992l-.75-.12a2.25 2.25 0 0 0-2.476 1.155l-.65 1.126a2.25 2.25 0 0 0 .428 2.7l.557.53a1.25 1.25 0 0 1 0 1.706l-.557.53a2.25 2.25 0 0 0-.428 2.7l.65 1.126a2.25 2.25 0 0 0 2.476 1.155l.75-.12a1.25 1.25 0 0 1 1.385.992l.11.758a2.25 2.25 0 0 0 2.228 1.93h1.3a2.25 2.25 0 0 0 2.228-1.93l.11-.758a1.25 1.25 0 0 1 1.385-.992l.75.12a2.25 2.25 0 0 0 2.476-1.155l.65-1.126a2.25 2.25 0 0 0-.428-2.7l-.557-.53a1.25 1.25 0 0 1 0-1.706l.557-.53a2.25 2.25 0 0 0 .428-2.7l-.65-1.126a2.25 2.25 0 0 0-2.476-1.155l-.75.12a1.25 1.25 0 0 1-1.385-.992l-.11-.758A2.25 2.25 0 0 0 13.3 2.5h-1.3ZM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
						</svg>
						{#if !collapsed}
							<span>Settings</span>
						{/if}
					</div>
				</a>
			{/if}

			<!-- 6. Catalog Dropdown -->
			{#if canSeeMenu('catalog')}
				<div class="space-y-1 relative">
					<div
						class="w-full flex items-center {collapsed ? 'justify-center' : 'justify-between'} rounded-2xl transition-all font-semibold text-[15px] {isCatalogActive
							? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
							: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					>
						<button
							type="button"
							onclick={() => handleParentClick('catalog', '/admin/catalog/categories')}
							class="flex-1 flex items-center gap-3.5 {collapsed ? 'p-3 justify-center' : 'px-4 py-3.5'} text-left cursor-pointer transition-colors"
							title="Catalog"
						>
							<!-- Catalog Icon matching screenshot -->
							<div class="w-5 h-5 flex items-center justify-center {isCatalogActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}">
								<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="currentColor">
									<rect x="3" y="3" width="7" height="18" rx="2" />
									<rect x="14" y="3" width="7" height="18" rx="2" />
								</svg>
							</div>
							{#if !collapsed}
								<span>Catalog</span>
							{/if}
						</button>

						{#if !collapsed}
							<button
								type="button"
								onclick={(e) => {
									e.stopPropagation();
									toggleSubmenu('catalog');
								}}
								class="px-3.5 py-3.5 flex items-center justify-center cursor-pointer rounded-r-2xl transition-colors {isCatalogActive ? 'hover:bg-white/10' : 'hover:bg-slate-200/50'}"
								aria-label="Toggle Catalog submenu"
								title="টগল সাবমেনু"
							>
								<ChevronDown
									class="w-4 h-4 transition-transform duration-200 {isCatalogOpen ? 'rotate-180' : ''} {isCatalogActive ? 'text-white' : 'text-slate-400'}"
								/>
							</button>
						{/if}
					</div>

					{#if isCatalogOpen && !collapsed}
						<div class="pl-4 pr-1 py-1 space-y-1 text-xs transition-all">
							<!-- 1. Categories -->
							<a
								href="/admin/catalog/categories"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/catalog/categories') || currentPath === '/admin/catalog'
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/catalog/categories') || currentPath === '/admin/catalog' ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Categories</span>
							</a>

							<!-- 2. Sub Categories -->
							<a
								href="/admin/catalog/sub-categories"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/catalog/sub-categories')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/catalog/sub-categories') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Sub Categories</span>
							</a>

							<!-- 3. Child Categories -->
							<a
								href="/admin/catalog/child-categories"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/catalog/child-categories')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/catalog/child-categories') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Child Categories</span>
							</a>

							<!-- 4. Brand -->
							<a
								href="/admin/catalog/brands"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/catalog/brands')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/catalog/brands') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Brand</span>
							</a>

							<!-- 5. Tags -->
							<a
								href="/admin/catalog/tags"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-medium transition-all {currentPath.startsWith('/admin/catalog/tags')
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {currentPath.startsWith('/admin/catalog/tags') ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Tags</span>
							</a>
						</div>
					{/if}
				</div>
			{/if}

			<!-- 7. IP Block -->
			{#if canSeeMenu('ip-block')}
				<a
					href="/admin/ip-block"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isIpBlockActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="IP Block"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isIpBlockActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
							<rect x="2" y="3" width="20" height="14" rx="2" />
							<circle cx="12" cy="10" r="2.5" fill="currentColor" />
							<path d="M8 21h8M12 17v4" stroke-width="2" stroke-linecap="round" />
						</svg>
						{#if !collapsed}
							<span>IP Block</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="ip-block" allowedMenus={planAllowedMenus} active={isIpBlockActive} />
							<span class="text-xs font-bold px-2 py-0.5 rounded-full {isIpBlockActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
								{data?.blockedIpsCount ?? 0}
							</span>
						</div>
					{/if}
				</a>
			{/if}

			<!-- 8. Gallery (My Gallery) -->
			{#if canSeeMenu('gallery')}
				<a
					href="/admin/gallery"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isGalleryActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Gallery"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isGalleryActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
							<circle cx="9" cy="9" r="2" />
							<path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
						</svg>
						{#if !collapsed}
							<span>Gallery</span>
						{/if}
					</div>
					{#if !collapsed}
						<span class="text-xs font-bold px-2 py-0.5 rounded-full {isGalleryActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
							{data?.galleryCount ?? 0}
						</span>
					{/if}
				</a>
			{/if}

			<!-- 9. Customers -->
			{#if canSeeMenu('customers')}
				<a
					href="/admin/customers"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isCustomerActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Customer"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isCustomerActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="currentColor">
							<path d="M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-5.5 8c0-2.5 3-4 5.5-4s5.5 1.5 5.5 4v1h-11v-1Z" />
							<path d="M5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-3 10c0-1.8 1.8-3 3.8-3.4-.5.8-.8 1.8-.8 2.9v1.5H2V18Z" opacity="0.8" />
							<path d="M19 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-1 9.5c0-1.1-.3-2.1-.8-2.9 2 .4 3.8 1.6 3.8 3.4v1H18v-1.5Z" opacity="0.8" />
						</svg>
						{#if !collapsed}
							<span>Customer</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="customers" allowedMenus={planAllowedMenus} active={isCustomerActive} />
							<span class="text-xs font-bold px-2 py-0.5 rounded-full {isCustomerActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
								{data?.customersCount ?? 0}
							</span>
						</div>
					{/if}
				</a>
			{/if}

			<!-- 9a. Reviews -->
			{#if canSeeMenu('reviews')}
				<a
					href="/admin/reviews"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isReviewsActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="রিভিউ ম্যানেজমেন্ট"
				>
					<div class="flex items-center gap-3.5">
						<MessageSquare class="w-5 h-5 shrink-0 {isReviewsActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
						{#if !collapsed}
							<span>রিভিউ</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="reviews" allowedMenus={planAllowedMenus} active={isReviewsActive} />
							{#if (data?.pendingReviewsCount ?? 0) > 0}
								<span class="text-xs font-bold px-2 py-0.5 rounded-full {isReviewsActive ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800'}">
									{data?.pendingReviewsCount ?? 0}
								</span>
							{/if}
						</div>
					{/if}
				</a>
			{/if}

			<!-- 9. Database -->
			{#if canSeeMenu('database')}
				<a
					href="/admin/database"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isDatabaseActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Database & Backup"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isDatabaseActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="currentColor">
							<rect x="4" y="3" width="16" height="18" rx="3.5" />
							<rect x="8" y="7" width="8" height="2" rx="1" fill="white" />
							<rect x="8" y="11" width="8" height="2" rx="1" fill="white" />
							<rect x="8" y="15" width="5" height="2" rx="1" fill="white" />
						</svg>
						{#if !collapsed}
							<span>Database & Backup</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="database" allowedMenus={planAllowedMenus} active={isDatabaseActive} />
							<span class="w-2.5 h-2.5 rounded-full {data?.isD1Connected ? 'bg-emerald-400' : 'bg-amber-400'} ring-4 ring-white/20"></span>
						</div>
					{/if}
				</a>
			{/if}

			<!-- 10. Landing page -->
			{#if canSeeMenu('landing-pages')}
				<a
					href="/admin/landing-pages"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isLandingPagesActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Landing page"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 {isLandingPagesActive ? 'text-white' : 'text-slate-800 group-hover:text-black'} shrink-0" viewBox="0 0 24 24" fill="currentColor">
							<rect x="4" y="4" width="16" height="12" rx="2" />
							<path d="M2 19h20c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1z" />
							<rect x="10" y="13" width="4" height="1.5" rx="0.5" fill="white" />
						</svg>
						{#if !collapsed}
							<span>Landing page</span>
						{/if}
					</div>
					{#if !collapsed}
						<div class="flex items-center gap-1.5">
							<ProLockBadge menuId="landing-pages" allowedMenus={planAllowedMenus} active={isLandingPagesActive} />
							<span class="text-xs font-bold px-2 py-0.5 rounded-full {isLandingPagesActive ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'}">
								{data?.landingPagesCount ?? 0}
							</span>
						</div>
					{/if}
				</a>
			{/if}

			<!-- 11. Daily Target -->
			{#if canSeeMenu('daily-target')}
				<a
					href="/admin/daily-target"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isDailyTargetActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Daily Target"
				>
					<div class="flex items-center gap-3.5">
						<Target class="w-5 h-5 shrink-0 {isDailyTargetActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
						{#if !collapsed}
							<span>Daily Target</span>
						{/if}
					</div>
					{#if !collapsed}
						<ProLockBadge menuId="daily-target" allowedMenus={planAllowedMenus} active={isDailyTargetActive} />
					{/if}
				</a>
			{/if}

			
			<!-- 11b. Coupon -->
			{#if canSeeMenu('coupons')}
				<a
					href="/admin/coupon"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isCouponActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Coupon"
				>
					<div class="flex items-center gap-3.5">
						<Tag class="w-5 h-5 shrink-0 {isCouponActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
						{#if !collapsed}
							<span>Coupon</span>
						{/if}
					</div>
					{#if !collapsed}
						<ProLockBadge menuId="coupons" allowedMenus={planAllowedMenus} active={isCouponActive} />
					{/if}
				</a>
			{/if}

			<!-- 12. Reports Dropdown -->
			{#if canSeeMenu('reports')}
				<div class="space-y-1 relative">
					<div
						class="w-full flex items-center {collapsed ? 'justify-center' : 'justify-between'} rounded-2xl transition-all font-semibold text-[15px] {isReportsActive
							? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
							: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					>
						<button
							type="button"
							onclick={() => handleParentClick('reports', '/admin/reports/daily-business-summary')}
							class="flex-1 flex items-center gap-3.5 {collapsed ? 'p-3 justify-center' : 'px-4 py-3.5'} text-left cursor-pointer transition-colors"
							title="Reports"
						>
							<svg class="w-5 h-5 shrink-0 {isReportsActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
								<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
								<polyline points="14 2 14 8 20 8" />
								<line x1="16" y1="13" x2="8" y2="13" />
								<line x1="16" y1="17" x2="8" y2="17" />
								<line x1="10" y1="9" x2="8" y2="9" />
							</svg>
							{#if !collapsed}
								<span>Reports</span>
								<ProLockBadge menuId="reports" allowedMenus={planAllowedMenus} active={isReportsActive} />
							{/if}
						</button>

						{#if !collapsed}
							<button
								type="button"
								onclick={(e) => {
									e.stopPropagation();
									toggleSubmenu('reports');
								}}
								class="px-3.5 py-3.5 flex items-center justify-center cursor-pointer rounded-r-2xl transition-colors {isReportsActive ? 'hover:bg-white/10' : 'hover:bg-slate-200/50'}"
								aria-label="Toggle Reports submenu"
								title="টগল সাবমেনু"
							>
								<ChevronDown class="w-4 h-4 transition-transform duration-200 {isReportsOpen ? 'rotate-180' : ''} {isReportsActive ? 'text-white' : 'text-slate-400'}" />
							</button>
						{/if}
					</div>

					<!-- Reports Submenu -->
					{#if !collapsed && isReportsOpen}
						<div class="pl-3 pr-1 py-1 space-y-1 border-l-2 border-slate-100 ml-6 my-1 animate-in fade-in duration-150 text-xs">
							<a
								href="/admin/reports/daily-business-summary"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2 px-3 py-2 rounded-xl font-medium transition-all {isDailySummaryActive
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {isDailySummaryActive ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Daily Business Summary</span>
							</a>

							<a
								href="/admin/reports/asset-valuation"
								onclick={() => (mobileOpen = false)}
								class="w-full flex items-center gap-2 px-3 py-2 rounded-xl font-medium transition-all {isAssetValuationActive
									? 'bg-indigo-50 text-[#5845eb] font-bold border border-indigo-200/80 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}"
							>
								<span class="w-1.5 h-1.5 rounded-full {isAssetValuationActive ? 'bg-[#5845eb]' : 'bg-slate-400'}"></span>
								<span>Asset Valuation</span>
							</a>
						</div>
					{/if}
				</div>
			{/if}

			<!-- 13. Admin Control (Owner / Permitted Only) -->
			{#if canSeeMenu('admin-control')}
				<a
					href="/admin/admin-control"
					onclick={() => {
						mobileOpen = false;
						closeAllSubmenus();
					}}
					class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isAdminControlActive
						? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
						: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
					title="Admin Control"
				>
					<div class="flex items-center gap-3.5">
						<svg class="w-5 h-5 shrink-0 {isAdminControlActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<rect x="2" y="5" width="20" height="14" rx="2" />
							<line x1="2" y1="10" x2="22" y2="10" />
							<line x1="6" y1="15" x2="6.01" y2="15" stroke-width="3" />
							<line x1="10" y1="15" x2="10.01" y2="15" stroke-width="3" />
							<line x1="14" y1="15" x2="14.01" y2="15" stroke-width="3" />
							<line x1="18" y1="15" x2="18.01" y2="15" stroke-width="3" />
						</svg>
						{#if !collapsed}
							<span>Admin Control</span>
						{/if}
					</div>
					{#if !collapsed}
						<ProLockBadge menuId="admin-control" allowedMenus={planAllowedMenus} active={isAdminControlActive} />
					{/if}
				</a>
			{/if}

			<!-- 14. Support -->
			<a
				href="/admin/support"
				onclick={() => {
					mobileOpen = false;
					closeAllSubmenus();
				}}
				class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isSupportActive
					? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
					: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
				title="Support"
			>
				<div class="flex items-center gap-3.5">
					<Headphones class="w-5 h-5 shrink-0 {isSupportActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
					{#if !collapsed}
						<span>Support</span>
					{/if}
				</div>
				{#if !collapsed}
					<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="অনলাইন"></span>
				{/if}
			</a>

			<!-- 15. Tutorials -->
			<a
				href="/admin/tutorials"
				onclick={() => {
					mobileOpen = false;
					closeAllSubmenus();
				}}
				class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isTutorialsActive
					? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
					: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
				title="Tutorials"
			>
				<div class="flex items-center gap-3.5">
					<svg class="w-5 h-5 shrink-0 {isTutorialsActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="12" cy="12" r="10" />
						<polygon points="10 8 16 12 10 16 10 8" fill="currentColor" />
					</svg>
					{#if !collapsed}
						<span>Tutorials</span>
					{/if}
				</div>
			</a>

			<!-- 16. New Release -->
			<a
				href="/admin/new-release"
				onclick={() => {
					mobileOpen = false;
					closeAllSubmenus();
				}}
				class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isNewReleaseActive
					? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
					: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
				title="New Release"
			>
				<div class="flex items-center gap-3.5">
					<BadgeCheck class="w-5 h-5 shrink-0 {isNewReleaseActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
					{#if !collapsed}
						<span>New Release</span>
					{/if}
				</div>
			</a>

			<!-- 17. Profile -->
			<a
				href="/admin/profile"
				onclick={() => {
					mobileOpen = false;
					closeAllSubmenus();
				}}
				class="w-full flex items-center {collapsed ? 'justify-center p-3' : 'justify-between px-4 py-3.5'} rounded-2xl transition-all font-semibold text-[15px] {isProfileActive
					? 'bg-[#5845eb] text-white shadow-[0_10px_22px_-4px_rgba(88,69,235,0.38)]'
					: 'text-slate-800 hover:text-black hover:bg-slate-100/70 group'}"
				title="Profile"
			>
				<div class="flex items-center gap-3.5">
					<User class="w-5 h-5 shrink-0 {isProfileActive ? 'text-white' : 'text-slate-800 group-hover:text-black'}" />
					{#if !collapsed}
						<span>Profile</span>
					{/if}
				</div>
			</a>

		</nav>
	</div>

	<!-- Sidebar Footer: Website & Logout Actions (Exact Match to User Mockup) -->
	<div class="p-3 border-t border-slate-100 bg-white">
		{#if !collapsed}
			<div class="flex items-center gap-2">
				<!-- ওয়েবসাইট বাটন -->
				<a
					href="/"
					target="_blank"
					onclick={() => { mobileOpen = false; }}
					class="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-all shadow-2xs group"
					title="ওয়েবসাইট দেখুন"
				>
					<Eye class="w-4 h-4 text-slate-800 group-hover:scale-105 transition-transform" />
					<span>ওয়েবসাইট</span>
				</a>

				<!-- লগআউট বাটন -->
				<button
					type="button"
					onclick={async () => {
						closeAllSubmenus();
						const confirmed = await confirmModal({
							title: 'লগআউট নিশ্চিতকরণ',
							message: 'আপনি কি নিশ্চিত যে আপনার অ্যাডমিন সেশন থেকে লগআউট করতে চান?',
							confirmText: 'হ্যাঁ, লগআউট করুন',
							variant: 'destructive',
							icon: 'alert'
						});
						if (confirmed) {
							try {
								await adminCall.unsubscribeAdminPush();
								await fetch('/auth/admin-login?/logout', { method: 'POST', body: new FormData() });
							} catch {}
							toast.success('সফলভাবে লগআউট করা হয়েছে');
							window.location.replace('/auth/admin-login');
						}
					}}
					class="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition-all border border-rose-100/60 cursor-pointer group"
					title="লগআউট"
				>
					<LogOut class="w-4 h-4 text-rose-600 group-hover:scale-105 transition-transform" />
					<span>লগআউট</span>
				</button>
			</div>
		{:else}
			<div class="flex flex-col items-center gap-2">
				<a
					href="/"
					target="_blank"
					class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-2xs"
					title="ওয়েবসাইট দেখুন"
				>
					<Eye class="w-4.5 h-4.5" />
				</a>
				<button
					type="button"
					onclick={async () => {
						closeAllSubmenus();
						const confirmed = await confirmModal({
							title: 'লগআউট নিশ্চিতকরণ',
							message: 'আপনি কি নিশ্চিত যে আপনার অ্যাডমিন সেশন থেকে লগআউট করতে চান?',
							confirmText: 'হ্যাঁ, লগআউট করুন',
							variant: 'destructive',
							icon: 'alert'
						});
						if (confirmed) {
							try {
								await adminCall.unsubscribeAdminPush();
								await fetch('/auth/admin-login?/logout', { method: 'POST', body: new FormData() });
							} catch {}
							toast.success('সফলভাবে লগআউট করা হয়েছে');
							window.location.replace('/auth/admin-login');
						}
					}}
					class="w-10 h-10 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition-colors cursor-pointer border border-rose-100/60 shadow-2xs"
					title="লগআউট"
				>
					<LogOut class="w-4.5 h-4.5" />
				</button>
				<button
					type="button"
					onclick={() => (collapsed = false)}
					class="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
					title="সাইডবার খুলুন"
				>
					<PanelLeftOpen class="w-4.5 h-4.5" />
				</button>
			</div>
		{/if}
	</div>
</aside>
