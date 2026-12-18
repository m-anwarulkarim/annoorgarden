<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		variant?: 'violet' | 'dark' | 'light';
		class?: string;
	}

	let { variant = 'dark', class: className = '' }: Props = $props();

	const credit = $derived.by(() => {
		const raw = (page.data as any)?.developerCredit;
		return {
			enabled: raw?.enabled !== false,
			prefixText: String(raw?.prefixText ?? 'Developed by').trim(),
			developerName: String(raw?.developerName ?? 'Haq Plus IT').trim(),
			whatsappNumber: String(raw?.whatsappNumber ?? '01602867954').trim(),
			whatsappMessage: String(
				raw?.whatsappMessage ?? 'Hello Haq Plus IT, I want to build an e-commerce website.'
			).trim()
		};
	});

	const whatsappHref = $derived.by(() => {
		const digits = credit.whatsappNumber.replace(/\D/g, '');
		if (!digits) return '#';
		const normalized = digits.startsWith('0') && digits.length === 11 ? `88${digits}` : digits;
		const query = credit.whatsappMessage ? `?text=${encodeURIComponent(credit.whatsappMessage)}` : '';
		return `https://wa.me/${normalized}${query}`;
	});

	const containerClasses = $derived(
		variant === 'violet'
			? 'flex items-center gap-1.5 text-[11px] sm:text-xs text-white/80'
			: variant === 'light'
				? 'flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-600'
				: 'flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-400'
	);

	const pillClasses = $derived(
		variant === 'violet'
			? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold transition-all shadow-xs'
			: variant === 'light'
				? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold transition-all'
				: 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold transition-all'
	);
</script>

{#if credit.enabled && credit.developerName}
	<div class="{containerClasses} {className}">
		{#if credit.prefixText}
			<span>{credit.prefixText}</span>
		{/if}
		<a
			href={whatsappHref}
			target="_blank"
			rel="noopener noreferrer"
			title="Chat with {credit.developerName} on WhatsApp"
			class={pillClasses}
		>
			<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
				<path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.359 4.984L2 22l5.203-1.359c1.453.797 3.094 1.219 4.828 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.422 1.344-1.969 1.422-.5.078-1.156.109-1.859-.109-.438-.141-1-.328-1.719-.641-3.031-1.313-5.016-4.375-5.172-4.578-.141-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375s.406.016.578.016c.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.328.031.531-.094.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.141-.313.313-.141.609.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.422 1.5.297.141.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.281.094 1.75.828 2.047.984.297.156.5.219.578.344.078.141.078.797-.172 1.5z" />
			</svg>
			<span>{credit.developerName}</span>
		</a>
	</div>
{/if}
