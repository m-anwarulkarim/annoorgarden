import type { RequestHandler } from './$types';

const SW_SOURCE = `/* HaqPlus Web Push Service Worker (Live Voice Call & Callback Wakeup) */
self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
	if (!event.data) return;
	let data = {};
	try {
		data = event.data.json();
	} catch {
		data = { title: '📞 ইনকামিং কল', body: event.data.text() };
	}

	const title = data.title || '📞 ইনকামিং কল';
	const options = {
		body: data.body || 'কথা বলতে রিসিভ করুন বাটনে ট্যাপ করুন',
		icon: '/favicon-32x32.png',
		badge: '/favicon-32x32.png',
		tag: data.tag || 'haqplus-live-call',
		renotify: true,
		requireInteraction: true,
		vibrate: [350, 150, 350, 150, 500, 200, 350],
		data: {
			url: data.url || '/',
			call_id: data.call_id || null,
			role: data.role || 'visitor'
		},
		actions: [
			{ action: 'accept', title: '📞 রিসিভ করুন' },
			{ action: 'dismiss', title: '✖ কেটে দিন' }
		]
	};

	event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	if (event.action === 'dismiss') return;

	const rawTarget = (event.notification.data && event.notification.data.url) || '/';
	event.waitUntil(
		self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
			const fullTarget = new URL(rawTarget, self.location.origin).href;
			const targetUrlObj = new URL(fullTarget);

			for (const client of windowClients) {
				try {
					const cu = new URL(client.url);
					if (cu.origin === targetUrlObj.origin) {
						if ('navigate' in client) {
							return client.navigate(fullTarget).then((c) => c && c.focus());
						}
						return client.focus();
					}
				} catch {}
			}
			if (self.clients.openWindow) {
				return self.clients.openWindow(fullTarget);
			}
		})
	);
});
`;

export const GET: RequestHandler = async () => {
	return new Response(SW_SOURCE, {
		headers: {
			'Content-Type': 'application/javascript; charset=utf-8',
			'Service-Worker-Allowed': '/',
			'Cache-Control': 'no-cache, no-store, must-revalidate'
		}
	});
};
