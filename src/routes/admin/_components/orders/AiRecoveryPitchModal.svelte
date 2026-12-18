<script lang="ts">
	import { Sparkles, MessageCircle, Copy, PhoneCall, X, RefreshCw, Check } from 'lucide-svelte';
	import { Button, Badge } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		order: any | null;
		onClose: () => void;
	}

	let { order = null, onClose }: Props = $props();

	let isLoading = $state(false);
	let pitch = $state<{
		whatsapp_message_bn: string;
		sms_text_bn: string;
		call_script_bn: string;
	} | null>(null);
	let copiedField = $state<string | null>(null);

	$effect(() => {
		if (order) {
			void loadPitch(order);
		} else {
			pitch = null;
		}
	});

	async function loadPitch(targetOrder: any) {
		isLoading = true;
		pitch = null;
		try {
			const res = await callMerchantAi<typeof pitch>('recovery-pitch', {
				customer_name: targetOrder.customerName || 'সম্মানিত গ্রাহক',
				customer_phone: targetOrder.customerPhone || targetOrder.customerEmail || '',
				shipping_address: targetOrder.shippingAddress || '',
				drop_off_stage: targetOrder.dropOffStage || '',
				cart_items: (targetOrder.parsedItems || []).map((it: any) => ({
					name: it.name,
					quantity: it.quantity || 1,
					price: it.price || 0
				})),
				cart_total: targetOrder.total || 0
			});
			if (res) pitch = res;
		} finally {
			isLoading = false;
		}
	}

	function copyText(key: string, text: string) {
		navigator.clipboard.writeText(text);
		copiedField = key;
		toast.success('কপি করা হয়েছে!');
		setTimeout(() => {
			if (copiedField === key) copiedField = null;
		}, 1800);
	}

	function sendWhatsApp() {
		if (!order || !pitch?.whatsapp_message_bn) return;
		const rawPhone = order.customerEmail || order.customerPhone || '';
		const clean = String(rawPhone).replace(/[^0-9]/g, '');
		if (!clean) {
			toast.error('গ্রাহকের ফোন নম্বর পাওয়া যায়নি!');
			return;
		}
		const formatted = clean.startsWith('88') ? clean : clean.startsWith('01') ? `88${clean}` : clean;
		window.open(`https://wa.me/${formatted}?text=${encodeURIComponent(pitch.whatsapp_message_bn)}`, '_blank');
		toast.success('হোয়াটসঅ্যাপ ওপেন করা হয়েছে!');
	}
</script>

{#if order}
	<div class="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
		<div class="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95">
			<div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-indigo-50/50">
				<div class="flex items-center gap-2.5">
					<div class="w-8 h-8 rounded-xl bg-[#5845eb] text-white flex items-center justify-center">
						<Sparkles class="w-4 h-4" />
					</div>
					<div>
						<h3 class="text-sm font-black text-slate-900">AI ইনকমপ্লিট অর্ডার রিকভারি পিচ</h3>
						<p class="text-[11px] text-slate-500">
							{order.customerName || 'গ্রাহক'} • সম্ভাব্য বিল ৳{(order.total || 0).toLocaleString()}
						</p>
					</div>
				</div>
				<button
					type="button"
					onclick={onClose}
					class="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<div class="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
				{#if isLoading}
					<div class="py-10 flex flex-col items-center justify-center gap-2.5 text-slate-600">
						<RefreshCw class="w-6 h-6 text-[#5845eb] animate-spin" />
						<p class="text-xs font-bold">কাস্টমারের কার্ট বিশ্লেষণ করে পার্সোনালাইজড মেসেজ লেখা হচ্ছে...</p>
					</div>
				{:else if pitch}
					<!-- WhatsApp Message -->
					<div class="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-2.5">
						<div class="flex items-center justify-between">
							<Badge class="bg-emerald-600 text-white text-[10px] font-bold">WhatsApp রিকভারি মেসেজ</Badge>
							<button
								type="button"
								onclick={() => copyText('wa', pitch!.whatsapp_message_bn)}
								class="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
							>
								{#if copiedField === 'wa'}<Check class="w-3 h-3" /> কপি হয়েছে{:else}<Copy class="w-3 h-3" /> কপি{/if}
							</button>
						</div>
						<p class="text-xs text-slate-800 whitespace-pre-line leading-relaxed">{pitch.whatsapp_message_bn}</p>
						<Button
							type="button"
							size="sm"
							onclick={sendWhatsApp}
							class="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
						>
							<MessageCircle class="w-4 h-4 mr-1.5" /> ১-ক্লিকে WhatsApp-এ পাঠান
						</Button>
					</div>

					<!-- SMS -->
					<div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5">
						<div class="flex items-center justify-between">
							<Badge variant="outline" class="text-[10px] font-bold">সংক্ষিপ্ত SMS টেক্সট</Badge>
							<button
								type="button"
								onclick={() => copyText('sms', pitch!.sms_text_bn)}
								class="text-[11px] font-bold text-[#5845eb] hover:underline inline-flex items-center gap-1 cursor-pointer"
							>
								{#if copiedField === 'sms'}<Check class="w-3 h-3" /> কপি হয়েছে{:else}<Copy class="w-3 h-3" /> কপি{/if}
							</button>
						</div>
						<p class="text-xs text-slate-700">{pitch.sms_text_bn}</p>
					</div>

					<!-- Call Script -->
					<div class="p-3.5 rounded-2xl border border-blue-200 bg-blue-50/40 space-y-1.5">
						<div class="flex items-center justify-between">
							<Badge class="bg-blue-600 text-white text-[10px] font-bold">📞 ফোন কল স্ক্রিপ্ট (মডারেটরের জন্য)</Badge>
							<a
								href="tel:{order.customerEmail || order.customerPhone}"
								class="text-[11px] font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
							>
								<PhoneCall class="w-3 h-3" /> এখনই কল দিন
							</a>
						</div>
						<p class="text-xs text-slate-800 leading-relaxed">{pitch.call_script_bn}</p>
					</div>
				{:else}
					<div class="py-6 text-center space-y-2">
						<p class="text-xs text-slate-500">পিচ তৈরি করা যায়নি। আবার চেষ্টা করুন।</p>
						<Button type="button" size="sm" onclick={() => loadPitch(order)} class="rounded-xl text-xs">আবার চেষ্টা করুন</Button>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
