<script lang="ts">
	import { Lock } from 'lucide-svelte';

	interface Props {
		menuId: string;
		allowedMenus?: string[];
		active?: boolean;
	}

	let { menuId, allowedMenus = [], active = false }: Props = $props();

	const isLocked = $derived(
		Array.isArray(allowedMenus) && allowedMenus.length > 0 && !allowedMenus.includes('*') && !allowedMenus.includes(menuId)
	);
</script>

{#if isLocked}
	<span
		class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider shrink-0 {active
			? 'bg-amber-300 text-amber-950'
			: 'bg-amber-100 text-amber-800 border border-amber-300/80'}"
		title="এই মেনুটি প্রো সাবস্ক্রিপশন প্ল্যানের অংশ"
	>
		<Lock class="w-2.5 h-2.5" /> PRO
	</span>
{/if}
