<script lang="ts">
	import Header1 from './Header1.svelte';
	import Header2 from './Header2.svelte';
	import Header3 from './Header3.svelte';
	import Header4 from './Header4.svelte';
	import Header5 from './Header5.svelte';
	import Header6 from './Header6.svelte';

	interface Props {
		activeHeader?: string;
		user?: { name?: string; email?: string; image?: string | null } | null;
		onOpenAuth?: () => void;
	}

	let {
		activeHeader = 'header_1',
		user = null,
		onOpenAuth = () => {}
	}: Props = $props();

	let normalizedHeader = $derived((activeHeader || 'header_1').toLowerCase().trim());
</script>

{#if normalizedHeader === 'header_6'}
	<Header6 {user} {onOpenAuth} />
{:else if normalizedHeader === 'header_5'}
	<Header5 {user} {onOpenAuth} />
{:else if normalizedHeader === 'header_4'}
	<Header4 {user} {onOpenAuth} />
{:else if normalizedHeader === 'header_3'}
	<Header3 {user} {onOpenAuth} />
{:else if normalizedHeader === 'header_2'}
	<Header2 {user} {onOpenAuth} />
{:else}
	<!-- Header 1 is default -->
	<Header1 {user} {onOpenAuth} />
{/if}

