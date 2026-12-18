import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '#lib/server/db/index';
import { getHaqplusConfig, isAdminLiveCallEnabled } from '#lib/modules/haqplus/config.server';

const ALLOWED_ACTIONS = new Set(['accept', 'reject', 'end']);

export const POST: RequestHandler = async ({ params, request, platform, locals }) => {
	const { callId, action } = params;
	if (!callId || !action || !ALLOWED_ACTIONS.has(action)) {
		return json({ success: false, message: 'Invalid call action' }, { status: 400 });
	}

	try {
		const config = await getHaqplusConfig(getDb(platform));
		if (!isAdminLiveCallEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json({ success: false, message: 'Live calling is not configured' }, { status: 400 });
		}

		const bodyPayload =
			action === 'accept'
				? JSON.stringify({ admin_name: locals.admin?.name || 'Store Admin' })
				: undefined;

		const res = await fetch(`${config.apiUrl}/calls/${encodeURIComponent(callId)}/${action}`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				'Content-Type': 'application/json',
				Accept: 'application/json'
			},
			body: bodyPayload
		});

		const data = (await res.json().catch(() => ({}))) as any;
		if (!res.ok) {
			return json(
				{ success: false, message: data?.detail || `Call ${action} failed (${res.status})` },
				{ status: res.status }
			);
		}

		return json({ success: true, ...data });
	} catch (err: any) {
		console.error(`HaqPlus call ${action} error:`, err);
		return json({ success: false, message: err?.message || 'কল অ্যাকশন ব্যর্থ হয়েছে' }, { status: 500 });
	}
};
