<script lang="ts">
	import { Copy } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { Button, Input } from '#lib/components/ui';

	let { value, label = '' }: { value: string; label?: string } = $props();

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			toast.success(`${label || 'মান'} কপি হয়েছে`);
		} catch {
			toast.error('কপি করা যায়নি, হাতে সিলেক্ট করে কপি করুন।');
		}
	}
</script>

<div class="flex items-center gap-2">
	<Input readonly {value} class="min-w-0 flex-1 font-mono text-xs" aria-label={label} />
	<Button
		type="button"
		variant="outline"
		size="sm"
		onclick={copy}
		class="shrink-0 gap-1.5"
		aria-label="কপি"
	>
		<Copy class="h-3.5 w-3.5" />
		<span class="hidden sm:inline">Copy</span>
	</Button>
</div>
