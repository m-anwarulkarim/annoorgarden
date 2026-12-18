<script lang="ts">
	import DeveloperCreditBadge from '../components/DeveloperCreditBadge.svelte';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button';
	import { Badge } from '#lib/components/ui/badge';
	import {
		Phone,
		Mail,
		MapPin,
		Truck,
		RotateCcw,
		BadgeCheck,
		ArrowRight,
		ArrowUp,
		Gem,
		Check
	} from 'lucide-svelte';
	import { DEFAULT_FOOTER_DATA, type FooterStoreData } from './data';

	interface Props {
		data?: Partial<FooterStoreData>;
		class?: string;
	}

	let { data = {}, class: className = '' }: Props = $props();

	const footer = $derived({
		...DEFAULT_FOOTER_DATA,
		...data
	});

	const logoUrl = $derived(
		((data as Record<string, unknown>)?.logoUrl as string) ||
			page.data?.websiteInfo?.logoUrl ||
			''
	);

	let newsletterEmail = $state('');
	let subscribed = $state(false);

	function handleSubscribe(e: SubmitEvent) {
		e.preventDefault();
		if (!newsletterEmail.trim()) return;
		subscribed = true;
		setTimeout(() => {
			newsletterEmail = '';
			subscribed = false;
		}, 3200);
	}

	function scrollToTop() {
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}
</script>

<!-- Footer 4: Floating Bento Island Architecture (shadcn-svelte + Svelte 5) -->
<footer class="w-full pt-6 pb-4 sm:pt-10 sm:pb-6 font-['Anek_Bangla',sans-serif] {className}">
	<div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
		<!-- Main Floating Rounded-[32px] Deep Obsidian-Emerald Bento Shell -->
		<div
			class="rounded-[26px] sm:rounded-[34px] border border-slate-800/80 bg-[#0b1210] p-4 sm:p-6 lg:p-8 text-slate-300 shadow-[0_24px_60px_-15px_rgba(6,14,11,0.42)] space-y-4 sm:space-y-5"
		>
			<!-- ============================================================= -->
			<!-- 1. TOP WARM-BRONZE FROSTED BENTO NEWSLETTER & TRUST BAR       -->
			<!-- ============================================================= -->
			<div
				class="rounded-[20px] sm:rounded-[24px] border border-white/14 bg-gradient-to-r from-[#28231e] via-[#4d3f33] to-[#36322e] p-4 sm:p-6 shadow-inner"
			>
				<div class="grid grid-cols-1 xl:grid-cols-12 items-center gap-4 sm:gap-5">
					<!-- Left: Headline + Pill Newsletter Form -->
					<div
						class="xl:col-span-7 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4"
					>
						<h3
							class="text-lg sm:text-xl font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] leading-tight tracking-tight shrink-0"
						>
							Get Exclusive Deals<br class="hidden md:inline" /> &amp; New Drops
						</h3>

						<form
							onsubmit={handleSubscribe}
							class="flex flex-1 max-w-md items-center rounded-full border border-white/20 bg-black/25 focus-within:border-[#4be39f]/70 focus-within:bg-black/35 backdrop-blur-md p-1 pl-4 transition-all"
						>
							<input
								type="email"
								bind:value={newsletterEmail}
								placeholder="আপনার ইমেইল অ্যাড্রেস..."
								aria-label="নিউজলেটার ইমেইল"
								required
								class="w-full min-w-0 bg-transparent text-xs sm:text-[13px] text-white placeholder:text-stone-300/70 focus:outline-none pr-2"
							/>

							<Button
								type="submit"
								class="h-8.5 sm:h-9.5 shrink-0 rounded-full border-0 {subscribed
									? 'bg-emerald-500 text-white'
									: 'bg-[#4ee4a1] hover:bg-[#6bf0b4] text-[#051a10]'} px-4 text-xs font-extrabold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
							>
								{#if subscribed}
									<Check class="h-3.5 w-3.5 stroke-[2.6]" />
									<span>Subscribed</span>
								{:else}
									<span>Subscribe</span>
									<ArrowRight class="h-3.5 w-3.5" />
								{/if}
							</Button>
						</form>
					</div>

					<!-- Right: 3 Compact Frosted-Glass Trust Tiles -->
					<div
						class="xl:col-span-5 grid grid-cols-3 gap-2 sm:gap-2.5 xl:border-l xl:border-white/15 xl:pl-5"
					>
						<div
							class="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-md px-2 py-2.5 text-center"
						>
							<Truck class="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#ecc69c]" />
							<span
								class="text-[10px] sm:text-[11px] font-semibold text-stone-100 font-['Outfit','Anek_Bangla',sans-serif] leading-tight"
							>
								Fast Delivery
							</span>
						</div>

						<div
							class="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-md px-2 py-2.5 text-center"
						>
							<RotateCcw class="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#ecc69c]" />
							<span
								class="text-[10px] sm:text-[11px] font-semibold text-stone-100 font-['Outfit','Anek_Bangla',sans-serif] leading-tight"
							>
								7-Day Return
							</span>
						</div>

						<div
							class="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-md px-2 py-2.5 text-center"
						>
							<BadgeCheck class="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#ecc69c]" />
							<span
								class="text-[10px] sm:text-[11px] font-semibold text-stone-100 font-['Outfit','Anek_Bangla',sans-serif] leading-tight"
							>
								100% Authentic
							</span>
						</div>
					</div>
				</div>
			</div>

			<!-- ============================================================= -->
			<!-- 2. MIDDLE 12-COLUMN SPLIT BENTO DECK (BRAND CARD + LINKS CARD)-->
			<!-- ============================================================= -->
			<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
				<!-- Left 4-Col Glowing Emerald-Tinted Brand & Contact Bento Card -->
				<div
					class="lg:col-span-5 xl:col-span-4 rounded-[20px] sm:rounded-[24px] border border-emerald-400/20 bg-gradient-to-br from-[#132a22]/85 via-[#0f1d18] to-[#0d1513] p-5 sm:p-6 flex flex-col justify-between gap-5"
				>
					<div class="space-y-3.5">
						<!-- Brand Logo + OFFICIAL Badge -->
						<a href="/" class="inline-flex items-center gap-2.5 group">
							{#if logoUrl}
								<img
									src={logoUrl}
									alt={footer.brandName}
									class="h-8.5 w-auto max-w-[135px] object-contain"
								/>
							{:else}
								<span
									class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4ee4a1]/40 bg-[#4ee4a1]/15 text-[#4ee4a1] shadow-[0_0_18px_rgba(78,228,161,0.25)] group-hover:scale-105 transition-transform"
								>
									<Gem class="h-5 w-5" />
								</span>
							{/if}

							<span
								class="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-['Outfit','Anek_Bangla',sans-serif]"
							>
								{footer.brandName}
							</span>

							<Badge
								variant="outline"
								class="rounded-full border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0 text-[9.5px] font-bold uppercase tracking-wider text-emerald-200 font-['Outfit',sans-serif]"
							>
								OFFICIAL
							</Badge>
						</a>

						<!-- Brand About / Tagline (Graceful fallback if empty string) -->
						<p class="text-xs sm:text-[13px] text-slate-300/85 leading-relaxed">
							{footer.aboutText ||
								footer.brandTagline ||
								'সেরা মানের অরিজিনাল পণ্য এবং দ্রুততম ডেলিভারির নির্ভরযোগ্য ঠিকানা।'}
						</p>

						<!-- Tactile Hotline Pill -->
						{#if footer.phoneHotline}
							<a
								href="tel:{footer.phoneHotline}"
								class="inline-flex max-w-full items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] hover:bg-white/[0.11] px-3.5 py-2 text-xs font-semibold text-white transition-colors"
							>
								<Phone class="h-3.5 w-3.5 shrink-0 text-[#4ee4a1]" />
								<span class="font-bold font-['Outfit','Anek_Bangla',sans-serif]">
									{footer.phoneHotline}
								</span>
								{#if footer.workingHours}
									<span class="text-white/35">•</span>
									<span class="truncate text-[11px] text-slate-300/80">
										{footer.workingHours}
									</span>
								{/if}
							</a>
						{/if}

						<!-- Support Email & Office Address -->
						<div class="space-y-1.5 pt-0.5 text-xs text-slate-400">
							{#if footer.supportEmail}
								<a
									href="mailto:{footer.supportEmail}"
									class="flex items-center gap-2 hover:text-[#4ee4a1] transition-colors"
								>
									<Mail class="h-3.5 w-3.5 shrink-0 text-emerald-400/80" />
									<span class="truncate">{footer.supportEmail}</span>
								</a>
							{/if}

							{#if footer.officeAddress}
								<p class="flex items-start gap-2 leading-snug">
									<MapPin class="h-3.5 w-3.5 shrink-0 text-emerald-400/80 mt-0.5" />
									<span>{footer.officeAddress}</span>
								</p>
							{/if}
						</div>
					</div>

					<!-- Circular Dark-Glass Social Icons -->
					<div class="flex items-center gap-2.5 pt-1">
						{#if footer.facebookUrl}
							<a
								href={footer.facebookUrl}
								target="_blank"
								rel="noreferrer"
								aria-label="Facebook"
								class="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-slate-200 hover:border-[#4ee4a1]/50 hover:bg-[#4ee4a1] hover:text-[#051a10] transition-all"
							>
								<svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
									<path
										d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
									/>
								</svg>
							</a>
						{/if}

						{#if footer.twitterUrl}
							<a
								href={footer.twitterUrl}
								target="_blank"
								rel="noreferrer"
								aria-label="X / Twitter"
								class="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-slate-200 hover:border-[#4ee4a1]/50 hover:bg-[#4ee4a1] hover:text-[#051a10] transition-all"
							>
								<svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
									<path
										d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
									/>
								</svg>
							</a>
						{/if}

						{#if footer.youtubeUrl}
							<a
								href={footer.youtubeUrl}
								target="_blank"
								rel="noreferrer"
								aria-label="YouTube"
								class="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-slate-200 hover:border-[#4ee4a1]/50 hover:bg-[#4ee4a1] hover:text-[#051a10] transition-all"
							>
								<svg class="h-4 w-4 fill-current" viewBox="0 0 24 24">
									<path
										d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
									/>
								</svg>
							</a>
						{/if}

						{#if footer.instagramUrl}
							<a
								href={footer.instagramUrl}
								target="_blank"
								rel="noreferrer"
								aria-label="Instagram"
								class="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-slate-200 hover:border-[#4ee4a1]/50 hover:bg-[#4ee4a1] hover:text-[#051a10] transition-all"
							>
								<svg class="h-4 w-4 fill-current" viewBox="0 0 24 24">
									<path
										d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
									/>
								</svg>
							</a>
						{/if}
					</div>
				</div>

				<!-- Right 8-Col 3-Column Navigation Bento Card -->
				<div
					class="lg:col-span-7 xl:col-span-8 rounded-[20px] sm:rounded-[24px] border border-white/10 bg-[#0d1714]/85 p-5 sm:p-7 grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8"
				>
					<!-- Col 1: Top Categories -->
					<div class="space-y-3.5">
						<h4
							class="text-sm sm:text-[15px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] tracking-tight"
						>
							Top Categories
						</h4>
						<ul class="space-y-2.5 text-xs sm:text-[13px]">
							{#each footer.categoryLinks as link}
								<li>
									<a
										href={link.href}
										class="text-slate-300/80 hover:text-[#4ee4a1] transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<!-- Col 2: Customer Service -->
					<div class="space-y-3.5">
						<h4
							class="text-sm sm:text-[15px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] tracking-tight"
						>
							Customer Service
						</h4>
						<ul class="space-y-2.5 text-xs sm:text-[13px]">
							{#each footer.customerServiceLinks as link}
								<li>
									<a
										href={link.href}
										class="text-slate-300/80 hover:text-[#4ee4a1] transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<!-- Col 3: Quick Links -->
					<div class="col-span-2 sm:col-span-1 space-y-3.5">
						<h4
							class="text-sm sm:text-[15px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif] tracking-tight"
						>
							Quick Links
						</h4>
						<ul class="grid grid-cols-2 sm:grid-cols-1 gap-2.5 text-xs sm:text-[13px]">
							{#each footer.usefulLinks as link}
								<li>
									<a
										href={link.href}
										class="text-slate-300/80 hover:text-[#4ee4a1] transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</div>
			</div>

			<!-- ============================================================= -->
			<!-- 3. RECESSED PAYMENT, COURIER & SCROLL-TO-TOP BENTO BAR        -->
			<!-- ============================================================= -->
			<div
				class="rounded-[18px] sm:rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
			>
				<!-- Payment Methods -->
				<div class="flex flex-wrap items-center gap-2">
					<span
						class="mr-1 text-xs font-bold text-white font-['Outfit','Anek_Bangla',sans-serif]"
					>
						We Accept:
					</span>
					<span
						class="rounded-full bg-[#d91668] px-3 py-1 text-[11px] font-extrabold text-white font-['Outfit',sans-serif]"
					>
						bKash
					</span>
					<span
						class="rounded-full bg-[#e6442c] px-3 py-1 text-[11px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif]"
					>
						Nagad
					</span>
					<span
						class="rounded-full bg-[#7a2982] px-3 py-1 text-[11px] font-extrabold text-white font-['Outfit','Anek_Bangla',sans-serif]"
					>
						Rocket
					</span>
					<span
						class="rounded-full bg-[#1e2d8f] px-3 py-1 text-[11px] font-black italic text-white font-['Outfit',sans-serif]"
					>
						VISA
					</span>
					<span
						class="rounded-full bg-[#eb8a2a] px-3 py-1 text-[11px] font-extrabold text-white font-['Outfit',sans-serif]"
					>
						Mastercard
					</span>
				</div>

				<!-- Delivery Partners + Scroll To Top Button -->
				<div class="flex flex-wrap items-center justify-between lg:justify-end gap-2 sm:gap-3">
					<div class="flex flex-wrap items-center gap-2">
						<span
							class="mr-1 text-xs font-bold text-white font-['Outfit','Anek_Bangla',sans-serif]"
						>
							Delivery Partners:
						</span>
						<span
							class="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-slate-900 font-['Outfit',sans-serif]"
						>
							Pathao
						</span>
						<span
							class="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-white font-['Outfit',sans-serif]"
						>
							Steadfast
						</span>
						<span
							class="rounded-full bg-[#d12026] px-3 py-1 text-[11px] font-extrabold text-white font-['Outfit',sans-serif]"
						>
							REDX
						</span>
					</div>

					<Button
						type="button"
						variant="ghost"
						size="icon"
						onclick={scrollToTop}
						title="ওপরে যান"
						aria-label="পৃষ্ঠার ওপরে যান"
						class="h-8.5 w-8.5 shrink-0 rounded-full border border-white/15 bg-white/10 hover:bg-[#4ee4a1] text-white hover:text-[#051a10] transition-colors cursor-pointer active:scale-90"
					>
						<ArrowUp class="h-4 w-4" />
					</Button>
				</div>
			</div>

			<!-- ============================================================= -->
			<!-- 4. BOTTOM COPYRIGHT & DEVELOPED BY HAQ PLUS IT WHATSAPP PILL  -->
			<!-- ============================================================= -->
			<div
				class="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-1 text-xs text-slate-400"
			>
				<div>{footer.copyrightText}</div>

				<DeveloperCreditBadge variant="dark" class="flex-wrap justify-center" />
			</div>
		</div>

		<!-- মোবাইল ফিক্সড বটম ন্যাভবার ক্লিয়ারেন্স স্পেসার -->
		<div class="h-20 md:hidden" aria-hidden="true"></div>
	</div>
</footer>
