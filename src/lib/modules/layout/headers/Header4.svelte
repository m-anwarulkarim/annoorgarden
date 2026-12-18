<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import {
		Search,
		User,
		ShoppingBag,
		Menu,
		X,
		LayoutGrid,
		ChevronDown,
		ChevronRight,
		Phone,
		Sparkles,
		Gem
	} from 'lucide-svelte';
	import { DEFAULT_HEADER_DATA } from './data';

	interface Props {
		user?: { name?: string; email?: string; image?: string | null } | null;
		onOpenAuth?: () => void;
	}

	let { user = null, onOpenAuth = () => {} }: Props = $props();

	interface SubCategory {
		id: string;
		slug: string;
		name: string;
	}

	interface NavCategory {
		id: string;
		slug: string;
		name: string;
		icon: string;
		subCategories: SubCategory[];
	}

	// গ্লোবাল page.data থেকে স্টোর কনফিগ ও লাইভ ক্যাটাগরি রিড করা
	const websiteInfo = $derived(page.data?.websiteInfo);
	const storeConfig = $derived(page.data?.storeConfig);
	const storeName = $derived(
		websiteInfo?.websiteName || DEFAULT_HEADER_DATA.brandName || 'Store'
	);
	const logoUrl = $derived(websiteInfo?.logoUrl || '');
	const announcementText = $derived(
		storeConfig?.announcementText || DEFAULT_HEADER_DATA.announcementText
	);
	const hotlinePhone = $derived(
		storeConfig?.hotlinePhone || DEFAULT_HEADER_DATA.phoneHotline
	);
	const effectiveUser = $derived(user || page.data?.user || null);

	const navCategories = $derived.by<NavCategory[]>(() => {
		const dbCats = page.data?.categories;
		if (Array.isArray(dbCats) && dbCats.length > 0) {
			return dbCats.map((c: any) => ({
				id: String(c.id),
				slug: String(c.slug || c.id),
				name: String(c.name),
				icon: c.icon || '',
				subCategories: Array.isArray(c.subCategories) ? c.subCategories : []
			}));
		}
		return [];
	});

	// ইউআই স্টেটস
	let searchQuery = $state('');
	let isMobileMenuOpen = $state(false);
	let isMobileSearchOpen = $state(false);
	let expandedMobileCatId = $state<string | null>(null);

	// আনক্লিপড ফ্লোটিং পপওভার স্টেট (সাব-ক্যাটাগরি ও মেগা ক্যাটাগরি ড্রপডাউন)
	let openSubcatId = $state<string | null>(null);
	let subcatPos = $state<{ left: number; top: number }>({ left: 0, top: 0 });
	let isAllCatsOpen = $state(false);
	let allCatsPos = $state<{ left: number; top: number }>({ left: 0, top: 0 });
	let closeTimer: ReturnType<typeof setTimeout> | null = null;

	function clearCloseTimer() {
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
	}

	function scheduleCloseMenus() {
		clearCloseTimer();
		closeTimer = setTimeout(() => {
			openSubcatId = null;
			isAllCatsOpen = false;
		}, 140);
	}

	function openSubcatMenu(cat: NavCategory, el: HTMLElement) {
		if (!cat.subCategories.length) {
			openSubcatId = null;
			return;
		}
		clearCloseTimer();
		isAllCatsOpen = false;
		const rect = el.getBoundingClientRect();
		const menuWidth = 210;
		subcatPos = {
			left: Math.min(
				Math.max(12, rect.left + rect.width / 2 - menuWidth / 2),
				window.innerWidth - menuWidth - 12
			),
			top: rect.bottom + 8
		};
		openSubcatId = cat.id;
	}

	function toggleAllCatsMenu(el: HTMLElement) {
		clearCloseTimer();
		openSubcatId = null;
		if (isAllCatsOpen) {
			isAllCatsOpen = false;
			return;
		}
		const rect = el.getBoundingClientRect();
		const panelWidth = Math.min(520, window.innerWidth - 24);
		allCatsPos = {
			left: Math.min(Math.max(12, rect.left), window.innerWidth - panelWidth - 12),
			top: rect.bottom + 10
		};
		isAllCatsOpen = true;
	}

	// অ্যাক্টিভ রাউট ডিটেকশন
	const currentPath = $derived(page.url.pathname);
	const currentSearch = $derived(page.url.search);
	const currentCategoryParam = $derived(page.url.searchParams.get('category') || '');

	function isMenuItemActive(href: string): boolean {
		if (href === '/') return currentPath === '/';
		return `${currentPath}${currentSearch}` === href || currentPath === href;
	}

	function isCategoryActive(slug: string): boolean {
		return (
			currentPath === `/categories/${slug}` ||
			currentPath === `/catalog/${slug}` ||
			currentCategoryParam === slug
		);
	}

	function formatCartTotal(value: number): string {
		return Number(value || 0).toLocaleString('en-IN');
	}

	function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		const q = searchQuery.trim();
		isMobileSearchOpen = false;
		isMobileMenuOpen = false;
		if (!q) {
			goto('/catalog/all-product');
			return;
		}
		goto(`/catalog/all-product?search=${encodeURIComponent(q)}`);
	}

	function handleAccountAction() {
		if (effectiveUser) {
			goto('/account');
		} else {
			goto('/auth/login');
		}
	}
</script>

<!-- Header 4: Floating Layered Glassmorphic Capsule Header (shadcn-svelte + Svelte 5) -->
<header class="sticky top-0 z-40 w-full font-['Anek_Bangla',sans-serif]">
	<!-- 1. Top Slim Deep-Emerald Announcement & Hotline Ribbon -->
	<div class="bg-[#0d3b2e] text-emerald-50/95 border-b border-white/10">
		<div
			class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-8 sm:h-9 flex items-center justify-center sm:justify-between gap-3 text-[10.5px] sm:text-xs"
		>
			<div class="flex items-center gap-1.5 font-medium truncate">
				<Sparkles class="h-3.5 w-3.5 shrink-0 text-amber-300" />
				<span class="truncate">{announcementText}</span>
			</div>

			<div class="hidden sm:flex items-center gap-4 shrink-0 text-emerald-100/90 font-medium">
				<a
					href="tel:{hotlinePhone}"
					class="inline-flex items-center gap-1.5 hover:text-white transition-colors"
				>
					<Phone class="h-3 w-3 text-emerald-300" />
					<span>হটলাইন: {hotlinePhone}</span>
				</a>
				<span class="h-3 w-px bg-white/20" aria-hidden="true"></span>
				<a href="/contact" class="hover:text-white transition-colors">কাস্টমার সাপোর্ট</a>
			</div>
		</div>
	</div>

	<!-- 2. Floating Double-Layered Glassmorphic Capsule Island -->
	<div class="w-full bg-gradient-to-b from-white/75 to-transparent backdrop-blur-xs pt-2 pb-1.5 sm:pt-2.5 sm:pb-2">
		<div class="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
			<div
				class="rounded-[22px] sm:rounded-[34px] border border-white/95 bg-[#e6ece9]/85 backdrop-blur-xl p-1 sm:p-1.5 ring-1 ring-slate-200/85 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.12)]"
			>
				<!-- Upper Crisp White Pill Bar -->
				<div
					class="flex items-center justify-between gap-2 sm:gap-3.5 rounded-[17px] sm:rounded-full bg-white px-2.5 sm:px-4 lg:px-5 h-13 sm:h-15 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.06)]"
				>
					<!-- Left: Mobile Hamburger + Brand Logo + Desktop Categories Pill -->
					<div class="flex items-center gap-2 sm:gap-3.5 min-w-0">
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onclick={() => (isMobileMenuOpen = true)}
							aria-label="মেনু খুলুন"
							class="lg:hidden h-9 w-9 shrink-0 rounded-full text-slate-700 hover:bg-slate-100 cursor-pointer"
						>
							<Menu class="h-5 w-5" />
						</Button>

						<a href="/" class="flex items-center gap-2 sm:gap-2.5 group shrink-0 min-w-0">
							{#if logoUrl}
								<img
									src={logoUrl}
									alt={storeName}
									class="h-8 sm:h-9 w-auto max-w-[120px] sm:max-w-[145px] object-contain"
								/>
							{:else}
								<div
									class="flex h-8.5 w-8.5 sm:h-9.5 sm:w-9.5 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#148f63] to-[#0b4634] text-white shadow-xs group-hover:scale-105 transition-transform"
								>
									<Gem class="h-4.5 w-4.5 sm:h-5 sm:w-5" />
								</div>
							{/if}
							<span
								class="truncate text-base sm:text-xl font-black uppercase tracking-tight text-[#14171a] font-['Outfit','Anek_Bangla',sans-serif] max-w-[115px] sm:max-w-[180px]"
							>
								{storeName}
							</span>
						</a>

						{#if navCategories.length > 0}
							<button
								type="button"
								onclick={(e) => toggleAllCatsMenu(e.currentTarget)}
								onmouseenter={(e) => {
									clearCloseTimer();
									if (!isAllCatsOpen) toggleAllCatsMenu(e.currentTarget);
								}}
								onmouseleave={scheduleCloseMenus}
								aria-expanded={isAllCatsOpen}
								class="hidden lg:inline-flex items-center gap-2 rounded-full bg-[#ade7c9] hover:bg-[#9adebc] text-[#0b392b] h-10 px-4 text-xs font-bold transition-colors shrink-0 cursor-pointer"
							>
								<LayoutGrid class="h-4 w-4 fill-[#0b392b]/15" />
								<span>ক্যাটাগরি</span>
								<ChevronDown
									class="h-3.5 w-3.5 transition-transform duration-200 {isAllCatsOpen
										? 'rotate-180'
										: ''}"
								/>
							</button>
						{/if}
					</div>

					<!-- Center: Desktop Pill Search Capsule -->
					<form
						onsubmit={handleSearchSubmit}
						class="hidden md:flex flex-1 max-w-md lg:max-w-lg items-center rounded-full border border-slate-200/90 bg-[#f4f6f5] focus-within:bg-white focus-within:border-[#0f4c3a] focus-within:ring-2 focus-within:ring-[#0f4c3a]/15 h-10.5 pl-4 pr-1 transition-all"
					>
						<input
							type="search"
							bind:value={searchQuery}
							placeholder="পছন্দের পণ্য, ব্র্যান্ড বা ক্যাটাগরি খুঁজুন..."
							aria-label="পণ্য অনুসন্ধান করুন"
							class="w-full bg-transparent text-xs lg:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none pr-2"
						/>
						<button
							type="submit"
							aria-label="সার্চ করুন"
							class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#0d3f30] hover:bg-[#092b21] text-white shadow-2xs transition-colors cursor-pointer active:scale-95"
						>
							<Search class="h-4 w-4 stroke-[2.25]" />
						</button>
					</form>

					<!-- Right: Mobile Search Toggle + Sign In Pill + Dark Cart Capsule -->
					<div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
						<!-- Mobile Search Trigger -->
						<Button
							type="button"
							variant="outline"
							size="icon"
							onclick={() => (isMobileSearchOpen = !isMobileSearchOpen)}
							aria-label="সার্চ বার খুলুন"
							class="md:hidden h-9 w-9 rounded-full border-slate-200/90 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
						>
							{#if isMobileSearchOpen}
								<X class="h-4 w-4" />
							{:else}
								<Search class="h-4 w-4" />
							{/if}
						</Button>

						<!-- Account / Sign In Pill -->
						<Button
							type="button"
							variant="outline"
							onclick={handleAccountAction}
							aria-label={effectiveUser ? 'প্রোফাইল' : 'লগইন'}
							class="h-9 sm:h-10 rounded-full border-slate-200/90 bg-white hover:bg-slate-50 text-slate-800 px-2.5 sm:px-4 text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
						>
							<User class="h-4 w-4 text-[#0d3f30]" />
							<span class="hidden sm:inline max-w-[85px] truncate">
								{effectiveUser ? effectiveUser.name?.split(' ')[0] || 'প্রোফাইল' : 'লগইন'}
							</span>
						</Button>

						<!-- Dark-Charcoal Cart Capsule with Coral Count Badge & Live ৳ Total -->
						<Button
							type="button"
							onclick={() => cart.toggleCart()}
							aria-label="কার্ট দেখুন"
							class="h-9 sm:h-10 rounded-full bg-[#252830] hover:bg-[#17191f] text-white px-3 sm:px-4 flex items-center gap-2 sm:gap-2.5 shadow-sm transition-all cursor-pointer active:scale-95"
						>
							<span class="relative inline-flex items-center">
								<ShoppingBag class="h-4 w-4 stroke-[2]" />
								{#if cart.totalQuantity > 0}
									<span
										class="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#eb5e48] text-white text-[9.5px] font-extrabold flex items-center justify-center shadow-2xs"
									>
										{cart.totalQuantity}
									</span>
								{/if}
							</span>
							<span
								class="text-[11px] sm:text-xs font-extrabold tracking-tight font-['Outfit','Anek_Bangla',sans-serif]"
							>
								৳{formatCartTotal(cart.totalPrice)}
							</span>
						</Button>
					</div>
				</div>

				<!-- Mobile Expandable Pill Search Bar (Appears cleanly inside capsule when tapped) -->
				{#if isMobileSearchOpen}
					<div class="md:hidden px-1.5 pt-2 pb-1">
						<form
							onsubmit={handleSearchSubmit}
							class="flex items-center rounded-full border border-white/90 bg-white h-10 pl-3.5 pr-1 shadow-xs"
						>
							<input
								type="search"
								bind:value={searchQuery}
								placeholder="পণ্য বা ক্যাটাগরি খুঁজুন..."
								aria-label="পণ্য অনুসন্ধান করুন"
								class="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none pr-2"
							/>
							<button
								type="submit"
								aria-label="সার্চ করুন"
								class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d3f30] text-white cursor-pointer"
							>
								<Search class="h-3.5 w-3.5" />
							</button>
						</form>
					</div>
				{/if}

				<!-- Lower Recessed Sub-Navigation & Dynamic Category Ribbon -->
				<nav
					aria-label="প্রধান ন্যাভিগেশন ও ক্যাটাগরি"
					class="px-2 sm:px-4 pt-1.5 pb-1 overflow-x-auto no-scrollbar"
				>
					<ul
						class="flex items-center lg:justify-center gap-1 sm:gap-1.5 whitespace-nowrap text-[11.5px] sm:text-[12.5px] font-semibold text-slate-700 w-max lg:w-full mx-auto"
					>
						<!-- Core Menu Items (Home, All Products, Hot Deals HOT, New NEW) -->
						{#each DEFAULT_HEADER_DATA.menuItems.slice(0, 4) as item}
							{@const active = isMenuItemActive(item.href)}
							<li class="shrink-0">
								<a
									href={item.href}
									class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-all {active
										? 'bg-white/90 text-slate-950 shadow-2xs ring-1 ring-white'
										: 'hover:bg-white/60 hover:text-slate-950'}"
								>
									<span>{item.label}</span>
									{#if item.badge}
										<Badge
											variant="secondary"
											class="rounded-full border-0 px-1.5 py-0 text-[9px] font-extrabold uppercase leading-4 {item.badge.toUpperCase() ===
											'HOT'
												? 'bg-[#eb5e48] text-white'
												: 'bg-[#a8ebc7] text-[#0b392b]'}"
										>
											{item.badge}
										</Badge>
									{/if}
								</a>
							</li>
						{/each}

						<!-- Dynamic Store Categories with Subcategory Dropdown Support -->
						{#each navCategories.slice(0, 6) as cat (cat.id)}
							{@const hasSubs = cat.subCategories.length > 0}
							{@const isOpen = openSubcatId === cat.id}
							{@const active = isCategoryActive(cat.slug) || isOpen}
							<li
								class="shrink-0"
								onmouseenter={(e) => {
									if (hasSubs) openSubcatMenu(cat, e.currentTarget);
								}}
								onmouseleave={scheduleCloseMenus}
							>
								<a
									href="/categories/{cat.slug}"
									class="inline-flex items-center gap-1 rounded-full px-3 py-1 transition-all {active
										? 'bg-white/90 text-slate-950 shadow-2xs ring-1 ring-white'
										: 'hover:bg-white/60 hover:text-slate-950'}"
								>
									<span>{cat.name}</span>
									{#if hasSubs}
										<ChevronDown
											class="h-3 w-3 opacity-70 transition-transform duration-200 {isOpen
												? 'rotate-180'
												: ''}"
										/>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</nav>
			</div>
		</div>
	</div>
</header>

<!-- Unclipped Floating Glassmorphic Subcategory Popover -->
{#if openSubcatId}
	{@const activeCat = navCategories.find((c) => c.id === openSubcatId)}
	{#if activeCat && activeCat.subCategories.length > 0}
		<div
			role="menu"
			tabindex="-1"
			style="left: {subcatPos.left}px; top: {subcatPos.top}px;"
			onmouseenter={clearCloseTimer}
			onmouseleave={scheduleCloseMenus}
			class="fixed z-50 w-[210px] pt-1"
		>
			<div
				class="relative rounded-2xl border border-white/85 bg-[#eaeeec]/92 backdrop-blur-xl p-2 shadow-[0_18px_40px_-10px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/80"
			>
				<!-- Subtle Top Pointer Diamond -->
				<span
					aria-hidden="true"
					class="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border-t border-l border-white/90 bg-[#eaeeec]"
				></span>

				<div class="relative z-10 space-y-1">
					{#each activeCat.subCategories as sub (sub.id)}
						<a
							href="/categories/{sub.slug}"
							onclick={() => (openSubcatId = null)}
							class="block rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-white hover:text-[#0d3f30] hover:shadow-2xs transition-all"
						>
							{sub.name}
						</a>
					{/each}
				</div>
			</div>
		</div>
	{/if}
{/if}

<!-- Unclipped Floating All-Categories Mega Popover (Desktop 'Categories ▾' Pill) -->
{#if isAllCatsOpen && navCategories.length > 0}
	<div
		role="menu"
		tabindex="-1"
		style="left: {allCatsPos.left}px; top: {allCatsPos.top}px;"
		onmouseenter={clearCloseTimer}
		onmouseleave={scheduleCloseMenus}
		class="fixed z-50 w-[min(520px,calc(100vw-24px))]"
	>
		<div
			class="rounded-3xl border border-white/90 bg-white/95 backdrop-blur-xl p-4 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.20)] ring-1 ring-slate-200/85"
		>
			<div class="mb-3 flex items-center justify-between px-1">
				<span class="text-xs font-extrabold uppercase tracking-wider text-slate-400">
					সকল ক্যাটাগরি
				</span>
				<a
					href="/catalog/all-category"
					onclick={() => (isAllCatsOpen = false)}
					class="text-xs font-bold text-[#0f4c3a] hover:underline"
				>
					সবগুলো দেখুন →
				</a>
			</div>

			<div class="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
				{#each navCategories as cat (cat.id)}
					<a
						href="/categories/{cat.slug}"
						onclick={() => (isAllCatsOpen = false)}
						class="group flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-[#f7f9f8] hover:bg-[#e8f6ef] hover:border-[#b7e4ce] p-2.5 transition-all"
					>
						<div class="flex items-center gap-2.5 min-w-0">
							<span
								class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-base shadow-2xs"
							>
								{cat.icon}
							</span>
							<div class="min-w-0">
								<p
									class="truncate text-xs font-bold text-slate-800 group-hover:text-[#0b392b]"
								>
									{cat.name}
								</p>
								{#if cat.subCategories.length > 0}
									<p class="text-[10px] text-slate-400">
										{cat.subCategories.length} সাব-ক্যাটাগরি
									</p>
								{/if}
							</div>
						</div>
						<ChevronRight
							class="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#0b392b] group-hover:translate-x-0.5 transition-all"
						/>
					</a>
				{/each}
			</div>
		</div>
	</div>
{/if}

<!-- Mobile Slide-In Navigation Drawer -->
{#if isMobileMenuOpen}
	<div class="fixed inset-0 z-50 lg:hidden flex font-['Anek_Bangla',sans-serif]">
		<!-- Backdrop -->
		<div
			class="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
			onclick={() => (isMobileMenuOpen = false)}
			onkeydown={(e) => e.key === 'Escape' && (isMobileMenuOpen = false)}
			role="button"
			tabindex="0"
			aria-label="মেনু বন্ধ করুন"
		></div>

		<!-- Drawer Panel -->
		<aside
			class="relative z-10 flex h-full w-[305px] max-w-[86vw] flex-col justify-between bg-[#fafbfa] shadow-2xl animate-in slide-in-from-left duration-200"
		>
			<!-- Drawer Header -->
			<div class="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5">
				<a
					href="/"
					onclick={() => (isMobileMenuOpen = false)}
					class="flex items-center gap-2 min-w-0"
				>
					{#if logoUrl}
						<img src={logoUrl} alt={storeName} class="h-8 w-auto object-contain" />
					{:else}
						<div
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f4c3a] text-white"
						>
							<Gem class="h-4 w-4" />
						</div>
					{/if}
					<span class="truncate text-lg font-black uppercase text-slate-900 font-['Outfit']">
						{storeName}
					</span>
				</a>

				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={() => (isMobileMenuOpen = false)}
					aria-label="বন্ধ করুন"
					class="h-8.5 w-8.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
				>
					<X class="h-4 w-4" />
				</Button>
			</div>

			<!-- Scrollable Drawer Body -->
			<div class="flex-1 overflow-y-auto p-4 space-y-5">
				<!-- Search Inside Drawer -->
				<form
					onsubmit={handleSearchSubmit}
					class="flex items-center rounded-full border border-slate-200 bg-white h-10 pl-3.5 pr-1 shadow-2xs"
				>
					<input
						type="search"
						bind:value={searchQuery}
						placeholder="পণ্য খুঁজুন..."
						class="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none pr-2"
					/>
					<button
						type="submit"
						aria-label="সার্চ"
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d3f30] text-white cursor-pointer"
					>
						<Search class="h-3.5 w-3.5" />
					</button>
				</form>

				<!-- Main Menu Links -->
				<div class="space-y-1">
					<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
						মেনু
					</p>
					{#each DEFAULT_HEADER_DATA.menuItems as item}
						<a
							href={item.href}
							onclick={() => (isMobileMenuOpen = false)}
							class="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-emerald-50/80 hover:text-[#0d3f30] transition-colors"
						>
							<span>{item.label}</span>
							{#if item.badge}
								<Badge
									variant="secondary"
									class="rounded-full border-0 px-2 py-0 text-[9px] font-extrabold {item.badge.toUpperCase() ===
									'HOT'
										? 'bg-[#eb5e48] text-white'
										: 'bg-[#a8ebc7] text-[#0b392b]'}"
								>
									{item.badge}
								</Badge>
							{:else}
								<ChevronRight class="h-3.5 w-3.5 text-slate-400" />
							{/if}
						</a>
					{/each}
				</div>

				<!-- Expandable Store Categories & Subcategories -->
				{#if navCategories.length > 0}
					<div class="space-y-1 border-t border-slate-200/75 pt-4">
						<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
							ক্যাটাগরি সমূহ
						</p>
						{#each navCategories as cat (cat.id)}
							{@const hasSubs = cat.subCategories.length > 0}
							{@const isExpanded = expandedMobileCatId === cat.id}
							<div class="rounded-xl bg-white border border-slate-100 overflow-hidden">
								<div class="flex items-center justify-between">
									<a
										href="/categories/{cat.slug}"
										onclick={() => (isMobileMenuOpen = false)}
										class="flex-1 flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-slate-800 hover:text-[#0d3f30]"
									>
										<span>{cat.icon}</span>
										<span class="truncate">{cat.name}</span>
									</a>
									{#if hasSubs}
										<button
											type="button"
											onclick={() => (expandedMobileCatId = isExpanded ? null : cat.id)}
											aria-label="সাব-ক্যাটাগরি দেখুন"
											class="p-2.5 text-slate-500 hover:text-[#0d3f30] cursor-pointer"
										>
											<ChevronDown
												class="h-4 w-4 transition-transform duration-200 {isExpanded
													? 'rotate-180'
													: ''}"
											/>
										</button>
									{/if}
								</div>

								{#if hasSubs && isExpanded}
									<div class="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 space-y-1">
										{#each cat.subCategories as sub (sub.id)}
											<a
												href="/categories/{sub.slug}"
												onclick={() => (isMobileMenuOpen = false)}
												class="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white hover:text-[#0d3f30] transition-colors"
											>
												{sub.name}
											</a>
										{/each}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Drawer Footer: Account Button + Hotline -->
			<div class="border-t border-slate-200/80 bg-white p-4 space-y-3">
				<Button
					type="button"
					onclick={() => {
						isMobileMenuOpen = false;
						handleAccountAction();
					}}
					class="w-full h-10 rounded-full bg-[#0d3f30] hover:bg-[#092b21] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
				>
					<User class="h-4 w-4" />
					<span>{effectiveUser ? effectiveUser.name || 'আমার প্রোফাইল' : 'লগইন / অ্যাকাউন্ট'}</span>
				</Button>

				<a
					href="tel:{hotlinePhone}"
					class="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0d3f30]"
				>
					<Phone class="h-3.5 w-3.5 text-[#0d3f30]" />
					<span>হটলাইন: {hotlinePhone}</span>
				</a>
			</div>
		</aside>
	</div>
{/if}

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
	.no-scrollbar {
		-ms-overflow-style: none;
		scrollbar-width: none;
	}
</style>
