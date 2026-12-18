<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		config: { publicKey: string; widgetUrl: string; apiOrigin: string };
	}

	let { config }: Props = $props();

	// widget.js reads its settings from its own <script> tag and builds its UI inside a Shadow
	// DOM host (<div data-haqplus-widget>). The tag is added once after hydration, so the widget
	// costs nothing before the page is interactive. When the visitor navigates to a page where
	// the widget must not show (checkout, sign-in), the host is hidden instead of reloaded.
	const host = () => document.querySelector<HTMLElement>('div[data-haqplus-widget]');

	onMount(() => {
		const existing = host();
		if (existing) {
			existing.style.display = '';
		} else if (!document.querySelector('script[data-haqplus-loader]')) {
			const script = document.createElement('script');
			script.src = config.widgetUrl;
			script.defer = true;
			script.dataset.publicKey = config.publicKey;
			script.dataset.apiUrl = config.apiOrigin;
			script.dataset.haqplusLoader = 'true';
			document.body.appendChild(script);
		}
		return () => {
			const current = host();
			if (current) current.style.display = 'none';
		};
	});
</script>
