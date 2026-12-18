<script lang="ts">
	import { Button, Badge, Card } from '#lib/components/ui';
	import {
		ShieldCheck,
		Truck,
		Headphones,
		Star,
		CheckCircle2,
		Sparkles,
		Flame,
		ArrowRight,
		PhoneCall,
		RotateCcw,
		Award,
		Lock,
		Heart,
		ChevronLeft,
		ChevronRight,
		ShoppingCart
	} from 'lucide-svelte';
	import LandingCountdown from '../components/LandingCountdown.svelte';
	import LandingGallery from '../components/LandingGallery.svelte';
	import LandingOrderForm from '../components/LandingOrderForm.svelte';
	import LandingFaqSection from '../components/LandingFaqSection.svelte';
	import LandingNavbar from '../components/LandingNavbar.svelte';
	import { trackMetaEvent } from '#lib/client/meta-pixel';
	import { trackGtmAddToCart } from '#lib/client/gtm';

	interface Props {
		landingPage: any;
	}

	let { landingPage }: Props = $props();

	const navItems = [
		{ label: 'হোম', targetId: 'animated-hero' },
		{ label: 'পণ্য বিবরণ', targetId: 'animated-product' },
		{ label: 'অর্ডার ফর্ম', targetId: 'order-form-section' },
		{ label: 'গ্রাহক রিভিউ', targetId: 'animated-reviews' }
	];

	let product = $derived(landingPage?.product || {});
	let config = $derived(landingPage?.config || {});

	// Images: prioritize custom galleryImages from landing page config, then product images
	let images: string[] = $derived.by(() => {
		if (config?.galleryImages && Array.isArray(config.galleryImages) && config.galleryImages.length > 0) {
			return config.galleryImages;
		}
		if (product?.parsedImages && Array.isArray(product.parsedImages) && product.parsedImages.length > 0) {
			return product.parsedImages;
		}
		if (product?.image) {
			return [product.image];
		}
		return ['/images/placeholder.svg'];
	});

	// Pricing
	let basePrice = $derived(config?.customPrice || product?.price || 1450);
	let baseOriginalPrice = $derived(config?.customOriginalPrice || product?.originalPrice || basePrice * 1.6);

	// Package support (same pattern as Style 2)
	let packages = $derived.by(() => {
		const raw = config?.packages;
		if (Array.isArray(raw) && raw.length > 0) {
			return raw.map((p: any, i: number) => {
				const isFreeDelivery = Boolean(p.freeDelivery);
				return {
					id: p.id || `pack_${i + 1}`,
					qty: p.qty || (i + 1),
					title: p.title || `${i + 1}টি প্যাকেট`,
					subtitle: p.subtitle || '',
					freeGift: p.freeGift || '',
					price: Number(p.price) || (basePrice * (i + 1)),
					originalPrice: Number(p.originalPrice) || (baseOriginalPrice * (i + 1)),
					deliveryFee: isFreeDelivery ? 0 : (Number(p.deliveryFee) || 60),
					freeDelivery: isFreeDelivery,
					tag: p.tag || (i === 1 ? '🔥 সেরা অফার' : i === 2 ? '🚀 সর্বোচ্চ সাশ্রয়ী' : ''),
					popular: Boolean(p.popular) || i === 1
				};
			});
		}
		return [];
	});

	let hasPackages = $derived(packages.length > 0);
	let selectedPackageIndex = $state(packages.length >= 2 ? 1 : 0);
	let currentPackage = $derived(hasPackages ? (packages[selectedPackageIndex] || packages[0]) : null);

	let price = $derived(currentPackage ? currentPackage.price : basePrice);
	let originalPrice = $derived(currentPackage ? currentPackage.originalPrice : baseOriginalPrice);
	let savings = $derived(originalPrice > price ? originalPrice - price : 0);

	function formatTaka(amount: number) {
		return `৳${amount.toLocaleString('en-BD')}`;
	}

	const defaultReviews = [
		{ name: 'তানভীর আহমেদ', location: 'ধানমন্ডি', text: 'যেমন ছবিতে দেখেছি হুবহু তেমনই পেয়েছি। ডেলিভারি মাত্র ২৪ ঘণ্টার মধ্যে পেয়ে গেছি। অসংখ্য ধন্যবাদ!', rating: 5, badge: '' },
		{ name: 'ফারহানা ইয়াসমিন', location: 'চট্টগ্রাম', text: 'কোয়ালিটি প্রিমিয়াম। ডেলিভারি ম্যানের সামনে চেক করে টাকা দিয়েছি, কোনো ধরণের ঝামেলা হয়নি।', rating: 5, badge: '' },
		{ name: 'শফিকুল ইসলাম', location: 'সিলেট', text: 'প্রাইস অনুযায়ী এর চেয়ে সেরা জিনিস আর হতে পারে না। আমি বন্ধুদেরও রিকমেন্ড করেছি।', rating: 5, badge: '' }
	];
	let reviews = $derived(
		config?.reviews && Array.isArray(config.reviews) && config.reviews.length > 0
			? config.reviews
			: defaultReviews
	);

	function triggerAddToCart() {
		if (typeof window === 'undefined') return;
		const lpKey = String(landingPage?.slug || landingPage?.id || product?.id || 'lp-prod');
		if (document.body.dataset.lpAtcFired === lpKey) return;
		document.body.dataset.lpAtcFired = lpKey;
		const matchId = String(product?.id || landingPage?.id || 'lp-prod');
		const title = product?.name || config?.headline || landingPage?.title || 'Landing Product';
		const amt = Number(price || basePrice || 0);
		const qty = Number(currentPackage?.qty || 1);

		trackMetaEvent('AddToCart', {
			content_name: title,
			content_ids: [matchId],
			content_type: 'product',
			value: amt,
			currency: 'BDT'
		});

		trackGtmAddToCart({
			item: {
				item_id: matchId,
				item_name: title,
				price: amt,
				quantity: qty
			},
			currency: 'BDT'
		});
	}

	function scrollToOrderForm() {
		triggerAddToCart();
		const el = document.getElementById('order-form');
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
		if (isVisible) {
			const form = el.querySelector('form');
			if (form) form.requestSubmit();
		} else {
			el.scrollIntoView({ behavior: 'smooth' });
		}
	}
</script>

<svelte:head>
	<title>{landingPage?.title || 'স্পেশাল অফার ল্যান্ডিং পেজ'}</title>
	<meta name="description" content={config?.subheadline || landingPage?.title} />
</svelte:head>

<div class="min-h-screen bg-[#fafaf9] text-slate-900 font-['Anek_Bangla',sans-serif] selection:bg-emerald-500/20 selection:text-emerald-900 pb-24 md:pb-16 antialiased">
	<!-- 1. Responsive Landing Page Navbar & Announcement Bar -->
	<LandingNavbar
		title={landingPage?.title?.split('-')[0]?.trim() || product?.name || config?.headline || 'Store'}
		badgeText="১০০% প্রিমিয়াম ও অরিজিনাল পণ্য"
		announcementText="বিশেষ অফার চলছে • পণ্য হাতে পেয়ে চেক করে সম্পূর্ণ মূল্য পরিশোধ করুন"
		contactPhone={config?.contactPhone}
		accentColor="#059669"
		{navItems}
		onOrderClick={scrollToOrderForm}
	/>

	<main class="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-10 space-y-7 sm:space-y-14">
		<!-- 2. Hero Section: Catchy Headline & Compact Mobile Above-the-Fold -->
		<section id="animated-hero" class="text-center space-y-2 sm:space-y-4 scroll-mt-16">
			<!-- Floating Tag Badge with Animated Highlights -->
			<div class="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-gradient-to-r from-rose-500 via-red-600 to-rose-600 text-white text-[11px] sm:text-sm font-black shadow-md shadow-rose-500/30 offer-badge-pop">
				<Flame class="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-300 text-amber-300" />
				<span>{config?.offerBadge || landingPage?.tag || 'সীমিত সময়ের ধামাকা অফার'}</span>
			</div>

			<!-- Main Headline -->
			<h1 class="text-xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-snug sm:leading-tight max-w-4xl mx-auto">
				{config?.headline || landingPage?.title}
			</h1>

			<!-- Subheadline (compact on mobile so product image is immediately visible above the fold) -->
			{#if config?.subheadline}
				<div class="lp-rich-text text-xs sm:text-lg text-slate-600 max-w-2xl mx-auto leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
					{@html config.subheadline}
				</div>
			{/if}

			<!-- Countdown Timer (shown on sm+ in hero; on mobile shown compactly inside product card) -->
			<div class="hidden sm:block pt-2">
				<LandingCountdown initialMinutes={config?.countdownMinutes || 35} badgeText="অফারের সময় বাকি" />
			</div>
		</section>

		<!-- 3. Product Presentation & Pricing Grid -->
		<section class="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start bg-white rounded-3xl p-4 sm:p-8 border border-slate-200/90 shadow-xl">
			<!-- Left: Product Image Slider & Gallery (7 Cols) -->
			<div class="lg:col-span-7">
				<LandingGallery
					{images}
					alt={product?.name || landingPage?.title || 'Product Image'}
					savingsText={savings > 0 ? `${formatTaka(savings)} ছাড়` : null}
					accentColor="emerald"
				/>
			</div>

			<!-- Right: Pricing, Highlights & Direct Action (5 Cols) -->
			<div class="lg:col-span-5 space-y-5">
				<!-- Star rating badge -->
				<div class="flex items-center gap-2">
					<div class="flex text-amber-400">
						{#each Array(5) as _}
							<Star class="w-4 h-4 fill-amber-400" />
						{/each}
					</div>
					<span class="text-xs font-bold text-slate-700">৪.৯ (১২০+ কাস্টমার রিভিউ)</span>
				</div>

				<!-- Price / Package Selection -->
				{#if hasPackages}
					<!-- Package Selection Cards -->
					<div class="space-y-3">
						<div class="flex items-center justify-between gap-2">
							<h3 class="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
								<Sparkles class="w-3.5 h-3.5 text-emerald-600 animate-spin" style="animation-duration: 9s;" />
								<span>আপনার প্যাকেজ বেছে নিন:</span>
							</h3>
							{#if packages.some((p) => p.freeDelivery)}
								<span class="inline-flex items-center gap-1 text-[11px] font-black text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-full border border-emerald-300 shadow-2xs">
									<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
									<span>ফ্রি ডেলিভারি অফার</span>
								</span>
							{/if}
						</div>

						<div class="space-y-2.5">
						{#each packages as pkg, idx}
							{@const isSelected = selectedPackageIndex === idx}
							<button
								type="button"
								onclick={() => {
									selectedPackageIndex = idx;
									triggerAddToCart();
								}}
								class="w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all cursor-pointer relative {isSelected
									? 'border-emerald-600 bg-gradient-to-r from-emerald-50/80 via-emerald-50/30 to-white ring-2 ring-emerald-500/40 shadow-lg shadow-emerald-600/15 package-card-selected'
									: 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm shadow-2xs'}"
							>
								{#if pkg.tag}
									<span class="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase text-white shadow-md whitespace-nowrap cta-shimmer-btn offer-badge-pop {pkg.popular ? 'bg-gradient-to-r from-emerald-600 to-teal-700 shadow-emerald-500/30' : 'bg-gradient-to-r from-indigo-600 to-violet-700 shadow-indigo-500/30'}">
										{pkg.tag}
									</span>
								{/if}
								<div class="flex items-center justify-between gap-3">
									<div class="flex items-center gap-3 min-w-0">
										<div class="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all {isSelected ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs scale-105' : 'border-slate-300 bg-white'}">
											{#if isSelected}
												<CheckCircle2 class="w-3.5 h-3.5 text-white" />
											{/if}
										</div>
										<div class="min-w-0">
											<span class="text-sm sm:text-base font-bold leading-tight block {isSelected ? 'text-emerald-950 font-black' : 'text-slate-900'}">{pkg.title}</span>
											{#if pkg.subtitle}
												<span class="text-[11px] text-slate-500 block leading-tight mt-0.5">{pkg.subtitle}</span>
											{/if}
											{#if pkg.freeGift}
												<span class="text-[10px] font-bold text-emerald-700 block mt-0.5">🎁 {pkg.freeGift}</span>
											{/if}
										</div>
									</div>
									<div class="text-right shrink-0">
										<span class="text-base sm:text-lg font-black font-mono leading-none {isSelected ? 'text-emerald-700' : 'text-slate-900'}">{formatTaka(pkg.price)}</span>
										{#if pkg.originalPrice > pkg.price}
											<span class="text-[11px] text-slate-400 line-through font-mono block mt-0.5">{formatTaka(pkg.originalPrice)}</span>
										{/if}
										{#if pkg.freeDelivery}
											<span class="text-[9px] font-black text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full border border-emerald-300 inline-block mt-1 shadow-2xs">ফ্রি ডেলিভারি</span>
										{/if}
									</div>
								</div>
							</button>
						{/each}
						</div>
					</div>

					{#if savings > 0}
						<div class="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-emerald-500/15 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 shadow-2xs">
							<div class="flex items-center gap-1.5">
								<Sparkles class="w-4 h-4 text-emerald-600 shrink-0 animate-bounce" />
								<span>অভিনন্দন! এই প্যাকেজে আপনার সাশ্রয়:</span>
							</div>
							<span class="font-black text-emerald-700 text-sm font-mono whitespace-nowrap bg-white/90 px-2.5 py-0.5 rounded-lg border border-emerald-200 shadow-2xs">
								{formatTaka(savings)}
							</span>
						</div>
					{/if}
				{:else}
					<!-- Simple Price Block (no packages) -->
					<div class="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
						<div class="flex items-baseline gap-3">
							<span class="text-3xl sm:text-4xl font-black text-emerald-800 font-mono">
								{formatTaka(price)}
							</span>
							{#if originalPrice > price}
								<span class="text-base sm:text-lg text-slate-400 line-through font-mono">
									{formatTaka(originalPrice)}
								</span>
							{/if}
						</div>
						{#if savings > 0}
							<div class="text-xs font-bold text-emerald-700 mt-1">
								🎉 আপনি বাঁচাচ্ছেন মোট {formatTaka(savings)} টাকা!
							</div>
						{/if}
					</div>
				{/if}

				<!-- Highlights Bullet Points -->
				<div class="space-y-2.5 pt-1">
					<h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">
						পণ্যটির মূল বৈশিষ্ট্যসমূহ:
					</h3>
					<ul class="space-y-2">
						{#each config?.bulletPoints || [
							'১০০% অরিজিনাল ও অথেন্টিক প্রিমিয়াম পণ্য',
							'পণ্য হাতে পেয়ে চেক করে মূল্য পরিশোধের সুযোগ',
							'পছন্দ না হলে সাথে সাথে রিটার্ন সুবিধা',
							'অর্ডারের ২৪ থেকে ৪৮ ঘণ্টার মধ্যে ফাস্ট হোম ডেলিভারি'
						] as point}
							<li class="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-slate-800">
								<CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
								<span>{point}</span>
							</li>
						{/each}
					</ul>
				</div>

				<!-- Quick Scroll Action Button with Shimmer & Glow -->
				<Button
					type="button"
					onclick={scrollToOrderForm}
					class="w-full py-4 text-base sm:text-lg font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl shadow-xl shadow-emerald-600/35 transition-all cursor-pointer flex items-center justify-center gap-2.5 group cta-shimmer-btn glow-btn active:scale-98"
				>
					<ShoppingCart class="w-5 h-5" />
					<span>অর্ডার করতে এখানে ক্লিক করুন</span>
					<ArrowRight class="w-5 h-5 group-hover:translate-x-1.5 transition-transform animate-pulse" />
				</Button>

				<!-- Assurance Icons -->
				<div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600 font-semibold">
					<div class="flex items-center gap-1.5">
						<Truck class="w-4 h-4 text-emerald-600 shrink-0" />
						<span>সারা দেশে হোম ডেলিভারি</span>
					</div>
					<div class="flex items-center gap-1.5">
						<ShieldCheck class="w-4 h-4 text-emerald-600 shrink-0" />
						<span>ক্যাশ অন ডেলিভারি</span>
					</div>
				</div>
			</div>
		</section>

		<!-- 4. Direct In-Page Cash On Delivery Form (Main Conversion Goal) -->
		<section class="space-y-4">
			<div class="text-center max-w-xl mx-auto space-y-1">
				<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
					<Sparkles class="w-3.5 h-3.5" />
					<span>সহজ ১-ক্লিক অর্ডার ফর্ম</span>
				</div>
				<h2 class="text-xl sm:text-3xl font-black text-slate-900">
					দেরি না করে এখনই অর্ডার সম্পন্ন করুন
				</h2>
				<p class="text-xs text-slate-500">
					অর্ডার করতে নিচের ফর্মটি সঠিক তথ্য দিয়ে পূরণ করে কনফার্ম বাটনে ক্লিক করুন
				</p>
			</div>

			<LandingOrderForm {product} {config} {landingPage} {packages} {selectedPackageIndex} onPackageChange={(idx) => (selectedPackageIndex = idx)} />
		</section>

		<!-- 5. Features & Benefits Cards -->
		<section class="space-y-6">
			<div class="text-center max-w-xl mx-auto space-y-2">
				<h2 class="text-xl sm:text-3xl font-black text-slate-900">
					কেন আমাদের পণ্যটি আপনার জন্য সেরা পছন্দ?
				</h2>
				<p class="text-xs sm:text-sm text-slate-500">
					আমরা নিশ্চিত করি সেরা কোয়ালিটি ও গ্রাহক সন্তুষ্টি
				</p>
			</div>

			<div class="grid grid-cols-2 gap-3 sm:gap-4">
				<div class="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all text-center space-y-2 sm:space-y-3">
					<div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
						<Award class="w-5 h-5 sm:w-6 sm:h-6" />
					</div>
					<h3 class="font-bold text-sm sm:text-base text-slate-900">১০০% অরিজিনাল কোয়ালিটি</h3>
					<p class="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
						সরাসরি ফ্যাক্টরি গ্রেড উপাদান দিয়ে তৈরি, দীর্ঘস্থায়ী ব্যবহারের নিশ্চয়তা।
					</p>
				</div>

				<div class="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all text-center space-y-2 sm:space-y-3">
					<div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
						<Truck class="w-5 h-5 sm:w-6 sm:h-6" />
					</div>
					<h3 class="font-bold text-sm sm:text-base text-slate-900">নিরাপদ হোম ডেলিভারি</h3>
					<p class="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
						সারা বাংলাদেশে ক্যাশ অন ডেলিভারিতে নিরাপদ ও নির্ভরযোগ্য হোম ডেলিভারি।
					</p>
				</div>

				<div class="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all text-center space-y-2 sm:space-y-3">
					<div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
						<RotateCcw class="w-5 h-5 sm:w-6 sm:h-6" />
					</div>
					<h3 class="font-bold text-sm sm:text-base text-slate-900">নিরাপদ রিপ্লেসমেন্ট</h3>
					<p class="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
						পণ্য হাতে পেয়ে কোনো ডিফেক্ট থাকলে সহজেই সাথে সাথে রিটার্ন বা পরিবর্তন সম্ভব।
					</p>
				</div>

				<div class="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all text-center space-y-2 sm:space-y-3">
					<div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
						<Headphones class="w-5 h-5 sm:w-6 sm:h-6" />
					</div>
					<h3 class="font-bold text-sm sm:text-base text-slate-900">২৪/৭ কাস্টমার সাপোর্ট</h3>
					<p class="text-[11px] sm:text-xs text-slate-500 leading-relaxed">
						যেকোনো সমস্যায় আমাদের সাপোর্ট টিম সবসময় আপনার পাশে আছে।
					</p>
				</div>
			</div>
		</section>

		<!-- 5.5 Dynamic FAQ Section -->
		<LandingFaqSection faqs={config?.faqs} />

		<!-- 6. Real Customer Testimonials -->
		<section id="animated-reviews" class="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-xs space-y-6">
			<div class="text-center space-y-1">
				<h3 class="text-lg sm:text-2xl font-bold text-slate-900">সন্তুষ্ট গ্রাহকদের মতামত</h3>
				<p class="text-xs text-slate-500">আমাদের শত শত গ্রাহক এই পণ্যটি ব্যবহার করে সন্তুষ্ট</p>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
				{#each reviews as review}
					<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
						<div class="flex text-amber-400">
							{#each Array(review.rating || 5) as _}
								<Star class="w-3.5 h-3.5 fill-amber-400" />
							{/each}
						</div>
						<p class="text-xs text-slate-700 leading-relaxed">
							"{review.text}"
						</p>
						<div class="flex items-center justify-between pt-1">
							<div class="text-[11px] font-bold text-slate-900">
								— {review.name}{review.location ? ", " + review.location : ""}
							</div>
							{#if review.badge}
								<span class="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
									{review.badge}
								</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</section>
	</main>

	<!-- 7. Sticky Floating Order Bar for Mobile Devices (auto-hides inside #order-form) -->
	<div class="lp-sticky-bar fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 p-2.5 px-4 flex items-center justify-between gap-3 shadow-2xl md:hidden font-sans transition-all duration-300">
		<div class="flex flex-col min-w-0">
			<span class="text-[11px] text-slate-500 font-bold block leading-tight truncate">{currentPackage?.title || (product?.name || config?.headline)}</span>
			<div class="flex items-baseline gap-1.5">
				<span class="text-base sm:text-lg font-black text-emerald-800 font-mono leading-tight">
					{formatTaka(price)}
				</span>
				{#if currentPackage?.freeDelivery}
					<span class="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-full border border-emerald-300">
						ফ্রি শিপিং
					</span>
				{:else}
					<span class="text-[10px] text-slate-500 font-bold">ক্যাশ অন ডেলিভারি</span>
				{/if}
			</div>
		</div>

		<Button
			type="button"
			onclick={scrollToOrderForm}
			class="bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-600/35 cursor-pointer flex items-center gap-1.5 cta-shimmer-btn glow-btn active:scale-95 shrink-0"
		>
			<ShoppingCart class="w-4 h-4" />
			<span>এখনই অর্ডার করুন</span>
		</Button>
	</div>
</div>

<style>
	:global(.lp-rich-text) {
		word-break: break-word;
	}
	:global(.lp-rich-text p) {
		margin-top: 0.5em;
		margin-bottom: 0.5em;
	}
	:global(.lp-rich-text ul),
	:global(.lp-rich-text ol) {
		padding-left: 1.5em;
		margin-top: 0.5em;
		margin-bottom: 0.5em;
	}
	:global(.lp-rich-text ul) {
		list-style-type: disc;
	}
	:global(.lp-rich-text ol) {
		list-style-type: decimal;
	}
	:global(.lp-rich-text li) {
		margin-top: 0.25em;
		margin-bottom: 0.25em;
	}
	:global(.lp-rich-text strong),
	:global(.lp-rich-text b) {
		font-weight: 700;
		color: #1e293b;
	}
	:global(.lp-rich-text em),
	:global(.lp-rich-text i) {
		font-style: italic;
	}
	:global(.lp-rich-text a) {
		color: #059669;
		text-decoration: underline;
	}
	:global(.lp-rich-text a:hover) {
		color: #047857;
	}
	:global(.lp-rich-text h1),
	:global(.lp-rich-text h2),
	:global(.lp-rich-text h3),
	:global(.lp-rich-text h4) {
		font-weight: 800;
		color: #0f172a;
		margin-top: 0.75em;
		margin-bottom: 0.25em;
	}
	:global(.lp-rich-text h1) { font-size: 1.5em; }
	:global(.lp-rich-text h2) { font-size: 1.25em; }
	:global(.lp-rich-text h3) { font-size: 1.1em; }
	:global(.lp-rich-text br) {
		content: '';
		display: block;
		margin-top: 0.5em;
	}
	:global(.lp-rich-text img) {
		max-width: 100%;
		height: auto;
		border-radius: 0.75rem;
		margin-top: 0.5em;
		margin-bottom: 0.5em;
	}
	:global(.lp-rich-text table) {
		width: 100%;
		border-collapse: collapse;
		margin-top: 0.5em;
		margin-bottom: 0.5em;
	}
	:global(.lp-rich-text th),
	:global(.lp-rich-text td) {
		border: 1px solid #e2e8f0;
		padding: 0.5em 0.75em;
		text-align: left;
		font-size: 0.875em;
	}
	:global(.lp-rich-text th) {
		background-color: #f8fafc;
		font-weight: 700;
	}

	/* Luxury Shimmer Sweep Animation */
	@keyframes cta-shimmer {
		0% {
			transform: translateX(-150%) skewX(-20deg);
		}
		35%, 100% {
			transform: translateX(250%) skewX(-20deg);
		}
	}

	.cta-shimmer-btn {
		position: relative;
		overflow: hidden;
	}

	.cta-shimmer-btn::after {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		width: 50%;
		height: 100%;
		background: linear-gradient(
			90deg,
			rgba(255, 255, 255, 0) 0%,
			rgba(255, 255, 255, 0.45) 50%,
			rgba(255, 255, 255, 0) 100%
		);
		transform: translateX(-150%) skewX(-20deg);
		animation: cta-shimmer 2.8s ease-in-out infinite;
		pointer-events: none;
	}

	/* Pulsing Glow Effect for Primary Action */
	@keyframes glow-pulse {
		0%, 100% {
			box-shadow: 0 10px 25px -4px rgba(5, 150, 105, 0.4), 0 4px 12px -2px rgba(5, 150, 105, 0.25);
		}
		50% {
			box-shadow: 0 14px 35px 0 rgba(5, 150, 105, 0.65), 0 0 24px 2px rgba(16, 185, 129, 0.4);
		}
	}

	.glow-btn {
		animation: glow-pulse 2.2s infinite;
	}

	/* Badge Pop Animation */
	@keyframes badge-pop {
		0%, 100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.06);
		}
	}

	.offer-badge-pop {
		animation: badge-pop 2.4s ease-in-out infinite;
	}

	/* Elevated Selected Package State */
	.package-card-selected {
		box-shadow: 0 0 0 2px #059669, 0 10px 25px -5px rgba(5, 150, 105, 0.25);
		transform: translateY(-2px);
	}

	/* Auto-hide mobile sticky CTA bar when user is actively inside the Order Form */
	:global(body[data-in-order-form='true']) .lp-sticky-bar {
		transform: translateY(120%);
		opacity: 0;
		pointer-events: none;
	}
</style>

