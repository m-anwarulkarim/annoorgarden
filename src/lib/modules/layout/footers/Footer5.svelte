<script lang="ts">
	import DeveloperCreditBadge from '../components/DeveloperCreditBadge.svelte';
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button';
	import {
		Phone,
		Mail,
		MapPin,
		ArrowRight,
		ChevronRight,
		MessageCircle,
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

	// স্টোরের হটলাইন নম্বর থেকে ডাইনামিক WhatsApp কনসিয়ার্জ লিংক তৈরি
	const whatsappConciergeHref = $derived.by(() => {
		const digits = String(footer.phoneHotline || '0156007230').replace(/\D/g, '');
		const normalized = digits.startsWith('88')
			? digits
			: digits.startsWith('0')
				? `88${digits}`
				: `880${digits}`;
		return `https://wa.me/${normalized}`;
	});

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
</script>

<!-- Footer 5: Warm-Ivory Editorial & Giant Watermark Luxury Footer (shadcn-svelte + Svelte 5) -->
<footer
	class="w-full overflow-hidden border-t border-[#e7e1d6] bg-[#f7f4ee] text-[#221d1a] font-['Anek_Bangla',sans-serif] {className}"
>
	<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-5">
		<!-- ================================================================= -->
		<!-- 1. TOP DEEP-ESPRESSO VIP CONCIERGE & NEWSLETTER CARD              -->
		<!-- ================================================================= -->
		<div
			class="rounded-[22px] sm:rounded-[26px] bg-gradient-to-r from-[#171311] via-[#1f1a16] to-[#161311] p-5 sm:p-7 lg:px-8 shadow-[0_18px_40px_-14px_rgba(23,19,17,0.34)] border border-white/10"
		>
			<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6">
				<!-- Left: Editorial Serif Title -->
				<div class="space-y-1 shrink-0">
					<h3
						class="font-serif text-xl sm:text-2xl lg:text-[26px] font-medium text-[#faf7f2] tracking-tight leading-tight"
					>
						Join the Inner Circle
					</h3>
					<p class="text-xs sm:text-[13px] text-[#c4bcb2]">
						Early access to seasonal drops &amp; private offers
					</p>
				</div>

				<!-- Center: Translucent Pill Email Input + Warm Champagne Button -->
				<form
					onsubmit={handleSubscribe}
					class="flex w-full lg:max-w-md items-center rounded-full border border-white/15 bg-white/[0.08] focus-within:border-[#e6cb9c]/70 focus-within:bg-white/[0.12] p-1 pl-4 transition-all"
				>
					<input
						type="email"
						bind:value={newsletterEmail}
						placeholder="আপনার ইমেইল অ্যাড্রেস..."
						aria-label="নিউজলেটার ইমেইল"
						required
						class="w-full min-w-0 bg-transparent text-xs sm:text-[13px] text-white placeholder:text-stone-400 focus:outline-none pr-2"
					/>

					<Button
						type="submit"
						class="h-9 sm:h-10 shrink-0 rounded-full border-0 {subscribed
							? 'bg-emerald-600 text-white'
							: 'bg-[#e6cb9c] hover:bg-[#efd8ae] text-[#1a1512]'} px-4 sm:px-5 text-xs font-bold font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
					>
						{#if subscribed}
							<Check class="h-3.5 w-3.5 stroke-[2.5]" />
							<span>Joined</span>
						{:else}
							<span>Subscribe</span>
							<ArrowRight class="h-3.5 w-3.5" />
						{/if}
					</Button>
				</form>

				<!-- Right: Frosted WhatsApp Concierge Pill -->
				<a
					href={whatsappConciergeHref}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex h-10 sm:h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.10] hover:bg-white/[0.18] backdrop-blur-md px-5 text-xs font-semibold text-white font-['Outfit','Anek_Bangla',sans-serif] shadow-[0_6px_20px_rgba(0,0,0,0.22)] transition-all hover:scale-[1.02] active:scale-95"
				>
					<MessageCircle class="h-4 w-4 text-[#e6cb9c]" />
					<span>WhatsApp Concierge</span>
				</a>
			</div>
		</div>

		<!-- ================================================================= -->
		<!-- 2. MIDDLE WARM-IVORY EDITORIAL COLUMNS WITH HAIRLINE DIVIDERS     -->
		<!-- ================================================================= -->
		<div class="pt-9 sm:pt-12 pb-4 sm:pb-6">
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-0 items-start">
				<!-- Col 1 (2 Cols): Monogram Logo & Brand Wordmark -->
				<div class="lg:col-span-2 flex flex-col items-start lg:pr-6">
					<a href="/" class="group inline-flex flex-col items-start gap-1.5">
						{#if logoUrl}
							<img
								src={logoUrl}
								alt={footer.brandName}
								class="h-11 sm:h-12 w-auto max-w-[140px] object-contain"
							/>
						{:else}
							<span
								class="font-serif text-4xl sm:text-5xl font-medium text-[#1b1714] leading-none tracking-tight group-hover:text-[#7c5c36] transition-colors"
							>
								{footer.brandName.slice(0, 1).toUpperCase()}
							</span>
						{/if}
						<span
							class="font-serif text-lg sm:text-xl font-medium uppercase tracking-[0.14em] text-[#1b1714]"
						>
							{footer.brandName}
						</span>
					</a>
				</div>

				<!-- Col 2 (4 Cols): Boutique Manifesto, Hotline, Email & Address -->
				<div
					class="lg:col-span-4 lg:border-l lg:border-[#e3dcd0] lg:px-7 space-y-3.5"
				>
					<h4
						class="text-xs font-bold uppercase tracking-[0.06em] text-[#1b1714] font-['Outfit','Anek_Bangla',sans-serif]"
					>
						About {footer.brandName}
					</h4>

					<p class="text-xs sm:text-[13px] text-[#575049] leading-relaxed max-w-sm">
						{footer.aboutText ||
							footer.brandTagline ||
							'প্রিমিয়াম কোয়ালিটি, রুচিশীল ডিজাইন এবং দ্রুততম হোম ডেলিভারির বিশ্বস্ত ই-কমার্স ঠিকানা।'}
					</p>

					<div class="space-y-2 pt-1 text-xs sm:text-[13px]">
						{#if footer.phoneHotline}
							<a
								href="tel:{footer.phoneHotline}"
								class="flex items-center gap-2 font-bold text-[#1b1714] hover:text-[#8c6438] transition-colors"
							>
								<Phone class="h-3.5 w-3.5 text-[#8c6438] shrink-0" />
								<span>Hotline: {footer.phoneHotline}</span>
							</a>
						{/if}

						{#if footer.supportEmail}
							<a
								href="mailto:{footer.supportEmail}"
								class="flex items-center gap-2 text-[#575049] hover:text-[#1b1714] transition-colors"
							>
								<Mail class="h-3.5 w-3.5 text-[#8c6438] shrink-0" />
								<span class="truncate">{footer.supportEmail}</span>
							</a>
						{/if}

						{#if footer.officeAddress}
							<p class="flex items-start gap-2 text-[#575049] leading-snug">
								<MapPin class="h-3.5 w-3.5 text-[#8c6438] shrink-0 mt-0.5" />
								<span>{footer.officeAddress}</span>
							</p>
						{/if}
					</div>
				</div>

				<!-- Col 3..5 (5 Cols): 3 Clean Navigation Link Columns -->
				<div
					class="md:col-span-2 lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-6 lg:gap-0"
				>
					<!-- Shop / Categories -->
					<div class="lg:border-l lg:border-[#e3dcd0] lg:px-5 space-y-3">
						<h4
							class="text-xs sm:text-[13px] font-bold text-[#1b1714] font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1"
						>
							<span>Shop</span>
							<ChevronRight class="h-3.5 w-3.5 text-[#8c857d]" />
						</h4>
						<ul class="space-y-2 text-xs text-[#575049]">
							{#each footer.categoryLinks.slice(0, 5) as link}
								<li>
									<a
										href={link.href}
										class="hover:text-[#1b1714] hover:underline underline-offset-4 transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<!-- Client Care -->
					<div class="lg:border-l lg:border-[#e3dcd0] lg:px-5 space-y-3">
						<h4
							class="text-xs sm:text-[13px] font-bold text-[#1b1714] font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1"
						>
							<span>Client Care</span>
							<ChevronRight class="h-3.5 w-3.5 text-[#8c857d]" />
						</h4>
						<ul class="space-y-2 text-xs text-[#575049]">
							{#each footer.customerServiceLinks.slice(0, 5) as link}
								<li>
									<a
										href={link.href}
										class="hover:text-[#1b1714] hover:underline underline-offset-4 transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>

					<!-- Company / Quick Links -->
					<div
						class="col-span-2 sm:col-span-1 lg:border-l lg:border-[#e3dcd0] lg:px-5 space-y-3"
					>
						<h4
							class="text-xs sm:text-[13px] font-bold text-[#1b1714] font-['Outfit','Anek_Bangla',sans-serif] flex items-center gap-1"
						>
							<span>Company</span>
							<ChevronRight class="h-3.5 w-3.5 text-[#8c857d]" />
						</h4>
						<ul class="grid grid-cols-2 sm:grid-cols-1 gap-2 text-xs text-[#575049]">
							{#each footer.usefulLinks.slice(0, 5) as link}
								<li>
									<a
										href={link.href}
										class="hover:text-[#1b1714] hover:underline underline-offset-4 transition-colors"
									>
										{link.label}
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</div>

				<!-- Col 6 (1 Col): Minimal Circular Social Icons -->
				<div
					class="lg:col-span-1 lg:border-l lg:border-[#e3dcd0] lg:pl-5 flex flex-row lg:flex-col items-center lg:items-end gap-2.5"
				>
					{#if footer.instagramUrl}
						<a
							href={footer.instagramUrl}
							target="_blank"
							rel="noreferrer"
							aria-label="Instagram"
							class="flex h-9 w-9 items-center justify-center rounded-full border border-[#dcd4c6] bg-white/60 hover:bg-[#1a1614] text-[#221d1a] hover:text-white hover:border-[#1a1614] transition-all"
						>
							<svg class="h-4 w-4 fill-current" viewBox="0 0 24 24">
								<path
									d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
								/>
							</svg>
						</a>
					{/if}

					{#if footer.facebookUrl}
						<a
							href={footer.facebookUrl}
							target="_blank"
							rel="noreferrer"
							aria-label="Facebook"
							class="flex h-9 w-9 items-center justify-center rounded-full border border-[#dcd4c6] bg-white/60 hover:bg-[#1a1614] text-[#221d1a] hover:text-white hover:border-[#1a1614] transition-all"
						>
							<svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
								<path
									d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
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
							class="flex h-9 w-9 items-center justify-center rounded-full border border-[#dcd4c6] bg-white/60 hover:bg-[#1a1614] text-[#221d1a] hover:text-white hover:border-[#1a1614] transition-all"
						>
							<svg class="h-4 w-4 fill-current" viewBox="0 0 24 24">
								<path
									d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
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
							class="flex h-9 w-9 items-center justify-center rounded-full border border-[#dcd4c6] bg-white/60 hover:bg-[#1a1614] text-[#221d1a] hover:text-white hover:border-[#1a1614] transition-all"
						>
							<svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
								<path
									d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
								/>
							</svg>
						</a>
					{/if}
				</div>
			</div>
		</div>

		<!-- ================================================================= -->
		<!-- 3. GIANT EMBOSSED ARCHITECTURAL BRAND WATERMARK WORDMARK          -->
		<!-- ================================================================= -->
		<div
			aria-hidden="true"
			class="pointer-events-none select-none overflow-hidden pt-2 sm:pt-4 text-center border-b border-[#dfd7c9]"
		>
			<p
				class="font-serif text-[clamp(3rem,13vw,10.5rem)] font-medium uppercase leading-[0.82] tracking-[0.14em] text-[#ebe5da] whitespace-nowrap"
			>
				{footer.brandName}
			</p>
		</div>

		<!-- ================================================================= -->
		<!-- 4. BOTTOM UTILITY STRIP: PAYMENT, COURIER, COPYRIGHT & HAQ PLUS IT-->
		<!-- ================================================================= -->
		<div
			class="pt-4 sm:pt-5 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-[#575049]"
		>
			<!-- Payment & Delivery Trust Chips (Warm Monochrome Luxury Tone) -->
			<div class="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#221d1a]"
				>
					bKash
				</span>
				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#221d1a]"
				>
					নগদ
				</span>
				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 text-[10.5px] font-black italic text-[#221d1a]"
				>
					VISA
				</span>
				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 flex items-center"
					aria-label="Mastercard"
				>
					<span class="inline-flex items-center -space-x-1">
						<span class="h-2.5 w-2.5 rounded-full bg-[#332c28]"></span>
						<span class="h-2.5 w-2.5 rounded-full bg-[#8c8277]"></span>
					</span>
				</span>

				<span class="mx-0.5 h-3.5 w-px bg-[#dcd3c5]" aria-hidden="true"></span>

				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#221d1a]"
				>
					Pathao
				</span>
				<span
					class="rounded-full border border-[#ded6c8] bg-[#efeae0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#221d1a]"
				>
					Steadfast
				</span>
			</div>

			<!-- Copyright -->
			<div class="text-center text-[11.5px] font-medium text-[#4a433d]">
				{footer.copyrightText}
			</div>

			<!-- Developed by Credit Badge -->
			<DeveloperCreditBadge variant="light" class="flex-wrap justify-center" />
		</div>

		<!-- মোবাইল ফিক্সড বটম ন্যাভবার ক্লিয়ারেন্স স্পেসার -->
		<div class="h-20 md:hidden" aria-hidden="true"></div>
	</div>
</footer>
