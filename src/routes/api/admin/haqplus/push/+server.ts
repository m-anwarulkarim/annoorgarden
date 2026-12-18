import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '#lib/server/db/index';
import { getHaqplusConfig, isAdminLiveCallEnabled } from '#lib/modules/haqplus/config.server';

export const POST: RequestHandler = async ({ request, platform }) => {
	try {
		const config = await getHaqplusConfig(getDb(platform));
		if (!isAdminLiveCallEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json({ ok: false, message: 'লাইভ কল কনফিগার করা নেই' }, { status: 400 });
		}

		const body = await request.json().catch(() => null);
		if (!body?.endpoint || !body?.keys?.p256dh || !body?.keys?.auth) {
			return json({ ok: false, message: 'অবৈধ পুশ সাবস্ক্রিপশন' }, { status: 400 });
		}

		const res = await fetch(`${config.apiUrl}/push/subscribe`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
				'User-Agent': request.headers.get('user-agent') || 'StoreAdmin'
			},
			body: JSON.stringify({
				endpoint: body.endpoint,
				keys: body.keys
			})
		});

		if (!res.ok) {
			return json({ ok: false, message: 'পুশ সাবস্ক্রিপশন সেভ করা যায়নি' }, { status: res.status });
		}
		return json({ ok: true });
	} catch (err) {
		console.error('Admin Web Push subscribe error:', err);
		return json({ ok: false }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async ({ request, platform }) => {
	try {
		const config = await getHaqplusConfig(getDb(platform));
		if (!config.apiUrl || !config.tenantSecretKey) {
			return json({ ok: true });
		}

		const body = await request.json().catch(() => null);
		if (!body?.endpoint) {
			return json({ ok: true });
		}

		await fetch(`${config.apiUrl}/push/unsubscribe`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ endpoint: body.endpoint })
		}).catch(() => {});

		return json({ ok: true });
	} catch {
		return json({ ok: true });
	}
};
