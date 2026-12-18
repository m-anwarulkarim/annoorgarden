<script lang="ts">
	import { onMount } from 'svelte';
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
		Truck,
		Phone,
		Sparkles,
		ArrowUpRight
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
		image: string;
		icon: string;
		subCategories: SubCategory[];
	}

	// গ্লোবাল স্টোর কনফিগ ও ডাটাবেস ক্যাটাগরি রিড করা
	const websiteInfo = $derived(page.data?.websiteInfo);
	const storeConfig = $derived(page.data?.storeConfig);
	const storeName = $derived(
		websiteInfo?.websiteName || DEFAULT_HEADER_DATA.brandName || 'ZENTRO'
	);
	const logoUrl = $derived(websiteInfo?.logoUrl || '');
	const hotlinePhone = $derived(
		storeConfig?.hotlinePhone || DEFAULT_HEADER_DATA.phoneHotline
	);
	const freeShippingThreshold = $derived(
		Number(
			storeConfig?.freeShippingThreshold ??
				DEFAULT_HEADER_DATA.freeShippingThreshold ??
				600
		)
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
				icon: c.icon || '',
				subCategories: Array.isArray(c.subCategories) ? c.subCategories : []
			}));
		}
		return [];
	});

	// লাইভ ফ্রি-শিপিং প্রগ্রেস ক্যালকুলেশন
	const cartTotal = $derived(Number(cart.totalPrice || 0));
	const remainingForFreeShipping = $derived(Math.max(0, freeShippingThreshold - cartTotal));
	const isFreeShippingUnlocked = $derived(
		freeShippingThreshold > 0 && cartTotal >= freeShippingThreshold
	);
	const shippingProgressPercent = $derived(
		freeShippingThreshold <= 0
			? 100
			: Math.min(100, Math.max(cartTotal > 0 ? 10 : 0, Math.round((cartTotal / freeShippingThreshold) * 100)))
	);

	// ইউআই ও সার্চ স্টেট
	let searchQuery = $state('');
	let desktopSearchInput: HTMLInputElement | null = $state(null);
	let isMobileMenuOpen = $state(false);
	let isMobileSearchOpen = $state(false);
	let expandedMobileCatId = $state<string | null>(null);
	let failedCatImages = $state<Record<string, boolean>>({});

	// আনক্লিপড পপওভার স্টেট (Menu Mega Popover & Category Subcategory Card)
	type PopoverMode = 'menu_mega' | 'subcat' | null;
	let activePopover = $state<PopoverMode>(null);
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

	function toggleMenuMegaPopover(el: HTMLElement) {
		clearCloseTimer();
		if (activePopover === 'menu_mega') {
			activePopover = null;
			return;
		}
		const rect = el.getBoundingClientRect();
		const width = Math.min(540, window.innerWidth - 24);
		popoverPos = {
			left: Math.min(Math.max(12, rect.left), window.innerWidth - width - 12),
			top: rect.bottom + 12
		};
		activeSubcatId = null;
		activePopover = 'menu_mega';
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
		const width = Math.min(340, window.innerWidth - 24);
		popoverPos = {
			left: Math.min(Math.max(12, rect.left), window.innerWidth - width - 12),
			top: rect.bottom + 8
		};
		activeSubcatId = cat.id;
		activePopover = 'subcat';
	}

	// অ্যাক্টিভ রাউট চেক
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

	function formatPrice(value: number): string {
		return Number(value || 0).toLocaleString('en-IN');
	}

	function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		const q = searchQuery.trim();
		isMobileSearchOpen = false;
		isMobileMenuOpen = false;
		activePopover = null;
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

	// Ctrl+K / ⌘K শর্টকাট দিয়ে সরাসরি সার্চ ইনপুটে ফোকাস করা
	onMount(() => {
		function handleKeydown(e: KeyboardEvent) {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				if (window.innerWidth >= 1024 && desktopSearchInput) {
					desktopSearchInput.focus();
				} else {
					isMobileSearchOpen = true;
				}
			} else if (e.key === 'Escape') {
				activePopover = null;
				activeSubcatId = null;
				isMobileSearchOpen = false;
			}
		}
		window.addEventListener('keydown', handleKeydown);
		return () => window.removeEventListener('keydown', handleKeydown);
	});
</script>

<!-- Header 6: Segmented 3-Pod Bento Dock & Visual Avatar Category Pills (shadcn-svelte + Svelte 5) -->
<header
	class="sticky top-0 z-40 w-full bg-gradient-to-b from-[#eef1f6]/95 via-[#eef1f6]/80 to-transparent backdrop-blur-md pt-2 pb-2 sm:pt-3 sm:pb-2.5 font-['Anek_Bangla',sans-serif]"
>
	<div class="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 space-y-2 sm:space-y-2.5">
		<!-- ========================================================= -->
		<!-- DESKTOP (lg+): 3 Separate Floating Bento Pods             -->
		<!-- ========================================================= -->
		<div class="hidden lg:flex items-stretch gap-3.5">
			<!-- Pod 1: Brand Identity + Soft-Indigo Mega Menu Trigger -->
			<div
				class="flex flex-col justify-between gap-3 rounded-[22px] border border-white bg-white/95 p-3.5 px-4 ring-1 ring-slate-200/75 shadow-[0_10px_26px_-10px_rgba(30,41,59,0.08)] shrink-0 min-w-[215px]"
			>
				<a href="/" class="flex items-center gap-2.5 group">
					{#if logoUrl}
						<img
							src={logoUrl}
							alt={storeName}
							class="h-8 w-auto max-w-[140px] object-contain"
						/>
					{:else}
						<div
							class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#312e81] via-[#4f46e5] to-[#6366f1] text-white font-black text-base shadow-xs shadow-indigo-500/25 group-hover:scale-105 transition-transform"
						>
							{storeName.slice(0, 1).toUpperCase()}
						</div>
					{/if}
					<span
						class="truncate text-xl font-black uppercase tracking-tight text-[#121324] font-['Outfit','Anek_Bangla',sans-serif] max-w-[145px]"
					>
						{storeName}
					</span>
				</a>

				<div class="flex items-center gap-3">
					<button
						type="button"
						onclick={(e) => toggleMenuMegaPopover(e.currentTarget)}
						onmouseenter={(e) => {
							clearCloseTimer();
							if (activePopover !== 'menu_mega') toggleMenuMegaPopover(e.currentTarget);
						}}
						onmouseleave={scheduleClose}
						aria-expanded={activePopover === 'menu_mega'}
						class="inline-flex h-8.5 items-center gap-1.5 rounded-full bg-[#e6e7ff] hover:bg-[#d9dcfe] px-3.5 text-xs font-bold text-[#252266] transition-colors cursor-pointer"
					>
						<LayoutGrid class="h-3.5 w-3.5" />
						<span>Menu</span>
						<ChevronDown
							class="h-3.5 w-3.5 opacity-80 transition-transform duration-200 {activePopover ===
							'menu_mega'
								? 'rotate-180'
								: ''}"
						/>
					</button>
					<span class="h-5 w-px bg-slate-200/80" aria-hidden="true"></span>
					<a
						href="tel:{hotlinePhone}"
						title="হটলাইন: {hotlinePhone}"
						class="text-[11px] font-semibold text-slate-500 hover:text-[#4338ca] transition-colors truncate"
					>
						{hotlinePhone}
					</a>
				</div>
			</div>

			<!-- Pod 2: Top Navigation Links + Recessed ⌘K Command Search Capsule -->
			<div
				class="flex flex-1 flex-col justify-between gap-2.5 rounded-[22px] border border-white bg-white/95 p-3.5 px-5 ring-1 ring-slate-200/75 shadow-[0_10px_26px_-10px_rgba(30,41,59,0.08)] min-w-0"
			>
				<!-- Top Nav Links with Raised HOT / NEW Badges -->
				<nav aria-label="প্রধান মেনু" class="flex items-center gap-5 overflow-x-auto no-scrollbar pt-0.5">
					{#each DEFAULT_HEADER_DATA.menuItems as item}
						{@const active = isMenuItemActive(item.href)}
						<a
							href={item.href}
							class="relative inline-flex items-center gap-1.5 text-[13px] font-bold whitespace-nowrap transition-colors {active
								? 'text-[#3730a3]'
								: 'text-slate-700 hover:text-[#4338ca]'}"
						>
							<span>{item.label}</span>
							{#if item.badge}
								<Badge
									variant="secondary"
									class="-mt-2.5 rounded-full border-0 px-1.5 py-0 text-[9px] font-extrabold uppercase leading-4 shadow-2xs {item.badge.toUpperCase() ===
									'HOT'
										? 'bg-[#ff7d6b] text-white'
										: 'bg-[#4f46e5] text-white'}"
								>
									{item.badge}
								</Badge>
							{/if}
						</a>
					{/each}
				</nav>

				<!-- Recessed Pill Search Bar + ⌘K Shortcut Keycap -->
				<form
					onsubmit={handleSearchSubmit}
					class="flex h-10 w-full items-center rounded-full border border-slate-200/85 bg-[#f2f4f8] focus-within:bg-white focus-within:border-[#4f46e5] focus-within:ring-2 focus-within:ring-[#4f46e5]/15 pl-4 pr-1 transition-all"
				>
					<input
						bind:this={desktopSearchInput}
						type="search"
						bind:value={searchQuery}
						placeholder="পণ্য, ব্র্যান্ড বা কালেকশন খুঁজুন..."
						aria-label="পণ্য অনুসন্ধান করুন"
						class="w-full min-w-0 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none pr-2"
					/>

					<kbd
						class="mr-1.5 hidden xl:inline-flex h-6 shrink-0 items-center rounded-md border border-slate-200/90 bg-white px-1.5 text-[10px] font-semibold text-slate-500 font-['Outfit',sans-serif] shadow-2xs"
					>
						⌘K
					</kbd>

					<button
						type="submit"
						aria-label="সার্চ করুন"
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4338ca] hover:bg-[#3730a3] text-white shadow-2xs transition-colors cursor-pointer active:scale-95"
					>
						<Search class="h-3.5 w-3.5 stroke-[2.4]" />
					</button>
				</form>
			</div>

			<!-- Pod 3: Live Free-Shipping Progress Bar + User Avatar + Deep-Indigo Cart Capsule -->
			<div
				class="flex flex-col justify-between gap-2.5 rounded-[22px] border border-white bg-white/95 p-3.5 px-4 ring-1 ring-slate-200/75 shadow-[0_10px_26px_-10px_rgba(30,41,59,0.08)] shrink-0 w-[268px]"
			>
				<!-- Live Free-Shipping Progress Meter -->
				<div class="space-y-1.5">
					<div
						class="flex items-center justify-center gap-1.5 rounded-full bg-[#f2f4f8] px-2.5 py-1 text-[11px] font-semibold text-slate-800"
					>
						<Truck
							class="h-3.5 w-3.5 shrink-0 {isFreeShippingUnlocked
								? 'text-emerald-600'
								: 'text-[#4338ca]'}"
						/>
						<span class="truncate">
							{#if isFreeShippingUnlocked}
								Free Shipping Unlocked!
							{:else}
								আর ৳{formatPrice(remainingForFreeShipping)} অর্ডারে ফ্রি ডেলিভারি!
							{/if}
						</span>
					</div>

					<div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90">
						<div
							style="width: {shippingProgressPercent}%;"
							class="h-full rounded-full transition-all duration-500 ease-out {isFreeShippingUnlocked
								? 'bg-emerald-500'
								: 'bg-gradient-to-r from-[#4f46e5] to-emerald-500'}"
						></div>
					</div>
				</div>

				<!-- User Avatar Pill + Deep-Indigo Cart Button -->
				<div class="flex items-center justify-between gap-2">
					<button
						type="button"
						onclick={handleAccountAction}
						title={effectiveUser ? effectiveUser.name || 'প্রোফাইল' : 'লগইন করুন'}
						aria-label={effectiveUser ? 'প্রোফাইল' : 'লগইন'}
						class="flex h-9.5 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 pl-1.5 pr-2.5 text-slate-700 shadow-2xs transition-colors cursor-pointer shrink-0"
					>
						{#if effectiveUser?.image}
							<img
								src={effectiveUser.image}
								alt={effectiveUser.name || 'User'}
								class="h-7 w-7 rounded-full object-cover"
							/>
						{:else}
							<span
								class="flex h-7 w-7 items-center justify-center rounded-full bg-[#e6e7ff] text-[#312e81] text-xs font-extrabold"
							>
								{#if effectiveUser?.name}
									{effectiveUser.name.slice(0, 1).toUpperCase()}
								{:else}
									<User class="h-3.5 w-3.5" />
								{/if}
							</span>
						{/if}
						<ChevronDown class="h-3.5 w-3.5 text-slate-400" />
					</button>

					<button
						type="button"
						onclick={() => cart.toggleCart()}
						aria-label="কার্ট দেখুন"
						class="flex h-9.5 flex-1 items-center justify-center gap-2.5 rounded-full bg-[#151538] hover:bg-[#222254] px-3.5 text-white shadow-[0_6px_16px_-4px_rgba(21,21,56,0.35)] transition-all cursor-pointer active:scale-95 min-w-0"
					>
						<span class="relative inline-flex items-center shrink-0">
							<ShoppingBag class="h-4 w-4" />
							<span
								class="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#f06449] text-white text-[9.5px] font-extrabold flex items-center justify-center shadow-2xs"
							>
								{cart.totalQuantity}
							</span>
						</span>
						<span
							class="truncate text-xs font-extrabold tracking-tight font-['Outfit','Anek_Bangla',sans-serif]"
						>
							৳{formatPrice(cartTotal)}
						</span>
					</button>
				</div>
			</div>
		</div>

		<!-- ========================================================= -->
		<!-- MOBILE & TABLET (< lg): Compact Unified Bento Pod         -->
		<!-- ========================================================= -->
		<div
			class="lg:hidden rounded-[20px] border border-white bg-white/95 p-2 ring-1 ring-slate-200/80 shadow-[0_10px_24px_-10px_rgba(30,41,59,0.10)] space-y-2"
		>
			<!-- Mobile Micro Free-Shipping Progress Strip -->
			<div class="flex items-center gap-2 rounded-full bg-[#f3f5f9] px-2.5 py-1">
				<Truck
					class="h-3 w-3 shrink-0 {isFreeShippingUnlocked ? 'text-emerald-600' : 'text-[#4338ca]'}"
				/>
				<span class="text-[10px] font-semibold text-slate-700 truncate flex-1">
					{#if isFreeShippingUnlocked}
						ফ্রি ডেলিভারি আনলক হয়েছে!
					{:else}
						আর ৳{formatPrice(remainingForFreeShipping)} যোগ করলেই ফ্রি ডেলিভারি!
					{/if}
				</span>
				<div class="w-14 h-1.5 rounded-full bg-slate-200 overflow-hidden shrink-0">
					<div
						style="width: {shippingProgressPercent}%;"
						class="h-full rounded-full {isFreeShippingUnlocked
							? 'bg-emerald-500'
							: 'bg-[#4f46e5]'} transition-all duration-300"
					></div>
				</div>
			</div>

			<!-- Mobile Main Controls Bar -->
			<div class="flex items-center justify-between gap-2 px-0.5">
				<div class="flex items-center gap-1.5 min-w-0">
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onclick={() => (isMobileMenuOpen = true)}
						aria-label="মেনু খুলুন"
						class="h-8.5 w-8.5 shrink-0 rounded-full bg-[#eef0ff] text-[#252266] hover:bg-[#e0e3ff] cursor-pointer"
					>
						<Menu class="h-4.5 w-4.5" />
					</Button>

					<a href="/" class="flex items-center gap-2 min-w-0">
						{#if logoUrl}
							<img src={logoUrl} alt={storeName} class="h-7 w-auto max-w-[110px] object-contain" />
						{:else}
							<div
								class="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-[#312e81] to-[#4f46e5] text-white font-black text-sm"
							>
								{storeName.slice(0, 1).toUpperCase()}
							</div>
						{/if}
						<span
							class="truncate text-base font-black uppercase tracking-tight text-[#121324] font-['Outfit','Anek_Bangla',sans-serif] max-w-[115px]"
						>
							{storeName}
						</span>
					</a>
				</div>

				<div class="flex items-center gap-1.5 shrink-0">
					<Button
						type="button"
						variant="outline"
						size="icon"
						onclick={() => (isMobileSearchOpen = !isMobileSearchOpen)}
						aria-label="সার্চ খুলুন"
						class="h-8.5 w-8.5 rounded-full border-slate-200 bg-white text-slate-700 cursor-pointer"
					>
						{#if isMobileSearchOpen}
							<X class="h-4 w-4" />
						{:else}
							<Search class="h-4 w-4" />
						{/if}
					</Button>

					<Button
						type="button"
						variant="outline"
						size="icon"
						onclick={handleAccountAction}
						aria-label="অ্যাকাউন্ট"
						class="h-8.5 w-8.5 rounded-full border-slate-200 bg-white text-[#252266] cursor-pointer overflow-hidden"
					>
						{#if effectiveUser?.image}
							<img
								src={effectiveUser.image}
								alt={effectiveUser.name || 'User'}
								class="h-full w-full object-cover"
							/>
						{:else}
							<User class="h-4 w-4" />
						{/if}
					</Button>

					<button
						type="button"
						onclick={() => cart.toggleCart()}
						aria-label="কার্ট দেখুন"
						class="flex h-8.5 items-center gap-2 rounded-full bg-[#151538] px-3 text-white shadow-xs cursor-pointer active:scale-95"
					>
						<span class="relative inline-flex items-center">
							<ShoppingBag class="h-3.5 w-3.5" />
							{#if cart.totalQuantity > 0}
								<span
									class="absolute -top-1.5 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-[#f06449] text-white text-[9px] font-extrabold flex items-center justify-center"
								>
									{cart.totalQuantity}
								</span>
							{/if}
						</span>
						<span class="text-[11px] font-extrabold font-['Outfit','Anek_Bangla',sans-serif]">
							৳{formatPrice(cartTotal)}
						</span>
					</button>
				</div>
			</div>

			<!-- Mobile Toggleable Pill Search Input -->
			{#if isMobileSearchOpen}
				<form
					onsubmit={handleSearchSubmit}
					class="flex h-9.5 items-center rounded-full border border-indigo-200 bg-[#f5f6fa] focus-within:bg-white focus-within:border-[#4f46e5] pl-3.5 pr-1 transition-all"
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
						class="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full bg-[#4338ca] text-white cursor-pointer"
					>
						<Search class="h-3.5 w-3.5" />
					</button>
				</form>
			{/if}
		</div>

		<!-- ========================================================= -->
		<!-- ROW 2 (ALL DEVICES): Floating Visual Avatar Category Pills -->
		<!-- ========================================================= -->
		{#if navCategories.length > 0}
			<nav
				aria-label="ভিজ্যুয়াল ক্যাটাগরি পিল বার"
				class="overflow-x-auto no-scrollbar -mx-2.5 px-2.5 sm:mx-0 sm:px-0 py-0.5"
			>
				<ul class="flex items-center lg:justify-center gap-2 sm:gap-2.5 w-max lg:w-full mx-auto">
					{#each navCategories.slice(0, 7) as cat (cat.id)}
						{@const hasSubs = cat.subCategories.length > 0}
						{@const isOpen = activePopover === 'subcat' && activeSubcatId === cat.id}
						{@const isActive = isCategoryActive(cat.slug) || isOpen}
						<li
							class="shrink-0"
							onmouseenter={(e) => {
								if (hasSubs && window.innerWidth >= 1024) openSubcatPopover(cat, e.currentTarget);
							}}
							onmouseleave={scheduleClose}
						>
							<a
								href="/categories/{cat.slug}"
								class="group inline-flex h-9 sm:h-10.5 items-center gap-2 sm:gap-2.5 rounded-full p-1 pr-3 sm:pr-4 text-xs sm:text-[13px] font-bold transition-all shadow-[0_6px_16px_-6px_rgba(30,41,59,0.08)] {isActive
									? 'bg-[#2c3144] text-white ring-1 ring-[#2c3144]'
									: 'bg-white/95 hover:bg-white text-slate-800 ring-1 ring-slate-200/75 hover:ring-indigo-200'}"
							>
								<!-- Circular Category Photo / Emoji Avatar -->
								<span
									class="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center overflow-hidden rounded-full {isActive
										? 'bg-white/95 ring-1 ring-white/40'
										: 'bg-[#f1f3f8]'} transition-transform duration-200 group-hover:scale-105"
								>
									{#if cat.image && !failedCatImages[cat.id]}
										<img
											src={cat.image}
											alt={cat.name}
											loading="lazy"
											decoding="async"
											onerror={() => {
												failedCatImages[cat.id] = true;
											}}
											class="h-full w-full object-cover"
										/>
									{:else}
										<span class="text-sm sm:text-base leading-none">{cat.icon}</span>
									{/if}
								</span>

								<span class="whitespace-nowrap">{cat.name}</span>

								{#if hasSubs}
									<ChevronDown
										class="h-3.5 w-3.5 opacity-75 transition-transform duration-200 {isOpen
											? 'rotate-180'
											: ''}"
									/>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}
	</div>
</header>

<!-- Unclipped Popover 1: Two-Column Subcategory + Category Spotlight Card -->
{#if activePopover === 'subcat' && activeSubcatId}
	{@const activeCat = navCategories.find((c) => c.id === activeSubcatId)}
	{#if activeCat && activeCat.subCategories.length > 0}
		<div
			role="menu"
			tabindex="-1"
			style="left: {popoverPos.left}px; top: {popoverPos.top}px;"
			onmouseenter={clearCloseTimer}
			onmouseleave={scheduleClose}
			class="fixed z-50 w-[min(345px,calc(100vw-24px))]"
		>
			<div
				class="grid grid-cols-12 gap-2.5 rounded-3xl border border-white bg-white/96 backdrop-blur-xl p-3.5 shadow-[0_22px_48px_-12px_rgba(30,41,59,0.20)] ring-1 ring-slate-200/85"
			>
				<!-- Left Column: Subcategory Links -->
				<div class="col-span-7 space-y-0.5">
					{#each activeCat.subCategories as sub (sub.id)}
						<a
							href="/categories/{sub.slug}"
							onclick={() => {
								activePopover = null;
								activeSubcatId = null;
							}}
							class="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-[#f2f4fa] hover:text-[#3730a3] transition-colors"
						>
							{sub.name}
						</a>
					{/each}
				</div>

				<!-- Right Column: Pastel Category Spotlight Promo Card -->
				<a
					href="/categories/{activeCat.slug}"
					onclick={() => {
						activePopover = null;
						activeSubcatId = null;
					}}
					class="col-span-5 flex flex-col justify-between rounded-2xl border border-indigo-100/80 bg-gradient-to-br from-[#eef0ff] via-[#e7e9ff] to-[#dfe7ff] p-3 text-[#1e1b4b] hover:shadow-xs transition-all group/promo overflow-hidden"
				>
					<div class="space-y-1">
						<span class="inline-flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#4338ca]">
							<Sparkles class="h-2.5 w-2.5" />
							Featured
						</span>
						<p class="text-xs font-extrabold leading-snug line-clamp-2">
							{activeCat.name}
						</p>
					</div>

					<div class="mt-3 flex items-end justify-between gap-1">
						<span
							class="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#3730a3] group-hover/promo:underline"
						>
							<span>দেখুন</span>
							<ArrowUpRight class="h-3 w-3" />
						</span>

						{#if activeCat.image && !failedCatImages[activeCat.id]}
							<img
								src={activeCat.image}
								alt={activeCat.name}
								class="h-10 w-10 rounded-xl object-cover shadow-2xs ring-1 ring-white"
							/>
						{:else}
							<span class="text-2xl leading-none">{activeCat.icon}</span>
						{/if}
					</div>
				</a>
			</div>
		</div>
	{/if}
{/if}

<!-- Unclipped Popover 2: Left Pod '⊞ Menu ▾' Mega Dropdown -->
{#if activePopover === 'menu_mega'}
	<div
		role="menu"
		tabindex="-1"
		style="left: {popoverPos.left}px; top: {popoverPos.top}px;"
		onmouseenter={clearCloseTimer}
		onmouseleave={scheduleClose}
		class="fixed z-50 w-[min(540px,calc(100vw-24px))]"
	>
		<div
			class="rounded-3xl border border-white bg-white/96 backdrop-blur-xl p-4 shadow-[0_24px_52px_-12px_rgba(30,41,59,0.22)] ring-1 ring-slate-200/85"
		>
			<div class="mb-3 flex items-center justify-between px-1">
				<span class="text-xs font-extrabold uppercase tracking-wider text-slate-400">
					সকল ক্যাটাগরি ও ডিপার্টমেন্ট
				</span>
				<a
					href="/catalog/all-category"
					onclick={() => (activePopover = null)}
					class="text-xs font-bold text-[#4338ca] hover:underline"
				>
					সবগুলো দেখুন →
				</a>
			</div>

			{#if navCategories.length > 0}
				<div class="grid grid-cols-2 gap-2 max-h-[310px] overflow-y-auto pr-1">
					{#each navCategories as cat (cat.id)}
						<a
							href="/categories/{cat.slug}"
							onclick={() => (activePopover = null)}
							class="group flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-[#f6f7fb] hover:bg-[#eceeff] hover:border-indigo-200 p-2.5 transition-all"
						>
							<div class="flex items-center gap-2.5 min-w-0">
								<span
									class="flex h-8.5 w-8.5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-base shadow-2xs ring-1 ring-slate-200/70"
								>
									{#if cat.image && !failedCatImages[cat.id]}
										<img src={cat.image} alt={cat.name} class="h-full w-full object-cover" />
									{:else}
										<span>{cat.icon}</span>
									{/if}
								</span>
								<div class="min-w-0">
									<p class="truncate text-xs font-bold text-slate-800 group-hover:text-[#252266]">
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
								class="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#4338ca] group-hover:translate-x-0.5 transition-all"
							/>
						</a>
					{/each}
				</div>
			{:else}
				<p class="py-4 text-center text-xs text-slate-400">কোনো ক্যাটাগরি পাওয়া যায়নি</p>
			{/if}
		</div>
	</div>
{/if}

<!-- Mobile Slide-In Bento Navigation Drawer -->
{#if isMobileMenuOpen}
	<div class="fixed inset-0 z-50 lg:hidden flex font-['Anek_Bangla',sans-serif]">
		<div
			class="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
			onclick={() => (isMobileMenuOpen = false)}
			onkeydown={(e) => e.key === 'Escape' && (isMobileMenuOpen = false)}
			role="button"
			tabindex="0"
			aria-label="মেনু বন্ধ করুন"
		></div>

		<aside
			class="relative z-10 flex h-full w-[305px] max-w-[86vw] flex-col justify-between bg-[#f8f9fc] shadow-2xl animate-in slide-in-from-left duration-200"
		>
			<!-- Drawer Header -->
			<div class="flex items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5">
				<a
					href="/"
					onclick={() => (isMobileMenuOpen = false)}
					class="flex items-center gap-2.5 min-w-0"
				>
					{#if logoUrl}
						<img src={logoUrl} alt={storeName} class="h-7.5 w-auto object-contain" />
					{:else}
						<div
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#312e81] to-[#4f46e5] text-white font-black text-sm"
						>
							{storeName.slice(0, 1).toUpperCase()}
						</div>
					{/if}
					<span class="truncate text-lg font-black uppercase text-[#121324] font-['Outfit']">
						{storeName}
					</span>
				</a>

				<Button
					type="button"
					variant="ghost"
					size="icon"
					onclick={() => (isMobileMenuOpen = false)}
					aria-label="বন্ধ করুন"
					class="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
				>
					<X class="h-4 w-4" />
				</Button>
			</div>

			<!-- Scrollable Drawer Content -->
			<div class="flex-1 overflow-y-auto p-4 space-y-5">
				<!-- Search Form -->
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
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4338ca] text-white cursor-pointer"
					>
						<Search class="h-3.5 w-3.5" />
					</button>
				</form>

				<!-- Navigation Menu -->
				<div class="space-y-1">
					<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
						ন্যাভিগেশন মেনু
					</p>
					{#each DEFAULT_HEADER_DATA.menuItems as item}
						<a
							href={item.href}
							onclick={() => (isMobileMenuOpen = false)}
							class="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-[#eceeff] hover:text-[#312e81] transition-colors"
						>
							<span>{item.label}</span>
							{#if item.badge}
								<Badge
									variant="secondary"
									class="rounded-full border-0 px-2 py-0 text-[9px] font-extrabold {item.badge.toUpperCase() ===
									'HOT'
										? 'bg-[#ff7d6b] text-white'
										: 'bg-[#4f46e5] text-white'}"
								>
									{item.badge}
								</Badge>
							{:else}
								<ChevronRight class="h-3.5 w-3.5 text-slate-400" />
							{/if}
						</a>
					{/each}
				</div>

				<!-- Categories with Circular Avatars & Accordion Subcategories -->
				{#if navCategories.length > 0}
					<div class="space-y-1.5 border-t border-slate-200/75 pt-4">
						<p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
							ক্যাটাগরি সমূহ
						</p>
						{#each navCategories as cat (cat.id)}
							{@const hasSubs = cat.subCategories.length > 0}
							{@const isExpanded = expandedMobileCatId === cat.id}
							<div class="rounded-xl bg-white border border-slate-200/75 overflow-hidden">
								<div class="flex items-center justify-between">
									<a
										href="/categories/{cat.slug}"
										onclick={() => (isMobileMenuOpen = false)}
										class="flex-1 flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-800 hover:text-[#4338ca]"
									>
										<span
											class="flex h-6.5 w-6.5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f1f3f8]"
										>
											{#if cat.image && !failedCatImages[cat.id]}
												<img src={cat.image} alt={cat.name} class="h-full w-full object-cover" />
											{:else}
												<span class="text-xs">{cat.icon}</span>
											{/if}
										</span>
										<span class="truncate">{cat.name}</span>
									</a>
									{#if hasSubs}
										<button
											type="button"
											onclick={() => (expandedMobileCatId = isExpanded ? null : cat.id)}
											aria-label="সাব-ক্যাটাগরি দেখুন"
											class="p-2.5 text-slate-500 hover:text-[#312e81] cursor-pointer"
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
									<div class="border-t border-slate-100 bg-[#f7f8fc] px-3 py-1.5 space-y-1">
										{#each cat.subCategories as sub (sub.id)}
											<a
												href="/categories/{sub.slug}"
												onclick={() => (isMobileMenuOpen = false)}
												class="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white hover:text-[#4338ca] transition-colors"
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
			<div class="border-t border-slate-200/80 bg-white p-4 space-y-3">
				<Button
					type="button"
					onclick={() => {
						isMobileMenuOpen = false;
						handleAccountAction();
					}}
					class="w-full h-10 rounded-full bg-[#151538] hover:bg-[#232357] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
				>
					<User class="h-4 w-4" />
					<span>{effectiveUser ? effectiveUser.name || 'আমার প্রোফাইল' : 'লগইন / অ্যাকাউন্ট'}</span>
				</Button>

				<a
					href="tel:{hotlinePhone}"
					class="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#4338ca]"
				>
					<Phone class="h-3.5 w-3.5 text-[#4338ca]" />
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
