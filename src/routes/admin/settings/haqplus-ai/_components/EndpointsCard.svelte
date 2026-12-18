<script lang="ts">
	import { Link2 } from 'lucide-svelte';
	import { Card, Badge } from '#lib/components/ui';
	import CopyField from './CopyField.svelte';

	interface Endpoint {
		id: string;
		label: string;
		method: string;
		url: string;
		hint: string;
	}
	let { endpoints }: { endpoints: Endpoint[] } = $props();
</script>

<Card class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs">
	<div class="mb-4 flex items-center gap-3">
		<div
			class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#6d5bd0] text-white"
		>
			<Link2 class="h-4 w-4" />
		</div>
		<div>
			<h3 class="text-sm font-bold text-slate-900">HaqPlus ড্যাশবোর্ডে বসানোর URL</h3>
			<p class="text-[11px] text-slate-500">
				HaqPlus Integration পেজে এগুলো পেস্ট করুন। Auth header: <code>Authorization</code>, মান:
				<code>Bearer &lt;আপনার API token&gt;</code>
			</p>
		</div>
	</div>
	<div class="space-y-3">
		{#each endpoints as endpoint (endpoint.id)}
			<div class="space-y-1">
				<div class="flex flex-wrap items-center gap-2">
					<span class="text-xs font-bold text-slate-700">{endpoint.label}</span>
					<Badge variant="outline" class="text-[10px]">{endpoint.method}</Badge>
				</div>
				<CopyField value={endpoint.url} label={endpoint.label} />
				<p class="text-[11px] text-slate-400">{endpoint.hint}</p>
			</div>
		{/each}
	</div>
</Card>
