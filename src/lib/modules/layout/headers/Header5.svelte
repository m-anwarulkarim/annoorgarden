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
		Headphones,
		Phone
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

	// গ্লোবাল স্টোর কনফিগ ও ডাটাবেস ক্যাটাগরি রিড করা
	const websiteInfo = $derived(page.data?.websiteInfo);
	const storeConfig = $derived(page.data?.storeConfig);
	const storeName = $derived(
		websiteInfo?.websiteName || DEFAULT_HEADER_DATA.brandName || 'MONARCH'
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
				image: c.image || '',
				subCategories: Array.isArray(c.subCategories) ? c.subCategories : []
			}));
		}
		return [];
	});

	// সার্চ ও মোবাইল ড্রয়ার স্টেট
	let searchQuery = $state('');
	let selectedSearchCat = $state<{ slug: string; name: string } | null>(null);
	let isMobileMenuOpen = $state(false);
	let isMobileSearchOpen = $state(false);
	let expandedMobileCatId = $state<string | null>(null);

	// আনক্লিপড ফ্লোটিং পপওভার স্টেট (Search Category Filter, Departments Mega Menu, Subcategory Dropdown)
	type ActivePopover = 'search_cats' | 'departments' | 'subcat' | null;
	let activePopover = $state<ActivePopover>(null);
	let activeSubcatId = $state<string | null>(null);
	let popoverPos = $state<{ left: number; top: number }>({ left: 0, top: 0 });
	let closeTimer: ReturnType<typeof setTimeout> | null = null;

	function clearCloseTimer() {
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
	}

	function scheduleClose() {
		clearCloseTimer();
		closeTimer = setTimeout(() => {
			activePopover = null;
			activeSubcatId = null;
		}, 150);
	}

	function openSearchCatPopover(el: HTMLElement) {
		clearCloseTimer();
		if (activePopover === 'search_cats') {
			activePopover = null;
			return;
		}
		const rect = el.getBoundingClientRect();
		const width = 220;
		popoverPos = {
			left: Math.min(Math.max(12, rect.left), window.innerWidth - width - 12),
			top: rect.bottom + 8
		};
		activeSubcatId = null;
		activePopover = 'search_cats';
	}

	function openDepartmentsPopover(el: HTMLElement) {
		clearCloseTimer();
		if (activePopover === 'departments') {
			activePopover = null;
			return;
		}
		const rect = el.getBoundingClientRect();
		const width = Math.min(540, window.innerWidth - 24);
		popoverPos = {
			left: Math.min(Math.max(12, rect.left), window.innerWidth - width - 12),
			top: rect.bottom + 10
		};
		activeSubcatId = null;
		activePopover = 'departments';
	}

	function openSubcatPopover(cat: NavCategory, el: HTMLElement) {
		if (!cat.subCategories.length) {
			if (activePopover === 'subcat') {
				activePopover = null;
				activeSubcatId = null;
			}
			return;
		}
		clearCloseTimer();
		const rect = el.getBoundingClientRect();
		const width = 215;
		popoverPos = {
			left: Math.min(
				Math.max(12, rect.left + rect.width / 2 - width / 2),
				window.innerWidth - width - 12
			),
			top: rect.bottom + 10
		};
		activeSubcatId = cat.id;
		activePopover = 'subcat';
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
		activePopover = null;

		if (selectedSearchCat && q) {
			goto(
				`/catalog/all-product?category=${encodeURIComponent(selectedSearchCat.slug)}&search=${encodeURIComponent(q)}`
			);
		} else if (selectedSearchCat && !q) {
			goto(`/categories/${selectedSearchCat.slug}`);
		} else if (q) {
			goto(`/catalog/all-product?search=${encodeURIComponent(q)}`);
		} else {
			goto('/catalog/all-product');
		}
	}

	function handleAccountAction() {
		if (effectiveUser) {
			goto('/account');
		} else {
			goto('/auth/login');
		}
	}
</script>

<!-- Header 5: Warm-Ivory & Obsidian Floating Dock Mega-Boutique Header (shadcn-svelte + Svelte 5) -->
<header class="sticky top-0 z-40 w-full font-['Anek_Bangla',sans-serif]">
	<!-- 1. Top Warm-Champagne Promo & Utility Bar -->
	<div class="bg-[#efe3d0] border-b border-[#e3d3ba] text-[#2b221b]">
		<div
			class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-8.5 sm:h-9.5 flex items-center justify-center sm:justify-between gap-3 text-[10.5px] sm:text-xs"
		>
			<div class="flex items-center gap-2 min-w-0">
				<Badge
					variant="default"
					class="shrink-0 rounded-full bg-[#b85636] hover:bg-[#b85636] px-2.5 py-0 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-white font-['Outfit',sans-serif]"
				>
					FREE DELIVERY
				</Badge>
				<span class="font-medium truncate">{announcementText}</span>
			</div>

			<div class="hidden sm:flex items-center gap-3.5 shrink-0 font-semibold text-[#3d3127]">
				<a href="/contact" class="hover:text-[#b85636] transition-colors">কাস্টমার কেয়ার</a>
				<span class="h-3 w-px bg-[#cbb99e]" aria-hidden="true"></span>
				<a
					href={effectiveUser ? '/account' : '/catalog/all-product'}
					class="hover:text-[#b85636] transition-colors"
				>
					{effectiveUser ? 'অর্ডার ট্র্যাক' : 'সকল কালেকশন'}
				</a>
			</div>
		</div>
	</div>

	<!-- 2. Main Crisp-White Brand, Split-Filter Search & Action Deck -->
	<div class="bg-white/95 backdrop-blur-md border-b border-slate-100 lg:border-b-0">
		<div
			class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-15 sm:h-19 flex items-center justify-between gap-2.5 sm:gap-5"
		>
			<!-- Left: Mobile Hamburger + Luxury Monogram Brand Logo -->
			<div class="flex flex-1 md:flex-none items-center gap-1.5 sm:gap-3 min-w-0 overflow-hidden">
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={() => (isMobileMenuOpen = true)}
					aria-label="মেনু খুলুন"
					class="lg:hidden h-8 w-8 shrink-0 -ml-1 rounded-xl text-[#1e1a17] hover:bg-[#f5efe4] cursor-pointer"
				>
					<Menu class="h-5 w-5" />
				</Button>

				<a href="/" class="flex items-center gap-1.5 sm:gap-3 group min-w-0 overflow-hidden">
					{#if logoUrl}
						<img
							src={logoUrl}
							alt={storeName}
							class="h-7.5 sm:h-10 w-auto max-w-[90px] sm:max-w-[155px] shrink-0 object-contain"
						/>
					{:else}
						<div
							class="flex h-8 w-8 sm:h-10.5 sm:w-10.5 shrink-0 items-center justify-center rounded-xl bg-[#241e1a] text-[#e6cca0] font-serif text-base sm:text-xl font-bold shadow-xs group-hover:bg-[#362d27] transition-colors"
						>
							{storeName.slice(0, 1).toUpperCase()}
						</div>
					{/if}
					<span
						class="truncate text-[14px] sm:text-2xl font-black uppercase tracking-[0.02em] text-[#1c1917] font-['Outfit','Anek_Bangla',sans-serif]"
					>
						{storeName}
					</span>
				</a>
			</div>

			<!-- Center: Desktop Split Category-Filter Search Capsule -->
			<form
				onsubmit={handleSearchSubmit}
				class="hidden md:flex flex-1 max-w-xl items-center rounded-full border border-slate-200/95 bg-white p-1 shadow-[0_2px_12px_-4px_rgba(24,20,16,0.07)] focus-within:border-[#df5833] focus-within:ring-2 focus-within:ring-[#df5833]/15 transition-all"
			>
				{#if navCategories.length > 0}
					<button
						type="button"
						onclick={(e) => openSearchCatPopover(e.currentTarget)}
						class="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#f5efe4] hover:bg-[#ebe1d0] px-3.5 text-xs font-semibold text-[#29221c] transition-colors cursor-pointer max-w-[140px]"
					>
						<span class="truncate">
							{selectedSearchCat ? selectedSearchCat.name : 'All Categories'}
						</span>
						<ChevronDown class="h-3.5 w-3.5 shrink-0 opacity-70" />
					</button>
					<span class="mx-2.5 h-5 w-px bg-slate-200 shrink-0" aria-hidden="true"></span>
				{/if}

				<input
					type="search"
					bind:value={searchQuery}
					placeholder="পণ্য বা কালেকশন খুঁজুন..."
					aria-label="পণ্য অনুসন্ধান করুন"
					class="w-full min-w-0 bg-transparent pl-2 pr-2 text-xs lg:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
				/>

				<button
					type="submit"
					class="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#e05834] hover:bg-[#c84927] px-4 text-xs font-bold text-white font-['Outfit','Anek_Bangla',sans-serif] shadow-2xs transition-colors cursor-pointer active:scale-95"
				>
					<Search class="h-3.5 w-3.5 stroke-[2.4]" />
					<span>Search</span>
				</button>
			</form>

			<!-- Right: Support Block + Mobile Search Toggle + Account Pill + Stacked Obsidian Cart -->
			<div class="flex items-center gap-1 sm:gap-3 shrink-0">
				<!-- Live Support Hotline (xl+) -->
				<a
					href="tel:{hotlinePhone}"
					class="hidden xl:flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-slate-50 transition-colors"
				>
					<Headphones class="h-5 w-5 text-[#241e1a] shrink-0" />
					<div class="flex flex-col leading-tight">
						<span class="text-[10.5px] font-medium text-slate-400">Support</span>
						<span class="text-xs font-extrabold text-[#1c1917] font-['Outfit',sans-serif]">
							{hotlinePhone}
						</span>
					</div>
				</a>

				<!-- Mobile Search Toggle -->
				<Button
					type="button"
					variant="outline"
					size="icon"
					onclick={() => (isMobileSearchOpen = !isMobileSearchOpen)}
					aria-label="সার্চ খুলুন"
					class="md:hidden h-8 w-8 rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
				>
					{#if isMobileSearchOpen}
						<X class="h-3.5 w-3.5" />
					{:else}
						<Search class="h-3.5 w-3.5" />
					{/if}
				</Button>

				<!-- Account Pill Button -->
				<Button
					type="button"
					variant="outline"
					onclick={handleAccountAction}
					aria-label={effectiveUser ? 'প্রোফাইল' : 'অ্যাকাউন্ট'}
					class="h-8 w-8 sm:h-10 sm:w-auto rounded-full border-slate-200/95 bg-white hover:bg-slate-50 text-[#1c1917] p-0 sm:px-4 text-xs font-bold flex items-center justify-center sm:justify-start gap-1.5 shadow-2xs cursor-pointer"
				>
					<User class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#241e1a]" />
					<span class="hidden sm:inline max-w-[85px] truncate">
						{effectiveUser ? effectiveUser.name?.split(' ')[0] || 'Account' : 'Account'}
					</span>
				</Button>

				<!-- Sculpted Dark-Obsidian Stacked Cart Dock -->
				<button
					type="button"
					onclick={() => cart.toggleCart()}
					aria-label="কার্ট দেখুন"
					class="flex h-8.5 sm:h-11 items-center gap-1.5 sm:gap-3 rounded-full bg-[#1a1817] hover:bg-[#2c2826] px-2.5 sm:px-4.5 text-white shadow-[0_6px_18px_-4px_rgba(26,24,23,0.32)] transition-all cursor-pointer active:scale-95"
				>
					<span class="relative inline-flex items-center">
						<ShoppingBag class="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 text-stone-100" />
						<span
							class="absolute -top-2 -right-2 min-w-[15px] h-3.5 sm:min-w-[16px] sm:h-4 px-1 rounded-full bg-[#e8633a] text-white text-[9px] sm:text-[9.5px] font-extrabold flex items-center justify-center shadow-2xs"
						>
							{cart.totalQuantity}
						</span>
					</span>

					<span class="flex flex-col items-start leading-none">
						<span class="hidden sm:block text-[9.5px] font-medium text-stone-300 mb-0.5">
							My Cart
						</span>
						<span
							class="text-[10.5px] sm:text-xs font-extrabold tracking-tight font-['Outfit','Anek_Bangla',sans-serif] whitespace-nowrap"
						>
							৳{formatCartTotal(cart.totalPrice)}
						</span>
					</span>
				</button>
			</div>
		</div>

		<!-- Expandable Mobile Search Strip -->
		{#if isMobileSearchOpen}
			<div class="md:hidden px-3 pb-2.5">
				<form
					onsubmit={handleSearchSubmit}
					class="flex items-center rounded-full border border-slate-200 bg-slate-50/90 focus-within:bg-white focus-within:border-[#e05834] h-10 pl-3.5 pr-1 transition-all"
				>
					<input
						type="search"
						bind:value={searchQuery}
						placeholder="পণ্য বা ক্যাটাগরি খুঁজুন..."
						class="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none pr-2"
					/>
					<button
						type="submit"
						aria-label="সার্চ করুন"
						class="flex h-8 px-3 shrink-0 items-center justify-center gap-1 rounded-full bg-[#e05834] text-white text-[11px] font-bold cursor-pointer"
					>
						<Search class="h-3.5 w-3.5" />
						<span>খুঁজুন</span>
					</button>
				</form>
			</div>
		{/if}
	</div>

	<!-- 3. Floating Dark-Obsidian Rounded Navigation & Department Dock -->
	<div class="w-full bg-gradient-to-b from-white/95 via-white/40 to-transparent pb-2">
		<div class="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
			<nav
				aria-label="ডিপার্টমেন্ট ও ন্যাভিগেশন ডক"
				class="flex items-center gap-2 sm:gap-4 rounded-2xl sm:rounded-full bg-[#1b1918] p-1.5 sm:px-2.5 sm:py-1.5 text-stone-200 shadow-[0_14px_30px_-10px_rgba(24,20,17,0.34)] ring-1 ring-white/10"
			>
				<!-- Left Anchored Warm-Champagne 'Departments ▾' Pill -->
				{#if navCategories.length > 0}
					<button
						type="button"
						onclick={(e) => {
							if (window.innerWidth < 1024) {
								isMobileMenuOpen = true;
							} else {
								openDepartmentsPopover(e.currentTarget);
							}
						}}
						onmouseenter={(e) => {
							if (window.innerWidth >= 1024) openDepartmentsPopover(e.currentTarget);
						}}
						onmouseleave={scheduleClose}
						class="flex h-8 sm:h-9.5 shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-full bg-[#dfc59d] hover:bg-[#ebd3ad] px-3 sm:px-4 text-[11px] sm:text-xs font-bold text-[#1f1914] transition-colors cursor-pointer"
					>
						<LayoutGrid class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
						<span>Departments</span>
						<ChevronDown
							class="hidden sm:block h-3.5 w-3.5 opacity-80 transition-transform duration-200 {activePopover ===
							'departments'
								? 'rotate-180'
								: ''}"
						/>
					</button>
				{/if}

				<!-- Scrollable White-Text Navigation & Dynamic Category Links -->
				<div class="flex-1 overflow-x-auto no-scrollbar">
					<ul
						class="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap text-[11.5px] sm:text-[12.5px] font-medium"
					>
						{#each DEFAULT_HEADER_DATA.menuItems.slice(0, 4) as item}
							{@const active = isMenuItemActive(item.href)}
							<li class="shrink-0">
								<a
									href={item.href}
									class="relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-all {active
										? 'bg-white/14 text-white font-semibold ring-1 ring-white/20'
										: 'text-stone-200/90 hover:bg-white/10 hover:text-white'}"
								>
									<span>{item.label}</span>
									{#if item.badge}
										<span
											class="rounded-full px-1.5 py-0 text-[9px] font-extrabold uppercase leading-4 {item.badge.toUpperCase() ===
											'HOT'
												? 'bg-[#ef7b5b] text-[#1f1410]'
												: 'bg-[#e3c68c] text-[#1f1912]'}"
										>
											{item.badge}
										</span>
									{/if}
								</a>
							</li>
						{/each}

						{#each navCategories.slice(0, 6) as cat (cat.id)}
							{@const hasSubs = cat.subCategories.length > 0}
							{@const isOpen = activePopover === 'subcat' && activeSubcatId === cat.id}
							{@const active = isCategoryActive(cat.slug) || isOpen}
							<li
								class="shrink-0"
								onmouseenter={(e) => {
									if (hasSubs && window.innerWidth >= 1024) openSubcatPopover(cat, e.currentTarget);
								}}
								onmouseleave={scheduleClose}
							>
								<a
									href="/categories/{cat.slug}"
									class="inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition-all {active
										? 'bg-white/15 text-white font-semibold ring-1 ring-white/25'
										: 'text-stone-200/90 hover:bg-white/10 hover:text-white'}"
								>
									<span>{cat.name}</span>
									{#if hasSubs}
										<ChevronDown
											class="h-3 w-3 opacity-75 transition-transform duration-200 {isOpen
												? 'rotate-180'
												: ''}"
										/>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</nav>
		</div>
	</div>
</header>

<!-- Popover 1: Search Bar Category Selector Dropdown -->
{#if activePopover === 'search_cats'}
	<div
		role="menu"
		tabindex="-1"
		style="left: {popoverPos.left}px; top: {popoverPos.top}px;"
		onmouseenter={clearCloseTimer}
		onmouseleave={scheduleClose}
		class="fixed z-50 w-[220px]"
	>
		<div
			class="rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_38px_-10px_rgba(15,23,42,0.18)] max-h-[280px] overflow-y-auto"
		>
			<button
				type="button"
				onclick={() => {
					selectedSearchCat = null;
					activePopover = null;
				}}
				class="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer {selectedSearchCat ===
				null
					? 'bg-[#f5efe4] text-[#1f1914]'
					: 'text-slate-700 hover:bg-slate-50'}"
			>
				All Categories
			</button>

			{#each navCategories as cat (cat.id)}
				<button
					type="button"
					onclick={() => {
						selectedSearchCat = { slug: cat.slug, name: cat.name };
						activePopover = null;
					}}
					class="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 {selectedSearchCat?.slug ===
					cat.slug
						? 'bg-[#f5efe4] text-[#1f1914]'
						: 'text-slate-700 hover:bg-slate-50'}"
				>
					{#if cat.image}
						<img src={cat.image} alt={cat.name} class="w-5 h-5 rounded-md object-cover border border-slate-200 shrink-0" />
					{:else}
						<LayoutGrid class="w-3.5 h-3.5 text-[#b85636] shrink-0" />
					{/if}
					<span class="truncate">{cat.name}</span>
				</button>
			{/each}
		</div>
	</div>
{/if}

<!-- Popover 2: Crisp White Subcategory Dropdown with Top Pointer -->
{#if activePopover === 'subcat' && activeSubcatId}
	{@const activeCat = navCategories.find((c) => c.id === activeSubcatId)}
	{#if activeCat && activeCat.subCategories.length > 0}
		<div
			role="menu"
			tabindex="-1"
			style="left: {popoverPos.left}px; top: {popoverPos.top}px;"
			onmouseenter={clearCloseTimer}
			onmouseleave={scheduleClose}
			class="fixed z-50 w-[215px]"
		>
			<div
				class="relative rounded-2xl border border-slate-200/80 bg-white p-2 shadow-[0_20px_42px_-10px_rgba(24,20,16,0.22)]"
			>
				<span
					aria-hidden="true"
					class="absolute -top-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border-t border-l border-slate-200/80 bg-white"
				></span>

				<div class="relative z-10 space-y-0.5">
					{#each activeCat.subCategories as sub (sub.id)}
						<a
							href="/categories/{sub.slug}"
							onclick={() => {
								activePopover = null;
								activeSubcatId = null;
							}}
							class="block rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-[#f7f2ea] hover:text-[#b85636] transition-colors"
						>
							{sub.name}
						</a>
					{/each}
				</div>
			</div>
		</div>
	{/if}
{/if}

<!-- Popover 3: 'Departments ▾' Mega Dropdown -->
{#if activePopover === 'departments' && navCategories.length > 0}
	<div
		role="menu"
		tabindex="-1"
		style="left: {popoverPos.left}px; top: {popoverPos.top}px;"
		onmouseenter={clearCloseTimer}
		onmouseleave={scheduleClose}
		class="fixed z-50 w-[min(540px,calc(100vw-24px))]"
	>
		<div
			class="rounded-3xl border border-slate-200/85 bg-white p-4 shadow-[0_24px_50px_-12px_rgba(24,20,16,0.24)]"
		>
			<div class="mb-3 flex items-center justify-between px-1">
				<span class="text-xs font-extrabold uppercase tracking-wider text-slate-400">
					সকল ডিপার্টমেন্ট
				</span>
				<a
					href="/catalog/all-category"
					onclick={() => (activePopover = null)}
					class="text-xs font-bold text-[#b85636] hover:underline"
				>
					সবগুলো দেখুন →
				</a>
			</div>

			<div class="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
				{#each navCategories as cat (cat.id)}
					<a
						href="/categories/{cat.slug}"
						onclick={() => (activePopover = null)}
						class="group flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-[#faf7f2] hover:bg-[#f3eadc] hover:border-[#dfc59d] p-2.5 transition-all"
					>
						<div class="flex items-center gap-2.5 min-w-0">
							<span
								class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-white overflow-hidden border border-slate-100 shadow-2xs"
							>
								{#if cat.image}
									<img src={cat.image} alt={cat.name} class="w-full h-full object-cover" />
								{:else}
									<LayoutGrid class="w-4 h-4 text-[#b85636]" />
								{/if}
							</span>
							<div class="min-w-0">
								<p class="truncate text-xs font-bold text-[#1f1914]">{cat.name}</p>
								{#if cat.subCategories.length > 0}
									<p class="text-[10px] text-slate-500">
										{cat.subCategories.length} সাব-ক্যাটাগরি
									</p>
								{/if}
							</div>
						</div>
						<ChevronRight
							class="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#b85636] group-hover:translate-x-0.5 transition-all"
						/>
					</a>
				{/each}
			</div>
		</div>
	</div>
{/if}

<!-- Mobile Slide-In Boutique Navigation Drawer -->
{#if isMobileMenuOpen}
	<div class="fixed inset-0 z-50 lg:hidden flex font-['Anek_Bangla',sans-serif]">
		<div
			class="fixed inset-0 bg-black/60 backdrop-blur-xs"
			onclick={() => (isMobileMenuOpen = false)}
			onkeydown={(e) => e.key === 'Escape' && (isMobileMenuOpen = false)}
			role="button"
			tabindex="0"
			aria-label="মেনু বন্ধ করুন"
		></div>

		<aside
			class="relative z-10 flex h-full w-[305px] max-w-[86vw] flex-col justify-between bg-[#fcfaf7] shadow-2xl animate-in slide-in-from-left duration-200"
		>
			<!-- Drawer Header -->
			<div
				class="flex items-center justify-between border-b border-[#ebe2d3] bg-[#1b1918] px-4 py-3.5 text-white"
			>
				<a
					href="/"
					onclick={() => (isMobileMenuOpen = false)}
					class="flex items-center gap-2.5 min-w-0"
				>
					{#if logoUrl}
						<img src={logoUrl} alt={storeName} class="h-8 w-auto object-contain" />
					{:else}
						<div
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#dfc59d] text-[#1f1914] font-serif font-bold"
						>
							{storeName.slice(0, 1).toUpperCase()}
						</div>
					{/if}
					<span class="truncate text-lg font-black uppercase font-['Outfit'] tracking-wide">
						{storeName}
					</span>
				</a>

				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={() => (isMobileMenuOpen = false)}
					aria-label="বন্ধ করুন"
					class="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
				>
					<X class="h-4 w-4" />
				</Button>
			</div>

			<!-- Scrollable Body -->
			<div class="flex-1 overflow-y-auto p-4 space-y-5">
				<!-- Search Inside Drawer -->
				<form
					onsubmit={handleSearchSubmit}
					class="flex items-center rounded-full border border-[#e3d7c4] bg-white h-10 pl-3.5 pr-1 shadow-2xs"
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
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e05834] text-white cursor-pointer"
					>
						<Search class="h-3.5 w-3.5" />
					</button>
				</form>

				<!-- Main Navigation -->
				<div class="space-y-1">
					<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
						মেনু
					</p>
					{#each DEFAULT_HEADER_DATA.menuItems as item}
						<a
							href={item.href}
							onclick={() => (isMobileMenuOpen = false)}
							class="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-[#241e1a] hover:bg-[#f3eadc] transition-colors"
						>
							<span>{item.label}</span>
							{#if item.badge}
								<span
									class="rounded-full px-2 py-0.5 text-[9px] font-extrabold {item.badge.toUpperCase() ===
									'HOT'
										? 'bg-[#e05834] text-white'
										: 'bg-[#dfc59d] text-[#1f1914]'}"
								>
									{item.badge}
								</span>
							{:else}
								<ChevronRight class="h-3.5 w-3.5 text-stone-400" />
							{/if}
						</a>
					{/each}
				</div>

				<!-- Categories & Accordion Subcategories -->
				{#if navCategories.length > 0}
					<div class="space-y-1.5 border-t border-[#eae1d3] pt-4">
						<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
							ডিপার্টমেন্ট সমূহ
						</p>
						{#each navCategories as cat (cat.id)}
							{@const hasSubs = cat.subCategories.length > 0}
							{@const isExpanded = expandedMobileCatId === cat.id}
							<div class="rounded-xl bg-white border border-[#ede5d8] overflow-hidden">
								<div class="flex items-center justify-between">
									<a
										href="/categories/{cat.slug}"
										onclick={() => (isMobileMenuOpen = false)}
										class="flex-1 flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-[#241e1a] hover:text-[#b85636]"
									>
										{#if cat.image}
											<img src={cat.image} alt={cat.name} class="w-6 h-6 rounded-lg object-cover border border-slate-200/80 shrink-0" />
										{:else}
											<LayoutGrid class="w-4 h-4 text-[#b85636] shrink-0" />
										{/if}
										<span class="truncate">{cat.name}</span>
									</a>
									{#if hasSubs}
										<button
											type="button"
											onclick={() => (expandedMobileCatId = isExpanded ? null : cat.id)}
											aria-label="সাব-ক্যাটাগরি দেখুন"
											class="p-2.5 text-stone-500 hover:text-[#1b1918] cursor-pointer"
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
									<div class="border-t border-[#f0e9de] bg-[#faf6f0] px-3 py-1.5 space-y-1">
										{#each cat.subCategories as sub (sub.id)}
											<a
												href="/categories/{sub.slug}"
												onclick={() => (isMobileMenuOpen = false)}
												class="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-white hover:text-[#b85636] transition-colors"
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

			<!-- Drawer Footer -->
			<div class="border-t border-[#ebe2d3] bg-white p-4 space-y-3">
				<Button
					type="button"
					onclick={() => {
						isMobileMenuOpen = false;
						handleAccountAction();
					}}
					class="w-full h-10 rounded-full bg-[#1b1918] hover:bg-[#2d2927] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
				>
					<User class="h-4 w-4" />
					<span>{effectiveUser ? effectiveUser.name || 'আমার প্রোফাইল' : 'লগইন / অ্যাকাউন্ট'}</span>
				</Button>

				<a
					href="tel:{hotlinePhone}"
					class="flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#b85636]"
				>
					<Phone class="h-3.5 w-3.5 text-[#b85636]" />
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
