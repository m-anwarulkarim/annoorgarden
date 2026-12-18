<script lang="ts">
	import { ChevronDown, HelpCircle } from 'lucide-svelte';
	import { Badge, Card } from '#lib/components/ui';

	export interface LandingFaqItem {
		question: string;
		answer: string;
	}

	interface Props {
		faqs?: LandingFaqItem[];
		title?: string;
		subtitle?: string;
	}

	let {
		faqs = [],
		title = 'সাধারণ প্রশ্নোত্তর (FAQ)',
		subtitle = 'অর্ডার করার আগে পণ্য সম্পর্কে প্রয়োজনীয় তথ্য জেনে নিন'
	}: Props = $props();

	let openIndex = $state<number | null>(0);

	function toggle(idx: number) {
		openIndex = openIndex === idx ? null : idx;
	}
</script>

{#if faqs && faqs.length > 0}
	<section class="max-w-3xl mx-auto px-4 py-8 sm:py-12">
		<div class="text-center mb-6 sm:mb-8">
			<Badge variant="outline" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border-emerald-200 text-emerald-800 text-xs font-bold mb-2.5">
				<HelpCircle class="w-3.5 h-3.5" />
				প্রশ্ন ও উত্তর
			</Badge>
			<h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
				{title}
			</h2>
			{#if subtitle}
				<p class="text-xs sm:text-sm text-slate-500 mt-1.5">{subtitle}</p>
			{/if}
		</div>

		<div class="space-y-3">
			{#each faqs as faq, idx (idx)}
				{@const isOpen = openIndex === idx}
				<Card
					class="rounded-2xl border transition-all overflow-hidden bg-white py-0 gap-0 {isOpen
						? 'border-emerald-300 shadow-md shadow-emerald-900/5'
						: 'border-slate-200/90 hover:border-slate-300 shadow-none'}"
				>
					<button
						type="button"
						onclick={() => toggle(idx)}
						aria-expanded={isOpen}
						class="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
					>
						<div class="flex items-start gap-3">
							<span
								class="w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 mt-0.5 transition-colors {isOpen
									? 'bg-emerald-600 text-white'
									: 'bg-slate-100 text-slate-600'}"
							>
								{idx + 1}
							</span>
							<span class="text-sm sm:text-base font-bold text-slate-900 leading-snug">
								{faq.question}
							</span>
						</div>
						<ChevronDown
							class="w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 {isOpen
								? 'rotate-180 text-emerald-600'
								: ''}"
						/>
					</button>

					{#if isOpen}
						<div class="px-4 sm:px-5 pb-4 sm:pb-5 pt-0 pl-[3.25rem] sm:pl-[3.5rem] text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
							{faq.answer}
						</div>
					{/if}
				</Card>
			{/each}
		</div>
	</section>
{/if}
