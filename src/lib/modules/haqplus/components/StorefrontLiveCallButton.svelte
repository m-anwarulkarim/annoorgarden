<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import { Button, Input, Badge } from '#lib/components/ui';
	import {
		PhoneCall,
		PhoneIncoming,
		PhoneOff,
		Mic,
		MicOff,
		X,
		Loader2,
		Volume2,
		AlertCircle,
		BellRing
	} from 'lucide-svelte';
	import { isWebPushSupported, subscribeBrowserPush } from '#lib/utils/web-push-client';

	interface Props {
		config: { apiUrl: string; publicKey: string };
		user?: { name?: string | null; phone?: string | null; email?: string | null } | null;
	}

	let { config, user = null }: Props = $props();

	const VISITOR_ID_KEY = 'hp_livecall_vid';
	const WATCH_UNTIL_KEY = 'hp_livecall_watch_until';
	const WATCH_DURATION_MS = 30 * 60 * 1000; // 30 minutes after call interaction

	let isDrawerOpen = $state(false);
	let callerName = $state(user?.name || '');
	let callerPhone = $state(user?.phone || '');
	let visitorId = $state('');
	let liveCallAllowed = $state(true);
	let webPushAllowed = $state(false);
	let vapidPublicKey = $state<string | null>(null);
	let isPushReady = $state(false);
	let isSubscribingPush = $state(false);
	let notifPerm = $state<NotificationPermission | 'unsupported'>('default');
	let pushSyncedOnce = false;

	type CallState = 'idle' | 'connecting' | 'calling' | 'ringing' | 'incoming_callback' | 'active' | 'ended';
	let callState = $state<CallState>('idle');
	let callId = $state<string | null>(null);
	let incomingSupportName = $state('কাস্টমার সাপোর্ট');
	let isAcceptingCallback = $state(false);
	let queuePosition = $state(1);
	let isMuted = $state(false);
	let durationSec = $state(0);
	let statusNote = $state('');
	let isErrorNote = $state(false);

	let room: any = null;
	let audioContainer = $state<HTMLDivElement | null>(null);
	let statusPollTimer: ReturnType<typeof setInterval> | null = null;
	let visitorPollTimer: ReturnType<typeof setInterval> | null = null;
	let durationTimer: ReturnType<typeof setInterval> | null = null;
	let ringbackTimer: ReturnType<typeof setInterval> | null = null;
	let incomingRingTimer: ReturnType<typeof setInterval> | null = null;
	let titleFlashTimer: ReturnType<typeof setInterval> | null = null;
	let savedTitle: string | null = null;
	let dismissedCallbackIds = new Set<string>();
	let audioCtx: AudioContext | null = null;

	$effect(() => {
		if (user?.name && !callerName) callerName = user.name;
		if (user?.phone && !callerPhone) callerPhone = user.phone;
	});

	const formattedDuration = $derived.by(() => {
		const m = Math.floor(durationSec / 60);
		const s = durationSec % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	});

	function getOrCreateVisitorId(): string {
		if (typeof window === 'undefined') return '';
		try {
			let existing = localStorage.getItem(VISITOR_ID_KEY);
			if (!existing || existing.length < 8) {
				const rand =
					typeof crypto !== 'undefined' && crypto.randomUUID
						? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
						: Math.random().toString(36).slice(2) + Date.now().toString(36);
				existing = `v_${rand}`;
				localStorage.setItem(VISITOR_ID_KEY, existing);
			}
			return existing;
		} catch {
			return `v_${Math.random().toString(36).slice(2, 16)}`;
		}
	}

	function activateCallbackWatch() {
		if (typeof window === 'undefined') return;
		if (!visitorId) visitorId = getOrCreateVisitorId();
		try {
			localStorage.setItem(WATCH_UNTIL_KEY, String(Date.now() + WATCH_DURATION_MS));
		} catch {}
		startVisitorPolling();
	}

	function isWatchActive(): boolean {
		if (typeof window === 'undefined') return false;
		try {
			const until = Number(localStorage.getItem(WATCH_UNTIL_KEY) || '0');
			return until > Date.now();
		} catch {
			return false;
		}
	}

	function ensureAudioContext(): AudioContext | null {
		if (typeof window === 'undefined') return null;
		try {
			const Ctx = window.AudioContext || (window as any).webkitAudioContext;
			if (!Ctx) return null;
			if (!audioCtx || audioCtx.state === 'closed') audioCtx = new Ctx();
			if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
			return audioCtx;
		} catch {
			return null;
		}
	}

	/** Authentic telecom dual-tone ringback ("toot... toot..." 440Hz + 480Hz) */
	function playSingleRingback() {
		const ctx = ensureAudioContext();
		if (!ctx) return;
		try {
			const now = ctx.currentTime;
			const osc1 = ctx.createOscillator();
			const osc2 = ctx.createOscillator();
			const gain = ctx.createGain();
			osc1.type = 'sine';
			osc2.type = 'sine';
			osc1.frequency.setValueAtTime(440, now);
			osc2.frequency.setValueAtTime(480, now);
			gain.gain.setValueAtTime(0.001, now);
			gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
			gain.gain.setValueAtTime(0.055, now + 1.25);
			gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
			osc1.connect(gain);
			osc2.connect(gain);
			gain.connect(ctx.destination);
			osc1.start(now);
			osc2.start(now);
			osc1.stop(now + 1.38);
			osc2.stop(now + 1.38);
		} catch {}
	}

	/** Crisp double-chirp ringtone when store support calls the customer back */
	function playIncomingChirp() {
		const ctx = ensureAudioContext();
		if (!ctx) return;
		try {
			const now = ctx.currentTime;
			for (let i = 0; i < 2; i++) {
				const t = now + i * 0.24;
				const osc = ctx.createOscillator();
				const gain = ctx.createGain();
				osc.type = 'triangle';
				osc.frequency.setValueAtTime(760, t);
				osc.frequency.setValueAtTime(960, t + 0.09);
				gain.gain.setValueAtTime(0.1, t);
				gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
				osc.connect(gain);
				gain.connect(ctx.destination);
				osc.start(t);
				osc.stop(t + 0.21);
			}
		} catch {}
	}

	/** Short busy / disconnect beep when call cannot connect or ends */
	function playDisconnectTone() {
		const ctx = ensureAudioContext();
		if (!ctx) return;
		try {
			const now = ctx.currentTime;
			for (let i = 0; i < 2; i++) {
				const start = now + i * 0.28;
				const osc = ctx.createOscillator();
				const gain = ctx.createGain();
				osc.type = 'sine';
				osc.frequency.setValueAtTime(480, start);
				gain.gain.setValueAtTime(0.05, start);
				gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
				osc.connect(gain);
				gain.connect(ctx.destination);
				osc.start(start);
				osc.stop(start + 0.2);
			}
		} catch {}
	}

	function startRingbackTone() {
		if (ringbackTimer) return;
		playSingleRingback();
		ringbackTimer = setInterval(playSingleRingback, 3600);
	}

	function stopRingbackTone() {
		if (ringbackTimer) {
			clearInterval(ringbackTimer);
			ringbackTimer = null;
		}
	}

	function startIncomingRingtone() {
		if (incomingRingTimer) return;
		playIncomingChirp();
		incomingRingTimer = setInterval(playIncomingChirp, 2000);
	}

	function stopIncomingRingtone() {
		if (incomingRingTimer) {
			clearInterval(incomingRingTimer);
			incomingRingTimer = null;
		}
	}

	function startTitleFlash() {
		if (typeof document === 'undefined' || titleFlashTimer) return;
		if (savedTitle === null) {
			savedTitle = document.title.startsWith('📞') ? 'অনলাইন শপ' : document.title;
		}
		let toggle = false;
		const alertTitle = '📞 সাপোর্ট থেকে কল আসছে...';
		document.title = alertTitle;
		titleFlashTimer = setInterval(() => {
			toggle = !toggle;
			document.title = toggle ? savedTitle || 'অনলাইন শপ' : alertTitle;
		}, 1200);
	}

	function stopTitleFlash() {
		if (titleFlashTimer) {
			clearInterval(titleFlashTimer);
			titleFlashTimer = null;
		}
		if (typeof document !== 'undefined' && savedTitle !== null) {
			document.title = savedTitle;
			savedTitle = null;
		}
	}

	function clearTimers() {
		stopRingbackTone();
		stopIncomingRingtone();
		stopTitleFlash();
		if (statusPollTimer) {
			clearInterval(statusPollTimer);
			statusPollTimer = null;
		}
		if (durationTimer) {
			clearInterval(durationTimer);
			durationTimer = null;
		}
	}

	async function cleanupRoom() {
		clearTimers();
		if (room) {
			try {
				await room.disconnect();
			} catch {}
			room = null;
		}
		if (audioContainer) {
			audioContainer.innerHTML = '';
		}
		isMuted = false;
	}

	function startDurationClock() {
		stopRingbackTone();
		stopIncomingRingtone();
		stopTitleFlash();
		if (durationTimer) return;
		durationSec = 0;
		durationTimer = setInterval(() => {
			durationSec += 1;
		}, 1000);
	}

	function startStatusPolling(targetCallId: string) {
		if (statusPollTimer) clearInterval(statusPollTimer);
		statusPollTimer = setInterval(async () => {
			if (!callId || callId !== targetCallId) return;
			try {
				const sRes = await fetch(`${config.apiUrl}/calls/${targetCallId}/status`, {
					headers: { 'X-Public-Key': config.publicKey }
				});
				if (!sRes.ok) return;
				const sData = (await sRes.json()) as any;

				if (sData.status === 'ringing' && callState === 'calling') {
					callState = 'ringing';
					statusNote =
						queuePosition > 1
							? `রিং হচ্ছে (সিরিয়াল #${queuePosition})...`
							: 'অ্যাডমিনের কাছে রিং হচ্ছে...';
					startRingbackTone();
				} else if (sData.status === 'active' && callState !== 'active') {
					callState = 'active';
					isErrorNote = false;
					statusNote = 'প্রতিনিধি কল রিসিভ করেছেন';
					startDurationClock();
				} else if (sData.status === 'rejected') {
					playDisconnectTone();
					isErrorNote = true;
					statusNote = 'আমাদের প্রতিনিধি এই মুহূর্তে ব্যস্ত আছেন। একটু পর আবার চেষ্টা করুন।';
					callState = 'ended';
					callId = null;
					await cleanupRoom();
				} else if (sData.status === 'missed') {
					playDisconnectTone();
					isErrorNote = true;
					statusNote = 'প্রতিনিধি এখন কল রিসিভ করতে পারেননি। অনুগ্রহ করে কিছুক্ষণ পর চেষ্টা করুন।';
					callState = 'ended';
					callId = null;
					await cleanupRoom();
				} else if (sData.status === 'ended') {
					playDisconnectTone();
					isErrorNote = false;
					statusNote = 'কলটি শেষ হয়েছে। ধন্যবাদ!';
					callState = 'ended';
					callId = null;
					await cleanupRoom();
				}
			} catch {}
		}, 1800);
	}

	async function syncVisitorPush(vKey?: string | null): Promise<boolean> {
		const keyToUse = vKey || vapidPublicKey;
		if (!keyToUse || !isWebPushSupported()) return false;
		if (Notification.permission !== 'granted') return false;
		try {
			const vid = visitorId || getOrCreateVisitorId();
			const sub = await subscribeBrowserPush(keyToUse);
			if (!sub) return false;
			const res = await fetch(`${config.apiUrl}/push/subscribe`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Public-Key': config.publicKey
				},
				body: JSON.stringify({
					endpoint: sub.endpoint,
					keys: sub.keys,
					visitor_id: vid
				})
			});
			if (res.ok) {
				isPushReady = true;
				return true;
			}
		} catch {}
		return false;
	}

	async function enableVisitorPushAlert() {
		if (!isWebPushSupported()) return;
		isSubscribingPush = true;
		try {
			const perm = await Notification.requestPermission();
			notifPerm = perm;
			if (perm === 'granted') {
				if (!vapidPublicKey) {
					const cfgRes = await fetch(`${config.apiUrl}/push/config`, {
						headers: { 'X-Public-Key': config.publicKey }
					});
					const cfgData = (await cfgRes.json().catch(() => ({}))) as any;
					if (cfgData?.vapid_public_key) {
						vapidPublicKey = cfgData.vapid_public_key;
						webPushAllowed = Boolean(cfgData.enabled);
					}
				}
				const ok = await syncVisitorPush(vapidPublicKey);
				if (ok) {
					toast.success('কলব্যাক নোটিফিকেশন চালু হয়েছে! ব্রাউজার বন্ধ থাকলেও কল আসবে।');
				}
			}
		} catch {}
		isSubscribingPush = false;
	}

	async function pollVisitorPresence() {
		if (!isWatchActive()) {
			if (visitorPollTimer) {
				clearInterval(visitorPollTimer);
				visitorPollTimer = null;
			}
			return;
		}
		if (!visitorId) visitorId = getOrCreateVisitorId();
		if (callState === 'connecting' || callState === 'calling' || callState === 'ringing' || callState === 'active') {
			return;
		}

		try {
			const u = `${config.apiUrl}/calls/visitor/poll?visitor_id=${encodeURIComponent(visitorId)}&page_url=${encodeURIComponent(page.url.href)}`;
			const res = await fetch(u, {
				headers: { 'X-Public-Key': config.publicKey }
			});
			if (!res.ok) return;
			const data = (await res.json()) as any;
			if (data?.live_call_enabled === false) {
				liveCallAllowed = false;
				return;
			}
			liveCallAllowed = true;
			webPushAllowed = Boolean(data?.web_push_enabled);
			if (typeof data?.vapid_public_key === 'string' && data.vapid_public_key) {
				vapidPublicKey = data.vapid_public_key;
			}
			if (!pushSyncedOnce && webPushAllowed && vapidPublicKey && notifPerm === 'granted') {
				pushSyncedOnce = true;
				syncVisitorPush(vapidPublicKey);
			}

			const inc = data?.incoming_call;
			if (inc && inc.call_id && !dismissedCallbackIds.has(inc.call_id)) {
				callId = inc.call_id;
				incomingSupportName = inc.answered_by || 'কাস্টমার সাপোর্ট';
				if (callState !== 'incoming_callback') {
					callState = 'incoming_callback';
					isDrawerOpen = true;
					startIncomingRingtone();
					startTitleFlash();
				}
			} else if (callState === 'incoming_callback') {
				callId = null;
				callState = 'ended';
				isErrorNote = true;
				statusNote = 'কাস্টমার সাপোর্ট থেকে একটি মিসড কল এসেছে।';
				stopIncomingRingtone();
				stopTitleFlash();
			}
		} catch {}
	}

	function startVisitorPolling() {
		if (visitorPollTimer || !isWatchActive()) return;
		pollVisitorPresence();
		visitorPollTimer = setInterval(pollVisitorPresence, 3200);
	}

	async function acceptIncomingCallback() {
		if (!callId || isAcceptingCallback) return;
		isAcceptingCallback = true;
		ensureAudioContext();
		stopIncomingRingtone();
		stopTitleFlash();
		const targetId = callId;

		try {
			const res = await fetch(`${config.apiUrl}/calls/visitor/${encodeURIComponent(targetId)}/accept`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Public-Key': config.publicKey
				},
				body: JSON.stringify({ visitor_id: visitorId || getOrCreateVisitorId() })
			});
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data?.token || !data?.livekit_url) {
				throw new Error(data?.detail || 'কলটি রিসিভ করা যায়নি।');
			}

			const { Room, RoomEvent, Track } = await import('livekit-client');
			const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
			room = lkRoom;

			lkRoom.on(RoomEvent.TrackSubscribed, (track: any) => {
				if (track.kind === Track.Kind.Audio && audioContainer) {
					const el = track.attach();
					el.autoplay = true;
					audioContainer.appendChild(el);
				}
			});

			lkRoom.on(RoomEvent.TrackUnsubscribed, (track: any) => {
				try {
					track.detach().forEach((el: HTMLElement) => el.remove());
				} catch {}
			});

			lkRoom.on(RoomEvent.ParticipantDisconnected, async () => {
				if (callState === 'active') {
					playDisconnectTone();
					isErrorNote = false;
					statusNote = 'কলটি সম্পন্ন হয়েছে। আমাদের সাথে যোগাযোগের জন্য ধন্যবাদ!';
					callState = 'ended';
					callId = null;
					await cleanupRoom();
				}
			});

			await lkRoom.connect(data.livekit_url, data.token);
			await lkRoom.startAudio().catch(() => {});
			await lkRoom.localParticipant.setMicrophoneEnabled(true);

			callState = 'active';
			isErrorNote = false;
			statusNote = 'কথা চলছে...';
			startDurationClock();
			startStatusPolling(targetId);
		} catch (err: any) {
			console.error('Visitor accept callback error:', err);
			toast.error('মাইক্রোফোন অনুমতি দিন অথবা আবার চেষ্টা করুন।');
			callState = 'ended';
			callId = null;
			await cleanupRoom();
		} finally {
			isAcceptingCallback = false;
		}
	}

	async function rejectIncomingCallback() {
		if (!callId) return;
		const targetId = callId;
		dismissedCallbackIds.add(targetId);
		callId = null;
		callState = 'idle';
		stopIncomingRingtone();
		stopTitleFlash();
		fetch(`${config.apiUrl}/calls/visitor/${encodeURIComponent(targetId)}/reject`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'X-Public-Key': config.publicKey
			},
			body: JSON.stringify({ visitor_id: visitorId || getOrCreateVisitorId() })
		}).catch(() => {});
	}

	async function startLiveCall() {
		if (callState !== 'idle' && callState !== 'ended') return;
		ensureAudioContext();
		activateCallbackWatch();
		callState = 'connecting';
		isErrorNote = false;
		statusNote = 'প্রতিনিধির সাথে সংযোগ স্থাপন হচ্ছে...';

		try {
			const res = await fetch(`${config.apiUrl}/calls/start`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Public-Key': config.publicKey
				},
				body: JSON.stringify({
					caller_name: callerName.trim() || user?.name || 'ওয়েবসাইট ভিজিটর',
					caller_phone: callerPhone.trim() || user?.phone || null,
					caller_page_url: page.url.href,
					caller_orders_count: 0,
					visitor_id: visitorId || getOrCreateVisitorId()
				})
			});

			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data?.token || !data?.livekit_url) {
				if (data?.detail === 'LIVE_CALL_DISABLED' || res.status === 403) {
					liveCallAllowed = false;
					isDrawerOpen = false;
					callState = 'idle';
					return;
				}
				if (data?.detail === 'ADMIN_OFFLINE') {
					playDisconnectTone();
					isErrorNote = true;
					statusNote =
						'দুঃখিত! আমাদের কোনো প্রতিনিধি এখন অনলাইনে নেই। অনুগ্রহ করে হোয়াটসঅ্যাপে মেসেজ দিন অথবা কিছুক্ষণ পর চেষ্টা করুন।';
					callState = 'ended';
					return;
				}
				if (data?.detail === 'ADMIN_BUSY' || res.status === 409) {
					playDisconnectTone();
					isErrorNote = true;
					statusNote =
						'আমাদের প্রতিনিধি এই মুহূর্তে অন্য একটি কলে কথা বলছেন। অনুগ্রহ করে ১–২ মিনিট পর আবার কল করুন।';
					callState = 'ended';
					return;
				}
				throw new Error(data?.detail || 'এই মুহূর্তে লাইভ কল চালু করা যায়নি।');
			}

			callId = data.call_id;
			queuePosition = Number(data.queue_position) || 1;

			const { Room, RoomEvent, Track } = await import('livekit-client');
			const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
			room = lkRoom;

			lkRoom.on(RoomEvent.TrackSubscribed, (track: any) => {
				if (track.kind === Track.Kind.Audio && audioContainer) {
					const el = track.attach();
					el.autoplay = true;
					audioContainer.appendChild(el);
				}
			});

			lkRoom.on(RoomEvent.TrackUnsubscribed, (track: any) => {
				try {
					track.detach().forEach((el: HTMLElement) => el.remove());
				} catch {}
			});

			lkRoom.on(RoomEvent.ParticipantConnected, () => {
				if (callState === 'calling' || callState === 'ringing' || callState === 'connecting') {
					callState = 'active';
					isErrorNote = false;
					statusNote = 'কথা চলছে...';
					startDurationClock();
				}
			});

			lkRoom.on(RoomEvent.ParticipantDisconnected, async () => {
				if (callState === 'active') {
					playDisconnectTone();
					isErrorNote = false;
					statusNote = 'কলটি সম্পন্ন হয়েছে। আমাদের সাথে যোগাযোগের জন্য ধন্যবাদ!';
					callState = 'ended';
					callId = null;
					await cleanupRoom();
				}
			});

			await lkRoom.connect(data.livekit_url, data.token);
			await lkRoom.startAudio().catch(() => {});
			await lkRoom.localParticipant.setMicrophoneEnabled(true);

			callState = data.status === 'ringing' ? 'ringing' : 'calling';
			statusNote =
				callState === 'ringing'
					? queuePosition > 1
						? `রিং হচ্ছে (সিরিয়াল #${queuePosition})...`
						: 'অ্যাডমিনের কাছে রিং হচ্ছে...'
					: 'অ্যাডমিনের কাছে কল পাঠানো হচ্ছে...';

			if (callState === 'ringing') {
				startRingbackTone();
			}

			startStatusPolling(data.call_id);
		} catch (err: any) {
			console.error('Storefront live call failed:', err);
			playDisconnectTone();
			toast.error(err?.message || 'মাইক্রোফোন অনুমতি দিন অথবা একটু পর আবার চেষ্টা করুন।');
			isErrorNote = true;
			statusNote = 'কল কানেক্ট করা যায়নি। ব্রাউজারে মাইক্রোফোন অনুমতি দিয়ে আবার চেষ্টা করুন।';
			callState = 'ended';
			callId = null;
			await cleanupRoom();
		}
	}

	async function toggleMute() {
		if (!room) return;
		const nextMuted = !isMuted;
		await room.localParticipant.setMicrophoneEnabled(!nextMuted);
		isMuted = nextMuted;
	}

	async function hangUp() {
		const idToCancel = callId;
		callId = null;
		callState = 'idle';
		statusNote = '';
		isErrorNote = false;
		await cleanupRoom();
		if (idToCancel) {
			fetch(`${config.apiUrl}/calls/${idToCancel}/cancel`, {
				method: 'POST',
				headers: { 'X-Public-Key': config.publicKey }
			}).catch(() => {});
		}
	}

	function handlePageUnload() {
		if (!callId) return;
		try {
			fetch(`${config.apiUrl}/calls/${callId}/cancel`, {
				method: 'POST',
				headers: { 'X-Public-Key': config.publicKey },
				keepalive: true
			}).catch(() => {});
		} catch {}
	}

	function toggleDrawer() {
		ensureAudioContext();
		const next = !isDrawerOpen;
		isDrawerOpen = next;
		if (next) {
			activateCallbackWatch();
		}
	}

	onMount(() => {
		visitorId = getOrCreateVisitorId();
		notifPerm = isWebPushSupported() ? Notification.permission : 'unsupported';

		// Check if customer tapped a Web Push notification (?accept_call=<uuid>) on their phone
		try {
			const currentUrl = new URL(window.location.href);
			const wakeCallId = currentUrl.searchParams.get('accept_call');
			if (wakeCallId) {
				currentUrl.searchParams.delete('accept_call');
				window.history.replaceState({}, '', currentUrl.pathname + currentUrl.search + currentUrl.hash);
				activateCallbackWatch();
				callId = wakeCallId;
				callState = 'incoming_callback';
				isDrawerOpen = true;
				startTitleFlash();
			}
		} catch {}

		// Lightweight feature & VAPID config check once on load
		fetch(`${config.apiUrl}/push/config`, {
			headers: { 'X-Public-Key': config.publicKey }
		})
			.then((r) => (r.ok ? r.json() : null))
			.then((cfg: any) => {
				if (!cfg) return;
				if (cfg.live_call_enabled === false) {
					liveCallAllowed = false;
					return;
				}
				webPushAllowed = Boolean(cfg.enabled);
				if (typeof cfg.vapid_public_key === 'string' && cfg.vapid_public_key) {
					vapidPublicKey = cfg.vapid_public_key;
					if (notifPerm === 'granted') {
						pushSyncedOnce = true;
						syncVisitorPush(cfg.vapid_public_key);
					}
				}
			})
			.catch(() => {});

		if (isWatchActive()) {
			startVisitorPolling();
		}
	});

	onDestroy(() => {
		if (callId) {
			handlePageUnload();
		}
		if (visitorPollTimer) {
			clearInterval(visitorPollTimer);
			visitorPollTimer = null;
		}
		cleanupRoom();
		if (audioCtx) {
			audioCtx.close().catch(() => {});
			audioCtx = null;
		}
	});
</script>

<svelte:window onpagehide={handlePageUnload} onbeforeunload={handlePageUnload} />

<!-- Hidden container for remote LiveKit audio playback -->
<div bind:this={audioContainer} class="hidden" aria-hidden="true"></div>

<!-- Floating Live Call Launcher (Bottom-Left so it never clashes with bottom-right chat/AI) -->
{#if liveCallAllowed}
<div class="fixed z-50 bottom-[84px] md:bottom-6 left-4 sm:left-6 flex flex-col items-start font-['Anek_Bangla',sans-serif]">
	{#if isDrawerOpen}
		<div class="mb-3 w-72 sm:w-80 rounded-3xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-200">
			<!-- Header -->
			<div class="bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-white flex items-center justify-between gap-2">
				<div class="flex items-center gap-2.5 min-w-0">
					<div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
						<PhoneCall class="w-4 h-4" />
					</div>
					<div class="min-w-0">
						<div class="text-xs font-bold truncate">সরাসরি ফ্রি ভয়েস কল</div>
						<div class="text-[10px] text-emerald-100 truncate">কোনো মোবাইল ব্যালেন্স লাগবে না</div>
					</div>
				</div>
				{#if callState === 'idle' || callState === 'ended'}
					<button
						type="button"
						onclick={() => (isDrawerOpen = false)}
						aria-label="বন্ধ করুন"
						class="p-1 rounded-full hover:bg-white/15 transition cursor-pointer"
					>
						<X class="w-4 h-4" />
					</button>
				{/if}
			</div>

			<!-- Body -->
			<div class="p-4 space-y-3">
				{#if callState === 'incoming_callback'}
					<div class="py-3 text-center space-y-3">
						<div class="mx-auto w-14 h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center relative shadow-lg shadow-emerald-500/30">
							<span class="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60"></span>
							<PhoneIncoming class="w-6 h-6 relative z-10" />
						</div>
						<div class="space-y-1">
							<Badge variant="outline" class="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
								ইনকামিং কলব্যাক
							</Badge>
							<div class="text-sm font-black text-slate-900">
								{incomingSupportName} থেকে কল আসছে
							</div>
							<p class="text-[11px] text-slate-500">
								কথা বলতে নিচের সবুজ বাটনে ক্লিক করুন
							</p>
						</div>
						<div class="flex items-center justify-center gap-2.5 pt-1">
							<Button
								type="button"
								disabled={isAcceptingCallback}
								onclick={acceptIncomingCallback}
								class="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 cursor-pointer shadow-sm"
							>
								{#if isAcceptingCallback}
									<Loader2 class="w-4 h-4 animate-spin" />
								{:else}
									<PhoneIncoming class="w-4 h-4" />
								{/if}
								<span>রিসিভ করুন</span>
							</Button>
							<Button
								type="button"
								onclick={rejectIncomingCallback}
								class="h-10 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1 cursor-pointer"
							>
								<PhoneOff class="w-4 h-4" />
								<span>কেটে দিন</span>
							</Button>
						</div>
					</div>
				{:else if callState === 'idle' || callState === 'ended'}
					{#if statusNote}
						<div
							class="rounded-xl px-3 py-2.5 text-[11px] font-medium flex items-start gap-2 leading-relaxed {isErrorNote
								? 'bg-amber-50 border border-amber-200 text-amber-900'
								: 'bg-emerald-50 border border-emerald-200 text-emerald-900'}"
						>
							<AlertCircle class="w-4 h-4 shrink-0 mt-0.5 {isErrorNote ? 'text-amber-600' : 'text-emerald-600'}" />
							<span>{statusNote}</span>
						</div>
					{/if}
					<div class="space-y-2.5">
						<div>
							<label for="live-call-name" class="text-[11px] font-bold text-slate-600 block mb-1">
								আপনার নাম (ঐচ্ছিক)
							</label>
							<Input
								id="live-call-name"
								type="text"
								bind:value={callerName}
								placeholder="আপনার নাম লিখুন"
								class="h-9 text-xs"
							/>
						</div>
						<div>
							<label for="live-call-phone" class="text-[11px] font-bold text-slate-600 block mb-1">
								মোবাইল নম্বর (ঐচ্ছিক)
							</label>
							<Input
								id="live-call-phone"
								type="tel"
								bind:value={callerPhone}
								placeholder="017xxxxxxxx"
								class="h-9 font-mono text-xs"
							/>
						</div>
					</div>

					<Button
						type="button"
						onclick={startLiveCall}
						class="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 cursor-pointer shadow-sm"
					>
						<PhoneCall class="w-4 h-4" />
						<span>{callState === 'ended' ? 'আবার কল করুন' : 'এখনই ফ্রি কল করুন'}</span>
					</Button>

					{#if webPushAllowed && notifPerm === 'default' && !isPushReady}
						<button
							type="button"
							disabled={isSubscribingPush}
							onclick={enableVisitorPushAlert}
							class="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 px-3 py-2 text-[11px] font-bold text-indigo-800 flex items-center justify-center gap-1.5 cursor-pointer transition"
						>
							<BellRing class="w-3.5 h-3.5 text-indigo-600 shrink-0" />
							<span>{isSubscribingPush ? 'চালু হচ্ছে...' : 'কলব্যাক রিং পেতে নোটিফিকেশন চালু রাখুন'}</span>
						</button>
					{/if}
				{:else}
					<div class="py-3 text-center space-y-2.5">
						<div class="mx-auto w-14 h-14 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-600 flex items-center justify-center relative">
							{#if callState === 'connecting' || callState === 'calling'}
								<Loader2 class="w-6 h-6 animate-spin" />
							{:else if callState === 'ringing'}
								<span class="absolute inset-0 rounded-full bg-emerald-400/35 animate-ping"></span>
								<PhoneCall class="w-6 h-6 relative z-10" />
							{:else}
								<Volume2 class="w-6 h-6 animate-pulse" />
							{/if}
						</div>

						<div class="space-y-0.5">
							<div class="text-xs font-bold text-slate-900">
								{callState === 'active'
									? 'কথা চলছে'
									: callState === 'ringing'
									? 'রিং হচ্ছে...'
									: callState === 'calling'
									? 'কল যাচ্ছে...'
									: 'সংযোগ হচ্ছে...'}
							</div>
							{#if callState === 'active'}
								<Badge variant="outline" class="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border-emerald-200">
									{formattedDuration}
								</Badge>
							{:else}
								<p class="text-[11px] text-slate-500">{statusNote}</p>
							{/if}
						</div>

						<div class="flex items-center justify-center gap-3 pt-2">
							{#if callState === 'active' || callState === 'ringing' || callState === 'calling'}
								<Button
									type="button"
									variant="outline"
									onclick={toggleMute}
									class="h-10 px-3.5 rounded-xl text-xs font-bold gap-1.5 cursor-pointer {isMuted
										? 'border-amber-300 bg-amber-50 text-amber-800'
										: ''}"
								>
									{#if isMuted}
										<MicOff class="w-4 h-4" />
										<span>আনমিউট</span>
									{:else}
										<Mic class="w-4 h-4" />
										<span>মিউট</span>
									{/if}
								</Button>
							{/if}

							<Button
								type="button"
								onclick={hangUp}
								class="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
							>
								<PhoneOff class="w-4 h-4" />
								<span>কল কাটুন</span>
							</Button>
						</div>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	<!-- Main Floating Call Button -->
	<button
		type="button"
		onclick={toggleDrawer}
		aria-label="সরাসরি ফ্রি ভয়েস কল করুন"
		class="group relative inline-flex items-center gap-2 h-12 px-4 rounded-full shadow-xl transition-all duration-300 cursor-pointer active:scale-95 {callState === 'active' || callState === 'incoming_callback'
			? 'bg-emerald-600 text-white shadow-emerald-600/40'
			: 'bg-slate-900 hover:bg-emerald-700 text-white shadow-slate-900/30'}"
	>
		{#if callState === 'ringing' || callState === 'active' || callState === 'calling' || callState === 'incoming_callback'}
			<span class="absolute inset-0 rounded-full bg-emerald-500 opacity-30 animate-ping pointer-events-none"></span>
		{/if}
		{#if callState === 'incoming_callback'}
			<PhoneIncoming class="w-4 h-4 relative z-10 animate-bounce" />
		{:else}
			<PhoneCall class="w-4 h-4 relative z-10" />
		{/if}
		<span class="text-xs font-bold relative z-10">
			{callState === 'incoming_callback'
				? 'কল আসছে!'
				: callState === 'active'
				? formattedDuration
				: callState === 'ringing'
				? 'রিং হচ্ছে...'
				: callState === 'calling'
				? 'কল যাচ্ছে...'
				: 'ফ্রি কল'}
		</span>
	</button>
</div>
{/if}
