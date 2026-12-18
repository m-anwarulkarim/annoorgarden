<script lang="ts">
	import { Truck, Wallet, CheckCircle2, ArrowRight, Clock } from 'lucide-svelte';

	interface Props {
		courierSummary: {
			dispatchedToday: number;
			inTransitCount: number;
			deliveredCount: number;
			liveBalance: number;
			netPayableTotal: number;
			liveBalanceProvider: string;
		};
	}

	let { courierSummary }: Props = $props();

	function formatTaka(amount: number): string {
		return '৳ ' + Math.round(amount || 0).toLocaleString('en-IN');
	}
</script>

<div class="bg-gradient-to-r from-white via-indigo-50/50 to-violet-50/60 text-slate-900 rounded-3xl p-4 sm:p-5 shadow-2xs border border-indigo-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4 font-['Anek_Bangla',sans-serif]">
	<div class="flex items-center gap-3.5">
		<div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#5845eb] to-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20">
			<Truck class="w-5 h-5 stroke-[2.2]" />
		</div>
		<div>
			<div class="flex items-center gap-2">
				<h2 class="text-sm sm:text-base font-black tracking-tight text-slate-900">
					কুরিয়ার অপারেশন ও ডেলিভারি ওভারভিউ
				</h2>
				<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
					<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Live
				</span>
			</div>
			<p class="text-xs text-slate-500 mt-0.5">
				আজকের বুকিং, রাস্তায় থাকা পার্সেল ও কুরিয়ার ওয়ালেট ব্যালেন্স ট্র্যাকিং
			</p>
		</div>
	</div>

	<!-- Stats Badges Strip (Light Pastel Executive Cards) -->
	<div class="flex flex-wrap items-center gap-2 sm:gap-2.5">
		<!-- 1. Dispatched Today -->
		<div class="bg-white px-3 py-1.5 rounded-2xl border border-sky-200/90 shadow-2xs flex items-center gap-2">
			<div class="w-7 h-7 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
				<Clock class="w-3.5 h-3.5" />
			</div>
			<div class="text-left">
				<div class="text-[10px] text-slate-500 font-semibold">আজকের বুকিং</div>
				<div class="text-xs font-black text-slate-900">{courierSummary?.dispatchedToday ?? 0} টি</div>
			</div>
		</div>

		<!-- 2. In Transit -->
		<div class="bg-white px-3 py-1.5 rounded-2xl border border-amber-200/90 shadow-2xs flex items-center gap-2">
			<div class="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
				<Truck class="w-3.5 h-3.5" />
			</div>
			<div class="text-left">
				<div class="text-[10px] text-slate-500 font-semibold">ইন-ট্রানজিট</div>
				<div class="text-xs font-black text-amber-700">{courierSummary?.inTransitCount ?? 0} টি</div>
			</div>
		</div>

		<!-- 3. Delivered Today -->
		<div class="bg-white px-3 py-1.5 rounded-2xl border border-emerald-200/90 shadow-2xs flex items-center gap-2">
			<div class="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
				<CheckCircle2 class="w-3.5 h-3.5" />
			</div>
			<div class="text-left">
				<div class="text-[10px] text-slate-500 font-semibold">ডেলিভার্ড</div>
				<div class="text-xs font-black text-emerald-700">{courierSummary?.deliveredCount ?? 0} টি</div>
			</div>
		</div>

		<!-- 4. Live Wallet Balance -->
		<div class="bg-emerald-50/80 px-3 py-1.5 rounded-2xl border border-emerald-200 shadow-2xs flex items-center gap-2">
			<div class="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
				<Wallet class="w-3.5 h-3.5" />
			</div>
			<div class="text-left">
				<div class="text-[10px] text-emerald-800 font-semibold">কুরিয়ার ওয়ালেট</div>
				<div class="text-xs font-black text-emerald-950">{formatTaka(courierSummary?.liveBalance ?? 0)}</div>
			</div>
		</div>

		<!-- Action link to full courier hub -->
		<a
			href="/admin/courier"
			class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-black bg-[#5845eb] hover:bg-[#4a38d9] text-white shadow-sm shadow-indigo-500/20 transition-all cursor-pointer hover:gap-2 shrink-0"
		>
			<span>কুরিয়ার হাব</span>
			<ArrowRight class="w-3.5 h-3.5" />
		</a>
	</div>
</div>
