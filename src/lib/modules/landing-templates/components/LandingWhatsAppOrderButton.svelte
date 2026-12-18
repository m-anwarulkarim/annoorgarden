<script lang="ts">
	import { page } from '$app/state';
	import { MessageCircle } from 'lucide-svelte';
	import { trackMetaEvent } from '#lib/client/meta-pixel';
	import { toast } from 'svelte-sonner';

	interface Props {
		productName: string;
		packageTitle?: string;
		quantity: number;
		unitPrice: number;
		deliveryFee: number;
		isFreeDelivery: boolean;
		grandTotal: number;
		selectedColor?: string;
		selectedSize?: string;
		customerName?: string;
		customerPhone?: string;
		altPhone?: string;
		shippingAddress?: string;
		district?: 'dhaka' | 'outside';
		orderNote?: string;
		isPreview?: boolean;
		onRecordLead?: () => void;
	}

	let {
		productName,
		packageTitle = '',
		quantity = 1,
		unitPrice = 0,
		deliveryFee = 0,
		isFreeDelivery = false,
		grandTotal = 0,
		selectedColor = '',
		selectedSize = '',
		customerName = '',
		customerPhone = '',
		altPhone = '',
		shippingAddress = '',
		district = 'dhaka',
		orderNote = '',
		isPreview = false,
		onRecordLead
	}: Props = $props();

	function normalizeBdWhatsApp(raw: string): string {
		const ascii = String(raw || '')
			.trim()
			.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
			.replace(/\D/g, '');
		if (!ascii) return '';
		if (ascii.startsWith('880') && ascii.length >= 13) return ascii;
		if (ascii.startsWith('01') && ascii.length === 11) return `88${ascii}`;
		if (ascii.startsWith('1') && ascii.length === 10) return `880${ascii}`;
		return ascii;
	}

	const whatsappDigits = $derived.by(() => {
		const d = page.data as any;
		const raw =
			d?.chatWidget?.whatsappNumber ||
			d?.websiteInfo?.whatsappNumber ||
			d?.storeConfig?.hotlinePhone ||
			'';
		return normalizeBdWhatsApp(raw);
	});

	function formatTaka(amount: number): string {
		return `৳${Math.round(amount || 0).toLocaleString('en-BD')}`;
	}

	function buildWhatsAppMessage(): string {
		const lines: string[] = ['আসসালামু আলাইকুম, আমি অর্ডার করতে চাই:', ''];
		lines.push(`🛍️ পণ্য: ${productName}`);
		if (packageTitle) lines.push(`🎁 প্যাকেজ: ${packageTitle}`);
		if (selectedColor) lines.push(`🎨 কালার: ${selectedColor}`);
		if (selectedSize) lines.push(`📏 সাইজ: ${selectedSize}`);
		lines.push(`📦 পরিমাণ: ${quantity} টি`);

		const deliveryText = isFreeDelivery
			? 'ফ্রি ডেলিভারি'
			: `${district === 'dhaka' ? 'ঢাকার ভিতরে' : 'ঢাকার বাহিরে'} (${formatTaka(deliveryFee)})`;
		lines.push(`💰 মোট মূল্য: ${formatTaka(grandTotal)} (${deliveryText})`);

		const cleanName = customerName.trim();
		const cleanPhone = customerPhone.trim();
		const cleanAddress = shippingAddress.trim();
		const cleanAlt = altPhone.trim();
		const cleanNote = orderNote.trim();

		if (cleanName || cleanPhone || cleanAddress) {
			lines.push('');
			if (cleanName) lines.push(`👤 নাম: ${cleanName}`);
			if (cleanPhone) lines.push(`📞 মোবাইল: ${cleanPhone}`);
			if (cleanAlt) lines.push(`📱 বিকল্প নম্বর: ${cleanAlt}`);
			if (cleanAddress) lines.push(`📍 ঠিকানা: ${cleanAddress}`);
			if (cleanNote) lines.push(`📝 নোট: ${cleanNote}`);
		}

		if (typeof window !== 'undefined') {
			lines.push('', `🔗 লিংক: ${window.location.href}`);
		}

		return lines.join('\n');
	}

	function handleWhatsAppOrder() {
		if (isPreview) {
			toast.info('এটি প্রিভিউ মোড — লাইভ পেজে সরাসরি WhatsApp ওপেন হবে।');
			return;
		}
		if (!whatsappDigits) {
			toast.error('স্টোরের WhatsApp নম্বর সেট করা নেই।');
			return;
		}

		// Track lead in Meta Pixel so Facebook Ads optimizes for high-intent buyers
		try {
			trackMetaEvent('Contact', {
				content_name: productName,
				value: Number(grandTotal || unitPrice || 0),
				currency: 'BDT'
			});
		} catch {}

		// Optional background order sync to Admin Orders if customer already filled full details
		onRecordLead?.();

		const url = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(buildWhatsAppMessage())}`;
		window.open(url, '_blank', 'noopener,noreferrer');
	}
</script>

{#if whatsappDigits}
	<div class="pt-1 space-y-2">
		<div class="relative flex items-center justify-center">
			<div class="border-t border-slate-200 w-full"></div>
			<span class="bg-white px-3 text-[11px] font-bold text-slate-400 whitespace-nowrap">অথবা সরাসরি</span>
			<div class="border-t border-slate-200 w-full"></div>
		</div>

		<button
			type="button"
			onclick={handleWhatsAppOrder}
			class="w-full py-3.5 px-4 rounded-2xl border-2 border-[#25D366] bg-[#25D366]/10 hover:bg-[#25D366] text-[#128C7E] hover:text-white font-extrabold text-sm sm:text-base transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs active:scale-[0.98]"
		>
			<MessageCircle class="w-5 h-5 fill-current shrink-0" />
			<span>WhatsApp-এ সরাসরি অর্ডার করুন</span>
		</button>
		<p class="text-[11px] text-center text-slate-500">
			আপনার নির্বাচিত কালার, সাইজ ও তথ্যসহ সরাসরি WhatsApp-এ অর্ডার মেসেজ চলে যাবে
		</p>
	</div>
{/if}
