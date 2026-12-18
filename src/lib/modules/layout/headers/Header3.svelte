<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import { Search, User, ShoppingBag, Menu, X, ChevronDown, ChevronRight, ChevronLeft } from 'lucide-svelte';

	interface Props {
		user?: { name?: string; email?: string; image?: string | null } | null;
		onOpenAuth?: () => void;
	}

	let { user = null, onOpenAuth = () => {} }: Props = $props();

	interface NavCategory {
		id: string;
		slug: string;
		name: string;
		subCategories?: { id: string; slug: string; name: string }[];
	}

	const websiteInfo = $derived(page.data?.websiteInfo);
	const storeName = $derived(websiteInfo?.websiteName || 'Store');
	const logoUrl = $derived(websiteInfo?.logoUrl || '');

	const navCategories = $derived.by<NavCategory[]>(() => {
		const dbCats = page.data?.categories;
		if (Array.isArray(dbCats) && dbCats.length > 0) {
			return dbCats.map((c: any) => ({
				id: String(c.id),
				slug: String(c.slug),
				name: String(c.name),
				subCategories: Array.isArray(c.subCategories) ? c.subCategories : []
			}));
		}
		return [];
	});

	let searchQuery = $state('');
	let isMobileMenuOpen = $state(false);
	let openDropdownId = $state<string | null>(null);
	let dropdownPos = $state<{ left: number; top: number }>({ left: 0, top: 0 });
	let expandedMobileCatId = $state<string | null>(null);

	// Responsive horizontal category strip state (Header 3 only)
	let navScrollEl = $state<HTMLDivElement | null>(null);
	let isOverflowing = $state(false);
	let isNavPaused = $state(false);
	let canScrollLeft = $state(false);
	let canScrollRight = $state(false);

	function updateScrollBounds() {
		if (!navScrollEl) return;
		const maxScroll = Math.max(0, navScrollEl.scrollWidth - navScrollEl.clientWidth);
		isOverflowing = maxScroll > 4;
		canScrollLeft = navScrollEl.scrollLeft > 4;
		canScrollRight = navScrollEl.scrollLeft < maxScroll - 4;
	}

	function scrollNavBy(delta: number) {
		if (!navScrollEl) return;
		navScrollEl.scrollBy({ left: delta, behavior: 'smooth' });
	}

	function openCategoryDropdown(cat: NavCategory, el: HTMLElement) {
		if (!cat.subCategories?.length) return;
		const rect = el.getBoundingClientRect();
		dropdownPos = {
			left: Math.min(Math.max(8, rect.left), window.innerWidth - 210),
			top: rect.bottom
		};
		openDropdownId = cat.id;
		isNavPaused = true;
	}

	// Periodic smooth back-and-forth animation when categories overflow
	$effect(() => {
		const el = navScrollEl;
		const _count = navCategories.length;
		if (!el) return;

		updateScrollBounds();

		const ro = new ResizeObserver(() => updateScrollBounds());
		ro.observe(el);

		const prefersReduced =
			typeof window !== 'undefined' &&
			window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

		if (prefersReduced) {
			return () => ro.disconnect();
		}

		let rafId = 0;
		let pauseTimer: ReturnType<typeof setTimeout> | null = null;
		let direction: 1 | -1 = 1;
		let isHolding = true;
		let lastTs = 0;

		const scheduleNextMove = (delayMs = 2400) => {
			if (pauseTimer) clearTimeout(pauseTimer);
			isHolding = true;
			pauseTimer = setTimeout(() => {
				isHolding = false;
				lastTs = 0;
			}, delayMs);
		};

		scheduleNextMove(2200);

		const tick = (ts: number) => {
			rafId = requestAnimationFrame(tick);
			if (!el) return;

			const maxScroll = el.scrollWidth - el.clientWidth;
			if (maxScroll <= 4 || isNavPaused || openDropdownId !== null || isHolding) {
				lastTs = ts;
				return;
			}

			if (!lastTs) {
				lastTs = ts;
				return;
			}

			const dt = Math.min(0.05, (ts - lastTs) / 1000);
			lastTs = ts;

			// Gentle 38px/sec glide back and forth
			const next = el.scrollLeft + direction * 38 * dt;
			if (direction === 1 && next >= maxScroll) {
				el.scrollLeft = maxScroll;
				direction = -1;
				updateScrollBounds();
				scheduleNextMove(2400);
			} else if (direction === -1 && next <= 0) {
				el.scrollLeft = 0;
				direction = 1;
				updateScrollBounds();
				scheduleNextMove(2400);
			} else {
				el.scrollLeft = next;
				updateScrollBounds();
			}
		};

		rafId = requestAnimationFrame(tick);

		return () => {
			cancelAnimationFrame(rafId);
			if (pauseTimer) clearTimeout(pauseTimer);
			ro.disconnect();
		};
	});

	// Smart active route detection across pages
	const currentPath = $derived(page.url.pathname);
	const currentCategoryParam = $derived(page.url.searchParams.get('category') || '');

	function isAllProductsActive(): boolean {
		return currentPath === '/catalog/all-product' && !currentCategoryParam;
	}

	function isCategoryActive(slug: string): boolean {
		return (
			currentPath === `/catalog/${slug}` ||
			currentPath === `/categories/${slug}` ||
			currentCategoryParam === slug
		);
	}

	function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		const q = searchQuery.trim();
		if (!q) {
			goto('/catalog/all-product');
			return;
		}
		goto(`/catalog/all-product?search=${encodeURIComponent(q)}`);
	}

	const effectiveUser = $derived(user || page.data?.user || null);

	function handleAccountClick() {
		if (effectiveUser) {
			goto('/account');
		} else {
			goto('/auth/login');
		}
	}
</script>

<!-- Header 5: Boutique Emerald & Crisp Search (LIVIX-Inspired Clean Storefront Header) -->
<header class="w-full bg-white border-b border-slate-200/80 sticky top-0 z-40 shadow-2xs">
	<!-- 1. Main Top Bar: Logo | Rectangular Search + Emerald Button | User & Bag -->
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
		<!-- Left: Mobile Menu Trigger + Brand Logo -->
		<div class="flex items-center gap-2.5 shrink-0">
			<button
				type="button"
				onclick={() => (isMobileMenuOpen = true)}
				class="lg:hidden p-2 -ml-2 rounded-lg text-[#0f4c3a] hover:bg-emerald-50 transition-colors cursor-pointer"
				aria-label="Open Navigation Menu"
			>
				<Menu class="w-5 h-5" />
			</button>

			<a href="/" class="flex items-center gap-2.5 group shrink-0">
				{#if logoUrl}
					<img
						src={logoUrl}
						alt={storeName}
						class="h-9 sm:h-10 w-auto max-w-[150px] object-contain"
					/>
				{:else}
					<div class="w-9 h-9 rounded-lg bg-[#0f4c3a] flex items-center justify-center text-white font-black text-lg tracking-tighter shadow-xs group-hover:bg-[#0b3b2d] transition-colors">
						{storeName.slice(0, 1).toUpperCase()}
					</div>
				{/if}
				<span class="text-xl sm:text-2xl font-serif font-bold tracking-[0.06em] text-[#0f4c3a] uppercase">
					{storeName}
				</span>
			</a>
		</div>

		<!-- Center: Desktop Wide Rectangular Search Bar -->
		<form
			onsubmit={handleSearchSubmit}
			class="hidden md:flex flex-1 max-w-xl items-stretch border border-slate-200 focus-within:border-[#0f4c3a] bg-white transition-colors"
		>
			<input
				type="search"
				bind:value={searchQuery}
				placeholder="Search for products"
				aria-label="Search for products"
				class="flex-1 h-10 px-3.5 text-sm text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none"
			/>
			<button
				type="submit"
				aria-label="Search"
				class="w-11 h-10 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
			>
				<Search class="w-4 h-4 stroke-[2.2]" />
			</button>
		</form>

		<!-- Right: Account Icon | Divider | Shopping Bag -->
		<div class="flex items-center gap-3 sm:gap-4 shrink-0">
			<button
				type="button"
				onclick={handleAccountClick}
				title={effectiveUser ? effectiveUser.name || 'My Account' : 'Sign In / Account'}
				aria-label="Account"
				class="p-1.5 text-[#0f4c3a] hover:text-[#0b3b2d] hover:bg-emerald-50/70 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
			>
				<User class="w-5 h-5 fill-[#0f4c3a]" />
				{#if effectiveUser?.name}
					<span class="hidden xl:inline text-xs font-bold text-[#0f4c3a] max-w-[90px] truncate">
						{effectiveUser.name}
					</span>
				{/if}
			</button>

			<span class="h-5 w-px bg-slate-200" aria-hidden="true"></span>

			<button
				type="button"
				onclick={() => cart.toggleCart()}
				aria-label="Open Cart"
				class="relative p-1.5 text-[#0f4c3a] hover:text-[#0b3b2d] hover:bg-emerald-50/70 rounded-lg transition-colors cursor-pointer"
			>
				<ShoppingBag class="w-5 h-5 fill-[#0f4c3a]/15 stroke-[2]" />
				{#if cart.totalQuantity > 0}
					<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0f4c3a] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
						{cart.totalQuantity}
					</span>
				{/if}
			</button>
		</div>
	</div>

	<!-- Mobile Compact Search Strip -->
	<div class="md:hidden px-4 pb-3">
		<form
			onsubmit={handleSearchSubmit}
			class="flex items-stretch border border-slate-200 focus-within:border-[#0f4c3a] bg-white"
		>
			<input
				type="search"
				bind:value={searchQuery}
				placeholder="Search for products"
				aria-label="Search for products"
				class="flex-1 h-9 px-3 text-xs text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none"
			/>
			<button
				type="submit"
				aria-label="Search"
				class="w-10 h-9 bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white flex items-center justify-center shrink-0 cursor-pointer"
			>
				<Search class="w-4 h-4" />
			</button>
		</form>
	</div>

	<!-- 2. Responsive Category Navigation Strip (Centered when fits, Smooth Back-and-Forth Glide when overflowing) -->
	<nav
		aria-label="Store Categories"
		class="border-t border-slate-100 bg-white relative"
		onmouseenter={() => (isNavPaused = true)}
		onmouseleave={() => {
			isNavPaused = false;
			openDropdownId = null;
		}}
		ontouchstart={() => (isNavPaused = true)}
		ontouchend={() => {
			setTimeout(() => {
				if (openDropdownId === null) isNavPaused = false;
			}, 1800);
		}}
	>
		<div class="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 relative flex items-center">
			{#if isOverflowing && canScrollLeft}
				<button
					type="button"
					onclick={() => scrollNavBy(-220)}
					aria-label="Scroll categories left"
					class="hidden sm:flex items-center justify-center w-7 h-7 rounded-full bg-white/95 border border-slate-200 text-[#0f4c3a] shadow-xs hover:bg-emerald-50 transition-colors shrink-0 z-10 mr-1 cursor-pointer"
				>
					<ChevronLeft class="w-4 h-4" />
				</button>
			{/if}

			<div
				bind:this={navScrollEl}
				onscroll={updateScrollBounds}
				class="flex-1 overflow-x-auto no-scrollbar py-2.5"
				style="scrollbar-width: none; -ms-overflow-style: none;"
			>
				<ul
					class="flex items-center whitespace-nowrap text-[11px] sm:text-[12px] font-bold tracking-[0.04em] uppercase text-[#0f4c3a] {isOverflowing
						? 'justify-start w-max'
						: 'justify-center w-full'}"
				>
					<li class="flex items-center shrink-0">
						<a
							href="/catalog/all-product"
							class="px-3 sm:px-3.5 py-1 transition-colors hover:text-[#082f24] relative {isAllProductsActive()
								? 'underline underline-offset-4 decoration-2 decoration-[#0f4c3a]'
								: ''}"
						>
							ALL PRODUCTS
						</a>
					</li>

					{#each navCategories as cat (cat.id)}
						{@const hasSubs = (cat.subCategories?.length ?? 0) > 0}
						<li
							class="relative flex items-center shrink-0 border-l border-slate-200"
							onmouseenter={(e) => {
								if (hasSubs) openCategoryDropdown(cat, e.currentTarget);
							}}
							onmouseleave={() => {
								if (openDropdownId === cat.id) openDropdownId = null;
							}}
						>
							<a
								href="/categories/{cat.slug}"
								class="px-3 sm:px-3.5 py-1 inline-flex items-center gap-1 transition-colors hover:text-[#082f24] {isCategoryActive(cat.slug)
									? 'underline underline-offset-4 decoration-2 decoration-[#0f4c3a]'
									: ''}"
							>
								<span>{cat.name}</span>
								{#if hasSubs}
									<ChevronDown class="w-3 h-3 opacity-70" />
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</div>

			{#if isOverflowing && canScrollRight}
				<button
					type="button"
					onclick={() => scrollNavBy(220)}
					aria-label="Scroll categories right"
					class="hidden sm:flex items-center justify-center w-7 h-7 rounded-full bg-white/95 border border-slate-200 text-[#0f4c3a] shadow-xs hover:bg-emerald-50 transition-colors shrink-0 z-10 ml-1 cursor-pointer"
				>
					<ChevronRight class="w-4 h-4" />
				</button>
			{/if}
		</div>

		<!-- Unclipped Floating Subcategory Dropdown -->
		{#if openDropdownId}
			{@const activeCat = navCategories.find((c) => c.id === openDropdownId)}
			{#if activeCat && (activeCat.subCategories?.length ?? 0) > 0}
				<div
					class="fixed z-50 pt-1 min-w-[190px]"
					style="left: {dropdownPos.left}px; top: {dropdownPos.top}px;"
					onmouseenter={() => {
						isNavPaused = true;
						openDropdownId = activeCat.id;
					}}
					onmouseleave={() => {
						openDropdownId = null;
						isNavPaused = false;
					}}
					role="menu"
				>
					<div class="bg-white border border-slate-200 shadow-lg rounded-lg py-1.5 normal-case tracking-normal">
						{#each activeCat.subCategories || [] as sub (sub.id)}
							<a
								href="/categories/{sub.slug}"
								onclick={() => {
									openDropdownId = null;
									isNavPaused = false;
								}}
								class="block px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#0f4c3a] transition-colors"
							>
								{sub.name}
							</a>
						{/each}
					</div>
				</div>
			{/if}
		{/if}
	</nav>
</header>

<!-- Mobile Navigation Drawer -->
{#if isMobileMenuOpen}
	<div class="fixed inset-0 z-50 lg:hidden flex">
		<div
			class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
			onclick={() => (isMobileMenuOpen = false)}
			role="presentation"
		></div>

		<aside class="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
			<div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
				<span class="text-lg font-serif font-bold tracking-wider text-[#0f4c3a] uppercase">
					{storeName}
				</span>
				<button
					type="button"
					onclick={() => (isMobileMenuOpen = false)}
					class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
					aria-label="Close Menu"
				>
					<X class="w-5 h-5" />
				</button>
			</div>

			<div class="flex-1 overflow-y-auto py-3 px-3 space-y-1">
				<a
					href="/catalog/all-product"
					onclick={() => (isMobileMenuOpen = false)}
					class="flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-[#0f4c3a] hover:bg-emerald-50"
				>
					<span>ALL PRODUCTS</span>
					<ChevronRight class="w-4 h-4 opacity-50" />
				</a>

				{#each navCategories as cat (cat.id)}
					{@const hasSubs = (cat.subCategories?.length ?? 0) > 0}
					<div>
						<div class="flex items-center justify-between rounded-lg hover:bg-emerald-50">
							<a
								href="/categories/{cat.slug}"
								onclick={() => (isMobileMenuOpen = false)}
								class="flex-1 px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a]"
							>
								{cat.name}
							</a>
							{#if hasSubs}
								<button
									type="button"
									onclick={() =>
										(expandedMobileCatId = expandedMobileCatId === cat.id ? null : cat.id)
									}
									class="p-2 text-[#0f4c3a] cursor-pointer"
									aria-label="Toggle Subcategories"
								>
									<ChevronDown
										class="w-4 h-4 transition-transform {expandedMobileCatId === cat.id
											? 'rotate-180'
											: ''}"
									/>
								</button>
							{/if}
						</div>

						{#if hasSubs && expandedMobileCatId === cat.id}
							<div class="pl-5 pr-2 py-1 space-y-1 border-l-2 border-emerald-100 ml-3">
								{#each cat.subCategories || [] as sub (sub.id)}
									<a
										href="/categories/{sub.slug}"
										onclick={() => (isMobileMenuOpen = false)}
										class="block px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0f4c3a]"
									>
										{sub.name}
									</a>
								{/each}
							</div>
						{/if}
					</div>
				{/each}
			</div>

			<div class="p-4 border-t border-slate-100">
				<button
					type="button"
					onclick={() => {
						isMobileMenuOpen = false;
						handleAccountClick();
					}}
					class="w-full py-2.5 px-4 rounded-lg bg-[#0f4c3a] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
				>
					<User class="w-4 h-4" />
					<span>{effectiveUser ? effectiveUser.name || 'My Account' : 'Sign In / Account'}</span>
				</button>
			</div>
		</aside>
	</div>
{/if}

<style>
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
</style>
