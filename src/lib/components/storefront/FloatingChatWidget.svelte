<script lang="ts">
	import { MessageCircle, Phone, X } from 'lucide-svelte';
	import {
		buildActiveChatChannels,
		type ActiveChatChannel,
		type ChatWidgetConfig
	} from '#lib/utils/chat-widget';

	interface Props {
		config?: ChatWidgetConfig | null;
		/** When true, renders inline inside an admin preview container instead of fixed to viewport */
		preview?: boolean;
		/** When true, shifts upward on bottom-right so it never overlaps the HaqPlus AI launcher */
		offsetForAiWidget?: boolean;
	}

	let { config, preview = false, offsetForAiWidget = false }: Props = $props();

	let isExpanded = $state(false);

	const channels = $derived(buildActiveChatChannels(config));
	const isSingle = $derived(channels.length === 1);
	const singleChannel = $derived<ActiveChatChannel | null>(channels.length === 1 ? channels[0] : null);
	const isLeft = $derived(config?.buttonPosition === 'bottom-left');

	function toggleExpanded() {
		isExpanded = !isExpanded;
	}

	function closeExpanded() {
		isExpanded = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && isExpanded) {
			isExpanded = false;
		}
	}

	function channelColors(id: ActiveChatChannel['id']): string {
		if (id === 'whatsapp') return 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-emerald-500/35';
		if (id === 'messenger') return 'bg-gradient-to-tr from-[#0084FF] via-[#0099FF] to-[#A033FF] text-white shadow-blue-500/35';
		if (id === 'facebook') return 'bg-[#1877F2] hover:bg-[#1465d1] text-white shadow-blue-600/35';
		return 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/30';
	}

	function ringColor(id: ActiveChatChannel['id']): string {
		if (id === 'whatsapp') return 'bg-[#25D366]';
		if (id === 'messenger') return 'bg-[#0084FF]';
		if (id === 'facebook') return 'bg-[#1877F2]';
		return 'bg-slate-800';
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if channels.length > 0}
	<!-- Click-outside backdrop when multi-channel speed dial is open -->
	{#if isExpanded && !preview}
		<button
			type="button"
			onclick={closeExpanded}
			aria-label="চ্যাট মেনু বন্ধ করুন"
			class="fixed inset-0 z-40 bg-transparent cursor-default"
		></button>
	{/if}

	<div
		class="{preview
			? 'relative inline-flex flex-col'
			: `floating-chat-launcher fixed z-50 transition-all duration-300 ${offsetForAiWidget && !isLeft ? 'bottom-[152px] md:bottom-24' : 'bottom-[84px] md:bottom-6'} ${isLeft ? 'left-4 sm:left-6' : 'right-4 sm:right-6'} flex flex-col`} {isLeft
			? 'items-start'
			: 'items-end'} font-['Anek_Bangla',sans-serif]"
	>
		{#if isSingle && singleChannel}
			<!-- SINGLE CHANNEL MODE: Direct animated floating icon (e.g. WhatsApp) -->
			<a
				href={preview ? undefined : singleChannel.href}
				target={singleChannel.external && !preview ? '_blank' : undefined}
				rel={singleChannel.external && !preview ? 'noopener noreferrer' : undefined}
				onclick={(e) => {
					if (preview) e.preventDefault();
				}}
				aria-label={singleChannel.label}
				class="group relative flex items-center gap-2.5"
			>
				{#if !isLeft}
					<span
						class="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-800 text-xs font-bold shadow-lg border border-slate-200/80 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 pointer-events-none whitespace-nowrap"
					>
						{singleChannel.label}-এ চ্যাট করুন
					</span>
				{/if}

				<span class="relative flex items-center justify-center w-13 h-13 sm:w-14 sm:h-14 rounded-full shadow-xl transition-transform duration-300 group-hover:scale-105 active:scale-95 chat-float-btn {channelColors(singleChannel.id)}">
					<!-- Pulsing Sonar Rings -->
					<span class="absolute inset-0 rounded-full opacity-40 animate-ping pointer-events-none {ringColor(singleChannel.id)}" style="animation-duration: 2.2s;"></span>
					<span class="relative z-10 flex items-center justify-center">
						{#if singleChannel.id === 'whatsapp'}
							<svg viewBox="0 0 32 32" class="w-7 h-7 fill-current" aria-hidden="true">
								<path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.65 1.781 6.673L2.667 29.333l6.843-1.747A13.27 13.27 0 0 0 16.004 29.333C23.368 29.333 29.333 23.36 29.333 16S23.368 2.667 16.004 2.667zm0 24.427c-2.06 0-4.073-.553-5.827-1.6l-.418-.248-4.06 1.036 1.084-3.958-.273-.433a11.05 11.05 0 0 1-1.699-5.884c0-6.12 4.979-11.094 11.193-11.094 6.12 0 11.094 4.974 11.094 11.094 0 6.12-4.974 11.087-11.094 11.087zm6.087-8.308c-.333-.167-1.973-.973-2.28-1.084-.306-.112-.528-.167-.751.167-.223.333-.861 1.084-1.056 1.307-.195.223-.39.25-.723.084-.333-.167-1.407-.519-2.681-1.654-.991-.884-1.66-1.975-1.855-2.308-.195-.333-.021-.514.146-.68.15-.149.333-.39.5-.584.167-.195.223-.333.333-.556.112-.223.056-.418-.028-.584-.084-.167-.751-1.808-1.029-2.475-.271-.651-.546-.563-.751-.573l-.64-.011c-.223 0-.584.084-.89.418-.306.333-1.168 1.14-1.168 2.781 0 1.64 1.196 3.226 1.363 3.449.167.223 2.354 3.595 5.702 5.041.797.344 1.419.55 1.904.703.8.254 1.528.218 2.104.132.642-.096 1.973-.807 2.251-1.586.278-.779.278-1.446.195-1.586-.083-.139-.306-.222-.639-.389z" />
							</svg>
						{:else if singleChannel.id === 'messenger'}
							<svg viewBox="0 0 32 32" class="w-7 h-7 fill-current" aria-hidden="true">
								<path d="M16 2.667C8.453 2.667 2.667 8.173 2.667 15.6c0 3.88 1.586 7.227 4.173 9.533.213.2.347.467.36.76l.067 2.373a1.07 1.07 0 0 0 1.506.947l2.64-1.16a1.07 1.07 0 0 1 .72-.053c1.214.333 2.507.507 3.867.507 7.547 0 13.333-5.507 13.333-12.933C29.333 8.173 23.547 2.667 16 2.667zm8.013 9.933-3.92 6.213a2 2 0 0 1-2.893.534l-3.12-2.347a.8.8 0 0 0-.96 0l-4.213 3.2c-.56.427-1.294-.24-.92-.84l3.92-6.213a2 2 0 0 1 2.893-.534l3.12 2.347a.8.8 0 0 0 .96 0l4.213-3.2c.56-.427 1.294.24.92.84z" />
							</svg>
						{:else if singleChannel.id === 'facebook'}
							<svg viewBox="0 0 32 32" class="w-7 h-7 fill-current" aria-hidden="true">
								<path d="M29.333 16c0-7.364-5.97-13.333-13.333-13.333S2.667 8.636 2.667 16c0 6.655 4.876 12.171 11.25 13.171v-9.317h-3.386V16h3.386v-2.937c0-3.342 1.991-5.188 5.037-5.188 1.459 0 2.985.26 2.985.26v3.281h-1.681c-1.657 0-2.173 1.028-2.173 2.083V16h3.698l-.591 3.854h-3.107v9.317C24.457 28.171 29.333 22.655 29.333 16z" />
							</svg>
						{:else}
							<Phone class="w-6 h-6" />
						{/if}
					</span>
				</span>

				{#if isLeft}
					<span
						class="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-800 text-xs font-bold shadow-lg border border-slate-200/80 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 pointer-events-none whitespace-nowrap"
					>
						{singleChannel.label}-এ চ্যাট করুন
					</span>
				{/if}
			</a>
		{:else}
			<!-- MULTI-CHANNEL SPEED DIAL MODE: 1 animated launcher button -> expands all active channels -->
			<div
				class="flex flex-col gap-2.5 mb-3 transition-all duration-200 {isLeft ? 'items-start' : 'items-end'} {isExpanded
					? 'pointer-events-auto'
					: 'pointer-events-none'}"
			>
				{#each channels as ch, idx (ch.id)}
					{@const reverseDelay = (channels.length - 1 - idx) * 45}
					<a
						href={preview ? undefined : ch.href}
						target={ch.external && !preview ? '_blank' : undefined}
						rel={ch.external && !preview ? 'noopener noreferrer' : undefined}
						onclick={(e) => {
							if (preview) e.preventDefault();
							else closeExpanded();
						}}
						style="transition-delay: {isExpanded ? `${reverseDelay}ms` : '0ms'};"
						class="group flex items-center gap-2.5 transition-all duration-300 ease-out {isExpanded
							? 'opacity-100 translate-y-0 scale-100'
							: 'opacity-0 translate-y-4 scale-75'}"
					>
						{#if !isLeft}
							<span class="px-3 py-1.5 rounded-full bg-white text-slate-800 text-xs font-bold shadow-md border border-slate-200/90 whitespace-nowrap group-hover:bg-slate-50 transition">
								{ch.label}
							</span>
						{/if}

						<span class="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110 active:scale-95 {channelColors(ch.id)}">
							{#if ch.id === 'whatsapp'}
								<svg viewBox="0 0 32 32" class="w-6 h-6 fill-current" aria-hidden="true">
									<path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.65 1.781 6.673L2.667 29.333l6.843-1.747A13.27 13.27 0 0 0 16.004 29.333C23.368 29.333 29.333 23.36 29.333 16S23.368 2.667 16.004 2.667zm0 24.427c-2.06 0-4.073-.553-5.827-1.6l-.418-.248-4.06 1.036 1.084-3.958-.273-.433a11.05 11.05 0 0 1-1.699-5.884c0-6.12 4.979-11.094 11.193-11.094 6.12 0 11.094 4.974 11.094 11.094 0 6.12-4.974 11.087-11.094 11.087zm6.087-8.308c-.333-.167-1.973-.973-2.28-1.084-.306-.112-.528-.167-.751.167-.223.333-.861 1.084-1.056 1.307-.195.223-.39.25-.723.084-.333-.167-1.407-.519-2.681-1.654-.991-.884-1.66-1.975-1.855-2.308-.195-.333-.021-.514.146-.68.15-.149.333-.39.5-.584.167-.195.223-.333.333-.556.112-.223.056-.418-.028-.584-.084-.167-.751-1.808-1.029-2.475-.271-.651-.546-.563-.751-.573l-.64-.011c-.223 0-.584.084-.89.418-.306.333-1.168 1.14-1.168 2.781 0 1.64 1.196 3.226 1.363 3.449.167.223 2.354 3.595 5.702 5.041.797.344 1.419.55 1.904.703.8.254 1.528.218 2.104.132.642-.096 1.973-.807 2.251-1.586.278-.779.278-1.446.195-1.586-.083-.139-.306-.222-.639-.389z" />
								</svg>
							{:else if ch.id === 'messenger'}
								<svg viewBox="0 0 32 32" class="w-6 h-6 fill-current" aria-hidden="true">
									<path d="M16 2.667C8.453 2.667 2.667 8.173 2.667 15.6c0 3.88 1.586 7.227 4.173 9.533.213.2.347.467.36.76l.067 2.373a1.07 1.07 0 0 0 1.506.947l2.64-1.16a1.07 1.07 0 0 1 .72-.053c1.214.333 2.507.507 3.867.507 7.547 0 13.333-5.507 13.333-12.933C29.333 8.173 23.547 2.667 16 2.667zm8.013 9.933-3.92 6.213a2 2 0 0 1-2.893.534l-3.12-2.347a.8.8 0 0 0-.96 0l-4.213 3.2c-.56.427-1.294-.24-.92-.84l3.92-6.213a2 2 0 0 1 2.893-.534l3.12 2.347a.8.8 0 0 0 .96 0l4.213-3.2c.56-.427 1.294.24.92.84z" />
								</svg>
							{:else if ch.id === 'facebook'}
								<svg viewBox="0 0 32 32" class="w-6 h-6 fill-current" aria-hidden="true">
									<path d="M29.333 16c0-7.364-5.97-13.333-13.333-13.333S2.667 8.636 2.667 16c0 6.655 4.876 12.171 11.25 13.171v-9.317h-3.386V16h3.386v-2.937c0-3.342 1.991-5.188 5.037-5.188 1.459 0 2.985.26 2.985.26v3.281h-1.681c-1.657 0-2.173 1.028-2.173 2.083V16h3.698l-.591 3.854h-3.107v9.317C24.457 28.171 29.333 22.655 29.333 16z" />
								</svg>
							{:else}
								<Phone class="w-5 h-5" />
							{/if}
						</span>

						{#if isLeft}
							<span class="px-3 py-1.5 rounded-full bg-white text-slate-800 text-xs font-bold shadow-md border border-slate-200/90 whitespace-nowrap group-hover:bg-slate-50 transition">
								{ch.label}
							</span>
						{/if}
					</a>
				{/each}
			</div>

			<!-- Main Animated Toggle Button -->
			<button
				type="button"
				onclick={toggleExpanded}
				aria-expanded={isExpanded}
				aria-label={isExpanded ? 'চ্যাট অপশন বন্ধ করুন' : 'আমাদের সাথে যোগাযোগ করুন'}
				class="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 cursor-pointer active:scale-95 {isExpanded
					? 'bg-slate-900 text-white rotate-90 shadow-slate-900/35'
					: 'bg-gradient-to-tr from-[#25D366] via-[#128C7E] to-[#0084FF] text-white shadow-emerald-600/35 chat-float-btn'}"
			>
				{#if !isExpanded}
					<span class="absolute inset-0 rounded-full bg-[#25D366] opacity-35 animate-ping pointer-events-none" style="animation-duration: 2.4s;"></span>
					<span class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white shadow-xs">
						{channels.length}
					</span>
				{/if}

				<span class="relative z-10 flex items-center justify-center">
					{#if isExpanded}
						<X class="w-6 h-6" />
					{:else}
						<MessageCircle class="w-7 h-7 fill-white/15" />
					{/if}
				</span>
			</button>
		{/if}
	</div>
{/if}

<style>
	@keyframes chatFloat {
		0%, 100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-4px);
		}
	}

	.chat-float-btn {
		animation: chatFloat 3s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.chat-float-btn {
			animation: none;
		}
	}

	/* Auto-hide floating chat/WhatsApp launcher while customer is inside a landing page order form */
	:global(body[data-in-order-form='true']) .floating-chat-launcher {
		opacity: 0;
		pointer-events: none;
		transform: translateY(16px);
	}
</style>
