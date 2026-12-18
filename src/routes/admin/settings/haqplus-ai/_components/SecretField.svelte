<script lang="ts">
	import { Eye, EyeOff } from 'lucide-svelte';
	import { Input } from '#lib/components/ui';

	let {
		value = $bindable(''),
		label,
		placeholder = '',
		hint = ''
	}: { value?: string; label: string; placeholder?: string; hint?: string } = $props();

	let visible = $state(false);
</script>

<div class="space-y-1.5">
	<label class="text-xs font-bold text-slate-700">
		{label}
		<span class="relative mt-1.5 block font-normal">
			<Input
				type={visible ? 'text' : 'password'}
				bind:value
				{placeholder}
				autocomplete="off"
				class="pr-10 font-mono text-xs"
			/>
			<button
				type="button"
				onclick={() => (visible = !visible)}
				class="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
				aria-label={visible ? 'লুকান' : 'দেখান'}
			>
				{#if visible}<EyeOff class="h-3.5 w-3.5" />{:else}<Eye class="h-3.5 w-3.5" />{/if}
			</button>
		</span>
	</label>
	{#if hint}<p class="text-[11px] text-slate-400">{hint}</p>{/if}
</div>
