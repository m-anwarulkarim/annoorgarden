import { toast } from 'svelte-sonner';
import {
	isWebPushSupported,
	subscribeBrowserPush,
	getExistingPushEndpoint
} from '#lib/utils/web-push-client';

export interface AdminCallRecord {
	call_id: string;
	room_name: string;
	caller_name: string | null;
	caller_phone: string | null;
	caller_page_url: string | null;
	caller_orders_count: number;
	visitor_id?: string | null;
	visitor_online?: boolean;
	visitor_has_push?: boolean;
	direction?: 'inbound' | 'outbound' | string;
	status: string;
	answered_by: string | null;
	created_at: string;
	duration_sec: number;
}

export interface ActiveAdminCall {
	call_id: string;
	caller_name: string;
	caller_phone: string | null;
	caller_page_url: string | null;
	caller_orders_count: number;
}

export interface OutboundAdminCall {
	call_id: string;
	caller_name: string;
	caller_phone: string | null;
	caller_page_url: string | null;
	status: 'calling' | 'ringing';
}

export function safeHttpUrl(raw: string | null | undefined): string | null {
	if (!raw) return null;
	try {
		const u = new URL(raw);
		if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
		return null;
	} catch {
		return null;
	}
}

export function formatCallerPage(raw: string | null | undefined): string | null {
	const safe = safeHttpUrl(raw);
	if (!safe) return null;
	try {
		const u = new URL(safe);
		const path = decodeURIComponent(u.pathname || '/');
		if (path === '/' || path === '') return 'হোমপেজ';
		return path.length > 36 ? path.slice(0, 35) + '…' : path;
	} catch {
		return null;
	}
}

export function formatCallDurationShort(sec: number): string {
	if (!sec || sec <= 0) return '0সে';
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return m > 0 ? `${m}মি ${s}সে` : `${s}সে`;
}

export function formatCallTime(iso: string): string {
	try {
		const dt = new Date(iso);
		return dt.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
	} catch {
		return '';
	}
}

class AdminCallStore {
	ringingCall = $state<AdminCallRecord | null>(null);
	outboundCall = $state<OutboundAdminCall | null>(null);
	callingVisitorId = $state<string | null>(null);
	recentCalls = $state<AdminCallRecord[]>([]);
	activeCall = $state<ActiveAdminCall | null>(null);
	isAccepting = $state(false);
	isMuted = $state(false);
	durationSec = $state(0);
	isOnline = $state(false);
	liveCallAllowed = $state(true);
	webPushEnabled = $state(false);
	isPushSubscribed = $state(false);
	isSubscribingPush = $state(false);
	isAudioUnlocked = $state(false);
	notificationPermission = $state<NotificationPermission | 'unsupported'>('default');

	private vapidPublicKey: string | null = null;
	private pushSyncedOnce = false;

	private room: any = null;
	private audioContainer: HTMLDivElement | null = null;
	private audioCtx: AudioContext | null = null;
	private pollTimer: ReturnType<typeof setInterval> | null = null;
	private ringtoneTimer: ReturnType<typeof setInterval> | null = null;
	private ringbackTimer: ReturnType<typeof setInterval> | null = null;
	private durationTimer: ReturnType<typeof setInterval> | null = null;
	private titleFlashTimer: ReturnType<typeof setInterval> | null = null;
	private emptyRoomTimer: ReturnType<typeof setTimeout> | null = null;
	private savedTitle: string | null = null;
	private dismissedIds = new Set<string>();
	private notifiedIds = new Set<string>();
	private enabled = false;
	private unlockListenersAttached = false;

	formattedDuration = $derived.by(() => {
		const m = Math.floor(this.durationSec / 60);
		const s = this.durationSec % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	});

	missedCount = $derived(
		this.recentCalls.filter((c) => c.status === 'missed' && c.direction !== 'outbound').length
	);

	setAudioContainer(el: HTMLDivElement | null) {
		this.audioContainer = el;
	}

	private ensureAudioContext(): AudioContext | null {
		if (typeof window === 'undefined') return null;
		const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
		if (!AudioCtx) return null;
		if (!this.audioCtx || this.audioCtx.state === 'closed') {
			this.audioCtx = new AudioCtx();
		}
		if (this.audioCtx.state === 'suspended') {
			this.audioCtx.resume().catch(() => {});
		}
		if (this.audioCtx.state === 'running') {
			this.isAudioUnlocked = true;
		}
		return this.audioCtx;
	}

	private handleUserGesture = () => {
		const ctx = this.ensureAudioContext();
		if (ctx && ctx.state === 'running') {
			this.isAudioUnlocked = true;
		}
	};

	private attachUnlockListeners() {
		if (typeof window === 'undefined' || this.unlockListenersAttached) return;
		this.unlockListenersAttached = true;
		window.addEventListener('pointerdown', this.handleUserGesture, { passive: true });
		window.addEventListener('keydown', this.handleUserGesture, { passive: true });
	}

	private detachUnlockListeners() {
		if (typeof window === 'undefined' || !this.unlockListenersAttached) return;
		this.unlockListenersAttached = false;
		window.removeEventListener('pointerdown', this.handleUserGesture);
		window.removeEventListener('keydown', this.handleUserGesture);
	}

	async requestNotificationPermission() {
		if (typeof window === 'undefined' || !('Notification' in window)) {
			this.notificationPermission = 'unsupported';
			return;
		}
		this.isSubscribingPush = true;
		try {
			const perm = await Notification.requestPermission();
			this.notificationPermission = perm;
			if (perm === 'granted') {
				const pushOk = await this.syncAdminPushSubscription();
				toast.success(
					pushOk
						? 'ব্যাকগ্রাউন্ড ওয়েব পুশ ও কল অ্যালার্ট চালু হয়েছে!'
						: 'ব্রাউজার কল নোটিফিকেশন চালু হয়েছে!'
				);
			} else if (perm === 'denied') {
				toast.error('ব্রাউজার সেটিংস থেকে নোটিফিকেশন ব্লক করা আছে।');
			}
		} catch {
			this.notificationPermission = 'denied';
		} finally {
			this.isSubscribingPush = false;
		}
	}

	async syncAdminPushSubscription(): Promise<boolean> {
		if (!this.webPushEnabled || !this.vapidPublicKey || !isWebPushSupported()) return false;
		if (Notification.permission !== 'granted') return false;
		try {
			const sub = await subscribeBrowserPush(this.vapidPublicKey);
			if (!sub) return false;
			const res = await fetch('/api/admin/haqplus/push', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(sub)
			});
			if (res.ok) {
				this.isPushSubscribed = true;
				return true;
			}
		} catch (err) {
			console.warn('Admin Web Push sync failed:', err);
		}
		return false;
	}

	async unsubscribeAdminPush(): Promise<void> {
		try {
			const endpoint = await getExistingPushEndpoint();
			if (!endpoint) return;
			await fetch('/api/admin/haqplus/push', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ endpoint })
			});
			this.isPushSubscribed = false;
		} catch {}
	}

	private showBrowserNotification(call: AdminCallRecord) {
		if (typeof window === 'undefined' || !('Notification' in window)) return;
		if (Notification.permission !== 'granted') return;
		if (this.notifiedIds.has(call.call_id)) return;
		this.notifiedIds.add(call.call_id);

		try {
			const name = call.caller_name || 'ওয়েবসাইট ভিজিটর';
			const phone = call.caller_phone ? ` (${call.caller_phone})` : '';
			const page = formatCallerPage(call.caller_page_url);
			const n = new Notification(`📞 ইনকামিং কল: ${name}${phone}`, {
				body: page ? `পেজ: ${page} — রিসিভ করতে ক্লিক করুন` : 'কল রিসিভ করতে ক্লিক করুন',
				tag: `haqplus-call-${call.call_id}`,
				requireInteraction: true
			});
			n.onclick = () => {
				window.focus();
				n.close();
			};
		} catch {}
	}

	private startTitleFlash(callerName: string) {
		if (typeof document === 'undefined' || this.titleFlashTimer) return;
		if (this.savedTitle === null) {
			this.savedTitle = document.title.startsWith('📞')
				? 'অ্যাডমিন ড্যাশবোর্ড'
				: document.title;
		}
		let toggle = false;
		const alertTitle = `📞 ইনকামিং কল — ${callerName}`;
		document.title = alertTitle;
		this.titleFlashTimer = setInterval(() => {
			toggle = !toggle;
			document.title = toggle ? this.savedTitle || 'অ্যাডমিন ড্যাশবোর্ড' : alertTitle;
		}, 1200);
	}

	private stopTitleFlash() {
		if (this.titleFlashTimer) {
			clearInterval(this.titleFlashTimer);
			this.titleFlashTimer = null;
		}
		if (typeof document !== 'undefined') {
			if (this.savedTitle !== null) {
				document.title = this.savedTitle;
				this.savedTitle = null;
			} else if (document.title.startsWith('📞')) {
				document.title = 'অ্যাডমিন ড্যাশবোর্ড';
			}
		}
	}

	private playIncomingRingtone() {
		try {
			const ctx = this.ensureAudioContext();
			if (!ctx || ctx.state !== 'running') return;
			const now = ctx.currentTime;
			for (let i = 0; i < 2; i++) {
				const t = now + i * 0.24;
				const osc = ctx.createOscillator();
				const gain = ctx.createGain();
				osc.type = 'triangle';
				osc.frequency.setValueAtTime(780, t);
				osc.frequency.setValueAtTime(980, t + 0.09);
				gain.gain.setValueAtTime(0.11, t);
				gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
				osc.connect(gain);
				gain.connect(ctx.destination);
				osc.start(t);
				osc.stop(t + 0.21);
			}
		} catch {}
	}

	/** Telecom 440Hz+480Hz "toot... toot..." ringback when admin's outbound callback rings customer */
	private playOutboundRingback() {
		try {
			const ctx = this.ensureAudioContext();
			if (!ctx || ctx.state !== 'running') return;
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

	private startRingback() {
		if (this.ringbackTimer) return;
		this.playOutboundRingback();
		this.ringbackTimer = setInterval(() => this.playOutboundRingback(), 3600);
	}

	private stopRingback() {
		if (this.ringbackTimer) {
			clearInterval(this.ringbackTimer);
			this.ringbackTimer = null;
		}
	}

	private startRingtone() {
		if (this.ringtoneTimer) return;
		this.playIncomingRingtone();
		this.ringtoneTimer = setInterval(() => this.playIncomingRingtone(), 2000);
	}

	private stopRingtone() {
		if (this.ringtoneTimer) {
			clearInterval(this.ringtoneTimer);
			this.ringtoneTimer = null;
		}
	}

	private promoteOutboundToActive(out: OutboundAdminCall) {
		this.stopRingback();
		this.outboundCall = null;
		if (this.activeCall) return;
		this.activeCall = {
			call_id: out.call_id,
			caller_name: out.caller_name,
			caller_phone: out.caller_phone,
			caller_page_url: out.caller_page_url,
			caller_orders_count: 0
		};
		this.durationSec = 0;
		if (this.durationTimer) clearInterval(this.durationTimer);
		this.durationTimer = setInterval(() => {
			this.durationSec += 1;
		}, 1000);
		toast.success(`${out.caller_name} কলটি রিসিভ করেছেন!`);
	}

	async cleanupActiveCall() {
		this.stopRingback();
		if (this.emptyRoomTimer) {
			clearTimeout(this.emptyRoomTimer);
			this.emptyRoomTimer = null;
		}
		if (this.durationTimer) {
			clearInterval(this.durationTimer);
			this.durationTimer = null;
		}
		if (this.room) {
			try {
				await this.room.disconnect();
			} catch {}
			this.room = null;
		}
		if (this.audioContainer) {
			this.audioContainer.innerHTML = '';
		}
		this.isMuted = false;
		this.durationSec = 0;
		this.activeCall = null;
		this.outboundCall = null;
	}

	async pollCalls() {
		if (!this.enabled) return;
		try {
			const res = await fetch('/api/admin/haqplus/calls');
			if (!res.ok) {
				this.isOnline = false;
				return;
			}
			const data = (await res.json()) as any;
			this.liveCallAllowed = data?.live_call_enabled !== false;
			this.isOnline = Boolean(data?.enabled && !data?.error && this.liveCallAllowed);
			this.webPushEnabled = Boolean(data?.web_push_enabled);
			if (typeof data?.vapid_public_key === 'string' && data.vapid_public_key) {
				this.vapidPublicKey = data.vapid_public_key;
			}
			this.recentCalls = Array.isArray(data?.recent) ? data.recent : [];

			if (
				!this.pushSyncedOnce &&
				this.webPushEnabled &&
				this.vapidPublicKey &&
				this.notificationPermission === 'granted'
			) {
				this.pushSyncedOnce = true;
				this.syncAdminPushSubscription();
			}

			// Sync outbound callback status transitions (calling -> ringing -> active / rejected / missed)
			if (this.outboundCall) {
				const cur = this.outboundCall;
				const match = this.recentCalls.find((r) => r.call_id === cur.call_id);
				if (match) {
					if (match.status === 'ringing' && cur.status === 'calling') {
						this.outboundCall = { ...cur, status: 'ringing' };
						this.startRingback();
					} else if (match.status === 'active') {
						this.promoteOutboundToActive(cur);
					} else if (match.status === 'rejected') {
						toast.info('কাস্টমার এই মুহূর্তে কলটি কেটে দিয়েছেন।');
						await this.cleanupActiveCall();
					} else if (match.status === 'missed' || match.status === 'ended') {
						toast.info('কাস্টমার কলটি রিসিভ করতে পারেননি।');
						await this.cleanupActiveCall();
					}
				}
				return;
			}

			if (this.activeCall || this.isAccepting) {
				this.ringingCall = null;
				this.stopRingtone();
				this.stopTitleFlash();
				return;
			}

			const ringing: AdminCallRecord[] = Array.isArray(data?.ringing) ? data.ringing : [];
			const next = ringing.find((c) => !this.dismissedIds.has(c.call_id)) || null;
			if (next) {
				const isNewCall = this.ringingCall?.call_id !== next.call_id;
				this.ringingCall = next;
				this.startRingtone();
				this.startTitleFlash(next.caller_name || 'ওয়েবসাইট ভিজিটর');
				if (isNewCall) {
					this.showBrowserNotification(next);
				}
			} else {
				this.ringingCall = null;
				this.stopRingtone();
				this.stopTitleFlash();
			}
		} catch {
			this.isOnline = false;
		}
	}

	async startCallback(rec: AdminCallRecord) {
		if (!rec.visitor_id || this.callingVisitorId || this.activeCall || this.outboundCall || this.ringingCall) {
			return;
		}
		this.callingVisitorId = rec.visitor_id;
		this.ensureAudioContext();

		try {
			const res = await fetch('/api/admin/haqplus/calls', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					visitor_id: rec.visitor_id,
					caller_name: rec.caller_name || 'ওয়েবসাইট ভিজিটর',
					caller_phone: rec.caller_phone,
					caller_page_url: rec.caller_page_url
				})
			});
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data?.token || !data?.livekit_url) {
				toast.error(data?.message || 'কাস্টমার এখন ওয়েবসাইটে অনলাইনে নেই।');
				this.pollCalls();
				return;
			}

			const { Room, RoomEvent, Track } = await import('livekit-client');
			const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
			this.room = lkRoom;

			lkRoom.on(RoomEvent.TrackSubscribed, (track: any) => {
				if (track.kind === Track.Kind.Audio && this.audioContainer) {
					const el = track.attach();
					el.autoplay = true;
					this.audioContainer.appendChild(el);
				}
			});

			lkRoom.on(RoomEvent.TrackUnsubscribed, (track: any) => {
				try {
					track.detach().forEach((el: HTMLElement) => el.remove());
				} catch {}
			});

			lkRoom.on(RoomEvent.ParticipantConnected, () => {
				if (this.outboundCall && this.outboundCall.call_id === data.call_id) {
					this.promoteOutboundToActive(this.outboundCall);
				}
			});

			lkRoom.on(RoomEvent.ParticipantDisconnected, async () => {
				if (this.activeCall) {
					toast.info('কাস্টমার কলটি কেটে দিয়েছেন।');
					await this.cleanupActiveCall();
					this.pollCalls();
				}
			});

			await lkRoom.connect(data.livekit_url, data.token);
			await lkRoom.startAudio().catch(() => {});
			await lkRoom.localParticipant.setMicrophoneEnabled(true);

			this.outboundCall = {
				call_id: data.call_id,
				caller_name: rec.caller_name || 'ওয়েবসাইট ভিজিটর',
				caller_phone: rec.caller_phone,
				caller_page_url: rec.caller_page_url,
				status: 'calling'
			};
		} catch (err: any) {
			console.error('Admin callback error:', err);
			toast.error(err?.message || 'মাইক্রোফোন পারমিশন দিন অথবা আবার চেষ্টা করুন।');
			await this.cleanupActiveCall();
		} finally {
			this.callingVisitorId = null;
		}
	}

	async cancelOutboundCall() {
		if (!this.outboundCall) return;
		const id = this.outboundCall.call_id;
		await this.cleanupActiveCall();
		fetch(`/api/admin/haqplus/calls/${encodeURIComponent(id)}/end`, { method: 'POST' })
			.then(() => this.pollCalls())
			.catch(() => {});
		toast.info('কলব্যাক বাতিল করা হয়েছে।');
	}

	async acceptRingingCall() {
		if (!this.ringingCall || this.isAccepting) return;
		this.isAccepting = true;
		this.stopRingtone();
		this.stopTitleFlash();
		const target = this.ringingCall;

		try {
			this.ensureAudioContext();
			const res = await fetch(
				`/api/admin/haqplus/calls/${encodeURIComponent(target.call_id)}/accept`,
				{ method: 'POST' }
			);
			const data = (await res.json().catch(() => ({}))) as any;
			if (!res.ok || !data?.token || !data?.livekit_url) {
				throw new Error(data?.message || 'কল রিসিভ করা যায়নি');
			}

			const { Room, RoomEvent, Track } = await import('livekit-client');
			const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
			this.room = lkRoom;

			lkRoom.on(RoomEvent.TrackSubscribed, (track: any) => {
				if (track.kind === Track.Kind.Audio && this.audioContainer) {
					const el = track.attach();
					el.autoplay = true;
					this.audioContainer.appendChild(el);
				}
			});

			lkRoom.on(RoomEvent.TrackUnsubscribed, (track: any) => {
				try {
					track.detach().forEach((el: HTMLElement) => el.remove());
				} catch {}
			});

			lkRoom.on(RoomEvent.ParticipantDisconnected, async () => {
				toast.info('কাস্টমার কলটি কেটে দিয়েছেন।');
				await this.cleanupActiveCall();
				this.pollCalls();
			});

			await lkRoom.connect(data.livekit_url, data.token);
			await lkRoom.startAudio().catch(() => {});
			await lkRoom.localParticipant.setMicrophoneEnabled(true);

			this.ringingCall = null;
			this.stopRingtone();
			this.stopTitleFlash();
			this.activeCall = {
				call_id: target.call_id,
				caller_name: target.caller_name || 'ওয়েবসাইট ভিজিটর',
				caller_phone: target.caller_phone,
				caller_page_url: target.caller_page_url,
				caller_orders_count: target.caller_orders_count || 0
			};
			this.durationSec = 0;
			this.durationTimer = setInterval(() => {
				this.durationSec += 1;
			}, 1000);

			this.emptyRoomTimer = setTimeout(() => {
				if (this.room === lkRoom && lkRoom.remoteParticipants?.size === 0) {
					toast.info('কাস্টমার লাইন থেকে বিচ্ছিন্ন হয়ে গেছেন।');
					this.endActiveCall();
				}
			}, 6000);

			toast.success(`${this.activeCall.caller_name}-এর সাথে লাইভ কল যুক্ত হয়েছে!`);
		} catch (err: any) {
			console.error('Admin accept call error:', err);
			toast.error(err?.message || 'মাইক্রোফোন পারমিশন দিন অথবা আবার চেষ্টা করুন।');
			await this.cleanupActiveCall();
		} finally {
			this.isAccepting = false;
		}
	}

	rejectRingingCall() {
		if (!this.ringingCall) return;
		const id = this.ringingCall.call_id;
		this.dismissedIds.add(id);
		this.ringingCall = null;
		this.stopRingtone();
		this.stopTitleFlash();
		fetch(`/api/admin/haqplus/calls/${encodeURIComponent(id)}/reject`, { method: 'POST' })
			.then(() => this.pollCalls())
			.catch(() => {});
	}

	async endActiveCall() {
		if (!this.activeCall) return;
		const id = this.activeCall.call_id;
		await this.cleanupActiveCall();
		fetch(`/api/admin/haqplus/calls/${encodeURIComponent(id)}/end`, { method: 'POST' })
			.then(() => this.pollCalls())
			.catch(() => {});
		toast.info('কল শেষ করা হয়েছে।');
	}

	async toggleMute() {
		if (!this.room) return;
		const nextMuted = !this.isMuted;
		await this.room.localParticipant.setMicrophoneEnabled(!nextMuted);
		isMutedFix(this, nextMuted);
	}

	start(enabled: boolean) {
		this.enabled = enabled;
		if (typeof window !== 'undefined') {
			this.notificationPermission =
				'Notification' in window ? Notification.permission : 'unsupported';
		}
		if (!enabled) {
			this.stop();
			return;
		}
		this.attachUnlockListeners();
		if (typeof window !== 'undefined') {
			try {
				const u = new URL(window.location.href);
				if (u.searchParams.has('accept_call')) {
					u.searchParams.delete('accept_call');
					window.history.replaceState({}, '', u.pathname + u.search + u.hash);
				}
			} catch {}
		}
		if (this.pollTimer) return;
		this.pollCalls();
		this.pollTimer = setInterval(() => this.pollCalls(), 2500);
	}

	stop() {
		this.enabled = false;
		this.isOnline = false;
		if (this.pollTimer) {
			clearInterval(this.pollTimer);
			this.pollTimer = null;
		}
		this.stopRingtone();
		this.stopRingback();
		this.stopTitleFlash();
		this.detachUnlockListeners();
		this.cleanupActiveCall();
	}
}

function isMutedFix(store: AdminCallStore, val: boolean) {
	store.isMuted = val;
}

export const adminCall = new AdminCallStore();
