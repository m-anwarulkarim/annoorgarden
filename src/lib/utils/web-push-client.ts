export interface SerializedPushSubscription {
	endpoint: string;
	keys: {
		p256dh: string;
		auth: string;
	};
}

export function isWebPushSupported(): boolean {
	return (
		typeof window !== 'undefined' &&
		'serviceWorker' in navigator &&
		'PushManager' in window &&
		'Notification' in window
	);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
	const cleaned = base64String.trim();
	const padding = '='.repeat((4 - (cleaned.length % 4)) % 4);
	const base64 = (cleaned + padding).replace(/-/g, '+').replace(/_/g, '/');
	const rawData = window.atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; ++i) {
		outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
}

export async function subscribeBrowserPush(
	vapidPublicKey: string
): Promise<SerializedPushSubscription | null> {
	if (!isWebPushSupported() || !vapidPublicKey) return null;

	const reg = await navigator.serviceWorker.register('/haqplus-push-sw.js', { scope: '/' });
	await navigator.serviceWorker.ready;

	const appServerKey = urlBase64ToUint8Array(vapidPublicKey);
	let sub = await reg.pushManager.getSubscription();

	if (sub) {
		// Verify existing subscription matches current VAPID public key
		const existingKey = sub.options?.applicationServerKey
			? new Uint8Array(sub.options.applicationServerKey)
			: null;
		const sameKey =
			existingKey &&
			existingKey.length === appServerKey.length &&
			existingKey.every((b, idx) => b === appServerKey[idx]);
		if (!sameKey) {
			await sub.unsubscribe().catch(() => {});
			sub = null;
		}
	}

	if (!sub) {
		sub = await reg.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: appServerKey.buffer as ArrayBuffer
		});
	}

	const json = sub.toJSON();
	if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return null;

	return {
		endpoint: json.endpoint,
		keys: {
			p256dh: json.keys.p256dh,
			auth: json.keys.auth
		}
	};
}

export async function getExistingPushEndpoint(): Promise<string | null> {
	if (!isWebPushSupported()) return null;
	try {
		const reg = await navigator.serviceWorker.getRegistration('/');
		const sub = await reg?.pushManager.getSubscription();
		return sub?.endpoint || null;
	} catch {
		return null;
	}
}
