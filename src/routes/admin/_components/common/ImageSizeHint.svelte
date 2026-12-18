<script lang="ts">
	import { Badge } from '#lib/components/ui';
	import { Maximize2 } from 'lucide-svelte';

	interface Props {
		size: string;
		ratio?: string;
		note?: string;
	}

	let { size, ratio = '', note = 'অটো WebP' }: Props = $props();
</script>

<div class="inline-flex flex-wrap items-center gap-1.5 mt-1">
	<Badge
		variant="outline"
		class="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold bg-indigo-50/80 text-indigo-700 border-indigo-200/80 px-2 py-0.5 rounded-md"
	>
		<Maximize2 class="w-3 h-3 shrink-0" />
		<span>প্রস্তাবিত সাইজ: {size}{ratio ? ` (${ratio})` : ''}</span>
	</Badge>
	{#if note}
		<Badge
			variant="secondary"
			class="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-1.5 py-0.5 rounded-md"
		>
			{note}
		</Badge>
	{/if}
</div>
