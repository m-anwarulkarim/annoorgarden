<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { submitAction } from '#lib/client/submit-action';
	import { Button, Input, Card, CardHeader, CardContent } from '#lib/components/ui';
	import { trackMetaEvent } from '#lib/client/meta-pixel';
	import { trackGtmAddToCart, trackGtmBeginCheckout } from '#lib/client/gtm';
	import { network } from '#lib/stores/network.svelte';
	import { cart } from '#lib/modules/cart/cart.svelte';
	import {
		User,
		Phone,
		MapPin,
		FileText,
		Check,
		ShieldCheck,
		Truck,
		ArrowRight,
		Loader2,
		ShoppingBag,
		ShoppingCart,
		Plus,
		Minus
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import LandingVariantSelector from './LandingVariantSelector.svelte';
	import LandingWhatsAppOrderButton from './LandingWhatsAppOrderButton.svelte';

	interface Props {
		product: any;
		config: any;
		landingPage?: any;
		packages?: any[];
		selectedPackageIndex?: number;
		onPackageChange?: (idx: number) => void;
	}

	let { product, config, landingPage, packages = [], selectedPackageIndex = 0, onPackageChange }: Props = $props();

	// Effective pricing
	let basePrice = $derived(config?.customPrice || product?.price || 1200);
	let baseOriginalPrice = $derived(config?.customOriginalPrice || product?.originalPrice || basePrice * 1.5);

	let hasPackages = $derived(packages.length > 0);
	let currentPackage = $derived(hasPackages ? (packages[selectedPackageIndex] || packages[0]) : null);

	let price = $derived(currentPackage ? currentPackage.price : basePrice);
	let originalPrice = $derived(currentPackage ? currentPackage.originalPrice : baseOriginalPrice);

	// Form fields
	let quantity = $state(1);
	let name = $state('');
	let phone = $state('');
	let altPhone = $state('');
	let address = $state('');
	let orderNote = $state('');
	let district = $state<'dhaka' | 'outside'>('dhaka');

	// Dynamic Color & Size variant state
	let selectedColor = $state('');
	let selectedSize = $state('');
	let colorError = $state(false);
	let sizeError = $state(false);

	let colorOptions = $derived(Array.isArray(config?.colorOptions) ? config.colorOptions : []);
	let sizeOptions = $derived(Array.isArray(config?.sizeOptions) ? config.sizeOptions : []);
	let needsColor = $derived(Boolean(config?.enableColor) && config?.colorRequired !== false && colorOptions.length > 0);
	let needsSize = $derived(Boolean(config?.enableSize) && config?.sizeRequired !== false && sizeOptions.length > 0);

	let showAltPhone = $state(false);
	let showNote = $state(false);
	let isSubmitting = $state(false);

	let isFreeDelivery = $derived(Boolean(config?.freeDelivery) || Boolean(currentPackage?.freeDelivery));

	let deliveryFee = $derived.by(() => {
		if (isFreeDelivery) return 0;
		if (currentPackage) {
			return currentPackage.freeDelivery ? 0 : (currentPackage.deliveryFee ?? (district === 'dhaka' ? 60 : 120));
		}
		return district === 'dhaka' ? 60 : 120;
	});
	let subtotal = $derived(hasPackages ? price : price * quantity);
	let grandTotal = $derived(subtotal + deliveryFee);
	let isPreview = $derived(landingPage?.isPreview || false);

	// Dynamically match thumbnail to the selected color (e.g. Biscuit -> biscuit photo, White -> white photo)
	let displayThumbnail = $derived.by(() => {
		const gallery: string[] = Array.isArray(config?.galleryImages) ? config.galleryImages : [];
		const fallback = product?.parsedImages?.[0] || product?.image || gallery[0] || '';
		if (!selectedColor) return fallback;

		const colorObj = colorOptions.find((c: any) => c.name === selectedColor);
		if (colorObj?.image) return colorObj.image;

		const lower = selectedColor.toLowerCase();
		const keywords: string[] = [];
		if (lower.includes('বিস্কিট') || lower.includes('biscuit') || lower.includes('beige') || lower.includes('cream')) {
			keywords.push('biscuit', 'beige', 'golden', 'heritage');
		} else if (lower.includes('হোয়াইট') || lower.includes('সাদা') || lower.includes('white') || lower.includes('ivory')) {
			keywords.push('white', 'ivory');
		} else if (lower.includes('কালো') || lower.includes('black')) {
			keywords.push('black');
		} else if (lower.includes('নীল') || lower.includes('blue') || lower.includes('navy')) {
			keywords.push('blue', 'navy');
		} else if (lower.includes('মেরুন') || lower.includes('maroon') || lower.includes('red')) {
			keywords.push('maroon', 'red');
		} else if (lower.includes('সবুজ') || lower.includes('green') || lower.includes('olive')) {
			keywords.push('green', 'olive');
		}

		if (keywords.length > 0 && gallery.length > 0) {
			const matched = gallery.find((url) => keywords.some((kw) => url.toLowerCase().includes(kw)));
			if (matched) return matched;
		}

		const idx = colorOptions.findIndex((c: any) => c.name === selectedColor);
		if (idx >= 0 && gallery[idx]) return gallery[idx];
		return fallback;
	});

	let formContainerEl: HTMLElement | null = $state(null);
	let whatsappLeadRecorded = false;

	onMount(() => {
		if (!formContainerEl || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				const visible = entries.some((entry) => entry.isIntersecting);
				if (visible) {
					document.body.dataset.inOrderForm = 'true';
				} else {
					delete document.body.dataset.inOrderForm;
				}
			},
			{ threshold: 0.12 }
		);
		observer.observe(formContainerEl);
		return () => {
			observer.disconnect();
			delete document.body.dataset.inOrderForm;
			delete document.body.dataset.lpAtcFired;
		};
	});

	function recordWhatsAppOrderIfComplete() {
		if (whatsappLeadRecorded || isPreview) return;
		const normalizedPhone = phone
			.trim()
			.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
		const cleanPhone = normalizedPhone.replace(/\D/g, '');
		if (!name.trim() || cleanPhone.length < 11 || !address.trim()) return;
		if (needsColor && !selectedColor) return;
		if (needsSize && !selectedSize) return;

		whatsappLeadRecorded = true;
		const fd = new FormData();
		fd.append('customerName', name.trim());
		fd.append('customerPhone', normalizedPhone);
		fd.append('shippingAddress', address.trim());
		fd.append('deliveryArea', isFreeDelivery ? 'inside_dhaka' : (district === 'dhaka' ? 'inside_dhaka' : 'outside_dhaka'));
		fd.append('paymentMethod', 'cod');
		fd.append('quantity', String(currentPackage?.qty || quantity));
		fd.append('productId', product?.id || '');
		fd.append('productName', product?.name || config?.headline || 'Landing Page Product');
		if (hasPackages) fd.append('packageIndex', String(selectedPackageIndex));
		if (selectedColor) fd.append('selectedColor', selectedColor);
		if (selectedSize) fd.append('selectedSize', selectedSize);

		const notes: string[] = ['WhatsApp সরাসরি অর্ডার'];
		if (currentPackage?.title) notes.push(`প্যাকেজ: ${currentPackage.title} (মূল্য: ${formatTaka(price)})`);
		if (selectedColor) notes.push(`কালার: ${selectedColor}`);
		if (selectedSize) notes.push(`সাইজ: ${selectedSize}`);
		if (orderNote.trim()) notes.push(orderNote.trim());
		if (altPhone.trim()) notes.push(`বিকল্প নম্বর: ${altPhone.trim()}`);
		fd.append('orderNote', notes.join(' | '));

		submitAction('?/placeOrder', fd).catch(() => {});
	}

	function formatTaka(amount: number) {
		return `৳${amount.toLocaleString('en-BD')}`;
	}

	let hasFiredAddToCart = false;
	function ensureAddToCart() {
		if (hasFiredAddToCart || isPreview || typeof window === 'undefined') return;
		const lpKey = String(landingPage?.slug || landingPage?.id || product?.id || 'lp-prod');
		if (document.body.dataset.lpAtcFired === lpKey) {
			hasFiredAddToCart = true;
			return;
		}
		hasFiredAddToCart = true;
		document.body.dataset.lpAtcFired = lpKey;
		const matchId = String(product?.id || landingPage?.id || 'lp-prod');
		const title = product?.name || config?.headline || landingPage?.title || 'Landing Product';
		const amt = Number(subtotal || price || 0);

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
				price: Number(price || 0),
				quantity: Number(currentPackage?.qty || quantity || 1)
			},
			currency: 'BDT'
		});
	}

	let hasFiredInitiateCheckout = false;
	function handleInitiateCheckout() {
		if (hasFiredInitiateCheckout || isPreview || typeof window === 'undefined') return;
		hasFiredInitiateCheckout = true;
		// Ensure AddToCart is registered in the funnel first if user directly focuses on the form
		ensureAddToCart();

		const matchId = String(product?.id || landingPage?.id || 'lp-prod');
		const title = product?.name || config?.headline || landingPage?.title || 'Landing Product';
		const amt = Number(subtotal || price || 0);

		trackMetaEvent('InitiateCheckout', {
			content_name: title,
			content_ids: [matchId],
			content_type: 'product',
			value: amt,
			currency: 'BDT',
			num_items: Number(currentPackage?.qty || quantity || 1)
		});

		trackGtmBeginCheckout({
			total: amt,
			currency: 'BDT',
			items: [
				{
					item_id: matchId,
					item_name: title,
					price: Number(price || 0),
					quantity: Number(currentPackage?.qty || quantity || 1)
				}
			]
		});
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();

		if (isPreview) {
			toast.info('এটি প্রিভিউ মোড — কোনো আসল অর্ডার প্লেস করা হয়নি।');
			return;
		}

		// Validate required Color & Size before submitting
		colorError = false;
		sizeError = false;
		if (needsColor && !selectedColor) {
			colorError = true;
			toast.error('অনুগ্রহ করে পছন্দের কালার নির্বাচন করুন!');
			document.getElementById('lp-color-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			return;
		}
		if (needsSize && !selectedSize) {
			sizeError = true;
			toast.error('অনুগ্রহ করে আপনার সাইজ নির্বাচন করুন!');
			document.getElementById('lp-size-selector')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			return;
		}

		const normalizedPhone = phone
			.trim()
			.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
		const cleanPhone = normalizedPhone.replace(/\D/g, '');
		if (!name.trim()) {
			toast.error('অনুগ্রহ করে আপনার নাম লিখুন');
			return;
		}
		if (cleanPhone.length < 11) {
			toast.error('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017xxxxxxxx)');
			return;
		}
		if (!address.trim()) {
			toast.error('আপনার সম্পূর্ণ ঠিকানা লিখুন');
			return;
		}

		// Prevent broken network failure: trigger OfflineOrderModal with preserved data & hotline
		if (network.isOffline) {
			network.openOfflineOrderModal({
				customerName: name.trim(),
				customerPhone: normalizedPhone,
				shippingAddress: address.trim(),
				total: price,
				retryAction: () => handleSubmit(e)
			});
			return;
		}

		isSubmitting = true;
		// Ensure InitiateCheckout is always recorded even if customer used browser autofill without manual focus
		handleInitiateCheckout();

		try {
			const fd = new FormData();
			fd.append('customerName', name.trim());
			fd.append('customerPhone', normalizedPhone);
			fd.append('shippingAddress', address.trim());
			fd.append('deliveryArea', isFreeDelivery ? 'inside_dhaka' : (district === 'dhaka' ? 'inside_dhaka' : 'outside_dhaka'));
			fd.append('paymentMethod', 'cod');
			fd.append('quantity', String(currentPackage?.qty || quantity));
			fd.append('productId', product?.id || '');
			const packageLabel = currentPackage ? currentPackage.title : '';
			fd.append('productName', product?.name || config?.headline || 'Landing Page Product');
			if (hasPackages) fd.append('packageIndex', String(selectedPackageIndex));
			if (selectedColor) fd.append('selectedColor', selectedColor);
			if (selectedSize) fd.append('selectedSize', selectedSize);

			const notes: string[] = [];
			if (packageLabel) notes.push(`প্যাকেজ: ${packageLabel} (মূল্য: ${formatTaka(price)})`);
			if (selectedColor) notes.push(`কালার: ${selectedColor}`);
			if (selectedSize) notes.push(`সাইজ: ${selectedSize}`);
			if (orderNote.trim()) notes.push(orderNote.trim());
			if (altPhone.trim()) notes.push(`বিকল্প নম্বর: ${altPhone.trim()}`);
			fd.append('orderNote', notes.join(' | '));

			const result = await submitAction('?/placeOrder', fd);

			if (result.ok) {
				cart.setLastOrder({
					orderId: String(result.data.orderNumber || result.data.orderId || ''),
					customerName: name.trim(),
					customerPhone: normalizedPhone,
					customerAddress: address.trim(),
					customerCity: district === 'dhaka' ? 'ঢাকা' : 'ঢাকার বাইরে',
					paymentMethod: 'ক্যাশ অন ডেলিভারি (COD)',
					items: [
						{
							id: product?.id || 'lp-prod',
							name: product?.name || config?.headline || landingPage?.title || 'Product',
							price: Number(price) || 0,
							quantity: Number(currentPackage?.qty || quantity) || 1,
							image: displayThumbnail || '',
							variantName: [packageLabel, selectedColor, selectedSize].filter(Boolean).join(' | ') || undefined
						} as any
					],
					subtotal: Number(subtotal) || 0,
					deliveryCharge: Number(deliveryFee) || 0,
					discountAmount: 0,
					total: Number(result.data.total ?? grandTotal) || 0,
					createdAt: new Date().toISOString()
				});
				toast.success('আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!');
				try {
					await goto(`/thank-you?order_id=${result.data.orderId}`);
				} catch {
					window.location.href = `/thank-you?order_id=${result.data.orderId}`;
				}
			} else {
				if (network.isOffline || result.message.includes('নেটওয়ার্ক')) {
					network.openOfflineOrderModal({
						customerName: name.trim(),
						customerPhone: phone.trim(),
						shippingAddress: address.trim(),
						total: price,
						retryAction: () => handleSubmit(e)
					});
				} else {
					toast.error(result.message);
				}
			}
		} finally {
			isSubmitting = false;
		}
	}
</script>

<div id="order-form" bind:this={formContainerEl} class="max-w-2xl mx-auto scroll-mt-20">
	<Card class="rounded-3xl border-2 border-emerald-500/80 shadow-2xl overflow-hidden bg-white">
		<!-- Header -->
		<CardHeader class="bg-gradient-to-r from-emerald-800 to-teal-900 text-white p-5 sm:p-7">
			<div class="flex items-center justify-between gap-2.5">
				<div class="flex items-center gap-3 min-w-0">
					<div class="w-8 h-8 rounded-full bg-white text-emerald-800 flex items-center justify-center font-black text-sm shrink-0">
						১
					</div>
					<div class="min-w-0">
						<h3 class="text-base sm:text-xl font-bold leading-snug">ডেলিভারি ঠিকানা দিন ও অর্ডার করুন</h3>
						<p class="text-[11px] sm:text-xs text-emerald-100 mt-0.5">ক্যাশ অন ডেলিভারি - পণ্য হাতে পেয়ে টাকা দিন</p>
					</div>
				</div>
				<span class="text-[11px] font-semibold bg-emerald-700/80 px-2.5 py-1 rounded-full border border-emerald-500/50 whitespace-nowrap shrink-0">
					* আবশ্যক
				</span>
			</div>
		</CardHeader>

		<CardContent class="p-5 sm:p-8 space-y-5">
			<!-- Order Summary Pill inside form -->
			<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-4">
				<div class="flex items-center gap-3 w-full sm:w-auto">
					{#if displayThumbnail}
						<img
							src={displayThumbnail}
							alt={selectedColor ? `${product?.name || 'Product'} - ${selectedColor}` : 'Product'}
							class="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 transition-all"
						/>
					{:else}
						<div class="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
							<ShoppingBag class="w-6 h-6" />
						</div>
					{/if}
					<div class="min-w-0">
						<h4 class="text-xs sm:text-sm font-bold text-slate-800 line-clamp-1">
							{product?.name || config?.headline || 'অর্ডারকৃত পণ্য'}
							{#if currentPackage}
								<span class="text-emerald-700 text-[11px]">({currentPackage.title})</span>
							{/if}
						</h4>
						<div class="flex items-center gap-2 mt-0.5">
							<span class="text-sm font-black text-emerald-700">{formatTaka(price)}</span>
							{#if originalPrice > price}
								<span class="text-xs text-slate-400 line-through">{formatTaka(originalPrice)}</span>
							{/if}
							{#if isFreeDelivery}
								<span class="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">সারা বাংলাদেশ ফ্রি ডেলিভারি</span>
							{/if}
						</div>
						{#if selectedColor || selectedSize}
							<div class="flex flex-wrap items-center gap-1.5 mt-1">
								{#if selectedColor}
									<span class="text-[10px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md">কালার: {selectedColor}</span>
								{/if}
								{#if selectedSize}
									<span class="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">সাইজ: {selectedSize}</span>
								{/if}
							</div>
						{/if}
						{#if currentPackage?.freeGift}
							<span class="text-[10px] font-bold text-emerald-700 mt-0.5 block">🎁 {currentPackage.freeGift}</span>
						{/if}
					</div>
				</div>

				{#if !hasPackages}
					<!-- Quantity Control (only when no packages) -->
					<div class="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
						<span class="text-xs font-bold text-slate-600 mr-1">পরিমাণ:</span>
						<button
							type="button"
							onclick={() => quantity > 1 && quantity--}
							class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
						>
							<Minus class="w-3.5 h-3.5" />
						</button>
						<span class="w-6 text-center font-bold text-sm text-slate-800">{quantity}</span>
						<button
							type="button"
							onclick={() => quantity++}
							class="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
						>
							<Plus class="w-3.5 h-3.5" />
						</button>
					</div>
				{/if}
			</div>

			<form onsubmit={handleSubmit} class="space-y-4">
				<!-- Dynamic Color & Size Variant Selector -->
				<LandingVariantSelector
					enableColor={Boolean(config?.enableColor)}
					colorRequired={config?.colorRequired !== false}
					colorLabel={config?.colorLabel || 'পছন্দের কালার নির্বাচন করুন'}
					{colorOptions}
					bind:selectedColor
					{colorError}
					enableSize={Boolean(config?.enableSize)}
					sizeRequired={config?.sizeRequired !== false}
					sizeLabel={config?.sizeLabel || 'আপনার সাইজ নির্বাচন করুন'}
					{sizeOptions}
					bind:selectedSize
					{sizeError}
					onSelect={() => {
						colorError = false;
						sizeError = false;
						ensureAddToCart();
					}}
				/>

				<!-- নাম * -->
				<div>
					<label for="lp-name" class="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
						নাম <span class="text-rose-500">*</span>
					</label>
					<div class="relative">
						<User class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
						<Input
							id="lp-name"
							type="text"
							required
							bind:value={name}
							onfocus={handleInitiateCheckout}
							oninput={handleInitiateCheckout}
							placeholder="এখানে আপনার নাম লিখুন"
							class="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border-slate-200/90 text-sm focus:border-emerald-600"
						/>
					</div>
				</div>

				<!-- মোবাইল নম্বর * -->
				<div>
					<label for="lp-phone" class="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
						মোবাইল নম্বর <span class="text-rose-500">*</span>
					</label>
					<div class="relative">
						<Phone class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
						<Input
							id="lp-phone"
							type="tel"
							required
							bind:value={phone}
							onfocus={handleInitiateCheckout}
							oninput={handleInitiateCheckout}
							placeholder="01XXXXXXXXX"
							class="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border-slate-200/90 text-sm font-mono focus:border-emerald-600"
						/>
					</div>
				</div>

				<!-- বিস্তারিত ঠিকানা * -->
				<div>
					<label for="lp-address" class="block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5">
						বিস্তারিত ঠিকানা <span class="text-rose-500">*</span>
					</label>
					<div class="relative">
						<MapPin class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
						<Input
							id="lp-address"
							type="text"
							required
							bind:value={address}
							onfocus={handleInitiateCheckout}
							oninput={handleInitiateCheckout}
							placeholder="এখানে আপনার সম্পূর্ণ ঠিকানা লিখুন"
							class="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border-slate-200/90 text-sm focus:border-emerald-600"
						/>
					</div>
				</div>

				<!-- Action Chips Divider -->
				<div class="border-t border-slate-100 pt-2">
					<div class="flex flex-wrap items-center gap-2">
						<!-- + বিকল্প নম্বর -->
						<button
							type="button"
							onclick={() => (showAltPhone = !showAltPhone)}
							class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer shadow-2xs {showAltPhone || altPhone
								? 'border-emerald-300 bg-emerald-50 text-emerald-800'
								: 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'}"
						>
							<span>{showAltPhone ? '✕' : '+'}</span>
							<span>বিকল্প নম্বর</span>
						</button>

						<!-- + বিশেষ নির্দেশনা -->
						<button
							type="button"
							onclick={() => (showNote = !showNote)}
							class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer shadow-2xs {showNote || orderNote
								? 'border-emerald-300 bg-emerald-50 text-emerald-800'
								: 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'}"
						>
							<span>{showNote ? '✕' : '+'}</span>
							<span>বিশেষ নির্দেশনা</span>
						</button>
					</div>

					{#if showAltPhone || altPhone}
						<div class="mt-3 animate-in fade-in slide-in-from-top-1 duration-200">
							<label for="lp-altphone" class="block text-xs font-bold text-slate-700 mb-1">
								বিকল্প মোবাইল নম্বর <span class="text-slate-400 font-normal">(ঐচ্ছিক)</span>
							</label>
							<div class="relative">
								<Phone class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
								<Input
									id="lp-altphone"
									type="tel"
									bind:value={altPhone}
									placeholder="বিকল্প নম্বর লিখুন (যেমন: 018XXXXXXXX)"
									class="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border-slate-200/90 text-sm font-mono"
								/>
							</div>
						</div>
					{/if}

					{#if showNote || orderNote}
						<div class="mt-3 animate-in fade-in slide-in-from-top-1 duration-200">
							<label for="lp-note" class="block text-xs font-bold text-slate-700 mb-1">
								বিশেষ নির্দেশনা <span class="text-slate-400 font-normal">(ঐচ্ছিক)</span>
							</label>
							<div class="relative">
								<FileText class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
								<Input
									id="lp-note"
									type="text"
									bind:value={orderNote}
									placeholder="ডেলিভারির জন্য কোনো বিশেষ নির্দেশনা থাকলে লিখুন..."
									class="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border-slate-200/90 text-sm"
								/>
							</div>
						</div>
					{/if}
				</div>

				<!-- Delivery Area Selection -->
				<div class="pt-2">
					<label class="block text-xs sm:text-sm font-semibold text-slate-800 mb-2">
						ডেলিভারি এরিয়া বেছে নিন <span class="text-rose-500">*</span>
					</label>
					<div class="grid grid-cols-2 gap-2 sm:gap-3">
						<button
							type="button"
							onclick={() => (district = 'dhaka')}
							class="p-2.5 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-w-0 {district === 'dhaka'
								? 'border-emerald-600 bg-emerald-50/75 shadow-2xs ring-2 ring-emerald-500/15'
								: 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80'}"
						>
							<div class="flex items-center gap-2 min-w-0">
								<span
									class="w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors {district === 'dhaka'
										? 'border-emerald-600 bg-emerald-600'
										: 'border-slate-300 bg-white'}"
								>
									{#if district === 'dhaka'}
										<Check class="w-2.5 h-2.5 text-white stroke-[3.5]" />
									{/if}
								</span>
								<div class="min-w-0">
									<div class="text-xs font-bold text-slate-900 truncate">ঢাকার ভিতরে</div>
									<div class="text-[10px] sm:text-[11px] mt-0.5 truncate {isFreeDelivery ? 'text-emerald-700 font-bold' : 'text-slate-500 font-medium'}">
										{isFreeDelivery ? 'ফ্রি ডেলিভারি ✓' : 'চার্জ: ৳৬০'}
									</div>
								</div>
							</div>
						</button>

						<button
							type="button"
							onclick={() => (district = 'outside')}
							class="p-2.5 sm:p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-2 min-w-0 {district === 'outside'
								? 'border-emerald-600 bg-emerald-50/75 shadow-2xs ring-2 ring-emerald-500/15'
								: 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80'}"
						>
							<div class="flex items-center gap-2 min-w-0">
								<span
									class="w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors {district === 'outside'
										? 'border-emerald-600 bg-emerald-600'
										: 'border-slate-300 bg-white'}"
								>
									{#if district === 'outside'}
										<Check class="w-2.5 h-2.5 text-white stroke-[3.5]" />
									{/if}
								</span>
								<div class="min-w-0">
									<div class="text-xs font-bold text-slate-900 truncate">ঢাকার বাহিরে</div>
									<div class="text-[10px] sm:text-[11px] mt-0.5 truncate {isFreeDelivery ? 'text-emerald-700 font-bold' : 'text-slate-500 font-medium'}">
										{isFreeDelivery ? 'ফ্রি ডেলিভারি ✓' : 'চার্জ: ৳১২০'}
									</div>
								</div>
							</div>
						</button>
					</div>
				</div>

				<!-- Pricing Summary Box -->
				<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
					<div class="flex justify-between items-center text-slate-600">
						<span>{currentPackage ? currentPackage.title : `পণ্য মূল্য (${quantity} টি)`}</span>
						<span class="font-bold text-slate-800 font-mono">{formatTaka(subtotal)}</span>
					</div>
					<div class="flex justify-between items-center text-slate-600">
						<span>ডেলিভারি চার্জ</span>
						<span class="font-bold text-slate-800 font-mono">{deliveryFee === 0 ? 'ফ্রি ✓' : formatTaka(deliveryFee)}</span>
					</div>
					<div class="border-t border-slate-200 pt-2 flex justify-between items-center text-sm font-bold text-slate-900">
						<span>সর্বমোট পরিশোধযোগ্য</span>
						<span class="text-base sm:text-lg font-black text-emerald-700 font-mono">
							{formatTaka(grandTotal)}
						</span>
					</div>
				</div>

				<!-- Submit Button with Shimmer & Pulsing Glow -->
				<Button
					type="submit"
					disabled={isSubmitting}
					class="w-full py-4 text-base sm:text-lg font-black bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl shadow-xl shadow-emerald-600/35 transition-all cursor-pointer flex items-center justify-center gap-2.5 group cta-shimmer-btn glow-btn active:scale-98"
				>
					{#if isSubmitting}
						<Loader2 class="w-5 h-5 animate-spin" />
						<span>অর্ডার প্রসেস হচ্ছে...</span>
					{:else}
						<ShoppingCart class="w-5 h-5" />
						<span>অর্ডার কনফার্ম করুন • {formatTaka(grandTotal)}</span>
						<ArrowRight class="w-5 h-5 group-hover:translate-x-1.5 transition-transform animate-pulse" />
					{/if}
				</Button>

				<!-- Dynamic Direct WhatsApp Order Button -->
				<LandingWhatsAppOrderButton
					productName={product?.name || config?.headline || landingPage?.title || 'অর্ডারকৃত পণ্য'}
					packageTitle={currentPackage?.title || ''}
					quantity={Number(currentPackage?.qty || quantity)}
					unitPrice={price}
					{deliveryFee}
					{isFreeDelivery}
					{grandTotal}
					{selectedColor}
					{selectedSize}
					customerName={name}
					customerPhone={phone}
					{altPhone}
					shippingAddress={address}
					{district}
					{orderNote}
					{isPreview}
					onRecordLead={recordWhatsAppOrderIfComplete}
				/>

				<div class="text-center pt-1">
					<p class="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 font-medium">
						<ShieldCheck class="w-3.5 h-3.5 text-emerald-600" />
						<span>১০০% ক্যাশ অন ডেলিভারি ও মানি ব্যাক গ্যারান্টি</span>
					</p>
				</div>
			</form>
		</CardContent>
	</Card>
</div>

<style>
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
</style>

