<script lang="ts">
	import { Sparkles, X, Send, Bot, RefreshCw, Copy, Check } from 'lucide-svelte';
	import { Button, Input } from '#lib/components/ui';
	import { toast } from 'svelte-sonner';
	import { callMerchantAi } from '#lib/client/merchant-ai';

	interface Props {
		data: any;
	}

	let { data }: Props = $props();

	let open = $state(false);
	let question = $state('');
	let isThinking = $state(false);
	let copiedIndex = $state<number | null>(null);
	let messages = $state<Array<{ role: 'user' | 'assistant'; content: string }>>([
		{
			role: 'assistant',
			content:
				'আসসালামু আলাইকুম! আমি আপনার স্টোরের AI ম্যানেজার। আজকের সেলস রিপোর্ট, পেন্ডিং অর্ডার, ফেসবুক পোস্ট, অথবা প্রোমোশনাল SMS — যেকোনো বিষয়ে আমাকে জিজ্ঞেস করুন!'
		}
	]);
	let suggestedPrompts = $state<string[]>([
		'আজকের স্টোরের সার্বিক অবস্থা সংক্ষেপে বলো',
		'সেলস বাড়ানোর জন্য একটি আকর্ষণীয় ফেসবুক অফার পোস্ট লেখো',
		'ইনকমপ্লিট অর্ডারের গ্রাহকদের জন্য একটি প্রোমো SMS লেখো'
	]);

	async function askCopilot(customPrompt?: string) {
		const text = (customPrompt ?? question).trim();
		if (!text || isThinking) return;

		question = '';
		messages = [...messages, { role: 'user', content: text }];
		isThinking = true;

		try {
			const snapshot = {
				store_name: data?.websiteInfo?.websiteName || 'Store',
				stats: data?.stats || {},
				sidebar_counts: data?.sidebarCounts || {},
				pending_reviews: data?.pendingReviewsCount ?? 0,
				customers_count: data?.customersCount ?? 0
			};

			const res = await callMerchantAi<{
				answer_bn: string;
				suggested_prompts_bn?: string[];
			}>('copilot', {
				question: text,
				store_snapshot: snapshot,
				history: messages.slice(-6)
			});

			if (res?.answer_bn) {
				messages = [...messages, { role: 'assistant', content: res.answer_bn }];
				if (Array.isArray(res.suggested_prompts_bn) && res.suggested_prompts_bn.length > 0) {
					suggestedPrompts = res.suggested_prompts_bn;
				}
			}
		} finally {
			isThinking = false;
		}
	}

	function copyReply(idx: number, content: string) {
		navigator.clipboard.writeText(content);
		copiedIndex = idx;
		toast.success('টেক্সট কপি করা হয়েছে!');
		setTimeout(() => {
			if (copiedIndex === idx) copiedIndex = null;
		}, 1800);
	}
</script>

<!-- Floating AI Manager Trigger (Works across all client themes including custom navbars) -->
<button
	type="button"
	onclick={() => (open = true)}
	class="fixed bottom-20 md:bottom-6 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#5845eb] to-violet-600 text-white text-xs font-black shadow-lg shadow-indigo-600/30 hover:scale-[1.03] transition-all cursor-pointer print:hidden"
	title="AI স্টোর ম্যানেজার ওপেন করুন"
>
	<Sparkles class="w-4 h-4" />
	<span>AI ম্যানেজার</span>
</button>

{#if open}
	<div class="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs print:hidden">
		<div class="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
			<!-- Header -->
			<div class="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/90 to-violet-50/70 flex items-center justify-between">
				<div class="flex items-center gap-2.5">
					<div class="w-9 h-9 rounded-2xl bg-[#5845eb] text-white flex items-center justify-center shadow-sm">
						<Bot class="w-5 h-5" />
					</div>
					<div>
						<h2 class="text-sm font-black text-slate-900">AI স্টোর ম্যানেজার (Copilot)</h2>
						<p class="text-[11px] text-slate-600">লাইভ স্টোর ডেটা ও মার্কেটিং অ্যাসিস্ট্যান্ট</p>
					</div>
				</div>
				<button
					type="button"
					onclick={() => (open = false)}
					class="p-1.5 rounded-xl text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
				>
					<X class="w-4 h-4" />
				</button>
			</div>

			<!-- Chat History -->
			<div class="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
				{#each messages as msg, idx}
					<div class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start'}">
						<div
							class="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line {msg.role === 'user'
								? 'bg-[#5845eb] text-white font-medium rounded-br-sm'
								: 'bg-white border border-slate-200/90 text-slate-800 shadow-2xs rounded-bl-sm'}"
						>
							<p>{msg.content}</p>
							{#if msg.role === 'assistant' && idx > 0}
								<button
									type="button"
									onclick={() => copyReply(idx, msg.content)}
									class="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-[#5845eb] hover:underline cursor-pointer"
								>
									{#if copiedIndex === idx}
										<Check class="w-3 h-3 text-emerald-600" /> কপি হয়েছে
									{:else}
										<Copy class="w-3 h-3" /> কপি করুন
									{/if}
								</button>
							{/if}
						</div>
					</div>
				{/each}

				{#if isThinking}
					<div class="flex justify-start">
						<div class="rounded-2xl px-3.5 py-2.5 bg-white border border-slate-200 text-xs text-slate-600 inline-flex items-center gap-2">
							<RefreshCw class="w-3.5 h-3.5 text-[#5845eb] animate-spin" />
							<span>স্টোরের তথ্য বিশ্লেষণ করছি...</span>
						</div>
					</div>
				{/if}
			</div>

			<!-- Quick Suggested Prompts -->
			{#if suggestedPrompts.length > 0 && !isThinking}
				<div class="px-4 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto no-scrollbar">
					{#each suggestedPrompts as prompt}
						<button
							type="button"
							onclick={() => askCopilot(prompt)}
							class="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-[#5845eb] border border-indigo-200/80 text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors"
						>
							✨ {prompt}
						</button>
					{/each}
				</div>
			{/if}

			<!-- Input Footer -->
			<form
				onsubmit={(e) => {
					e.preventDefault();
					askCopilot();
				}}
				class="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2"
			>
				<Input
					bind:value={question}
					placeholder="বাংলায় প্রশ্ন করুন বা কপি লিখতে বলুন..."
					class="h-10 rounded-xl text-xs flex-1"
				/>
				<Button
					type="submit"
					disabled={!question.trim() || isThinking}
					class="h-10 w-10 p-0 rounded-xl bg-[#5845eb] hover:bg-[#4834d4] text-white cursor-pointer shrink-0"
				>
					<Send class="w-4 h-4" />
				</Button>
			</form>
		</div>
	</div>
{/if}
