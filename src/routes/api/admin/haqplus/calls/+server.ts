import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '#lib/server/db/index';
import { getHaqplusConfig, isAdminLiveCallEnabled } from '#lib/modules/haqplus/config.server';

export const GET: RequestHandler = async ({ platform }) => {
	try {
		const config = await getHaqplusConfig(getDb(platform));
		if (!isAdminLiveCallEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json({ enabled: false, livekit_configured: false, ringing: [], recent: [] });
		}

		const res = await fetch(`${config.apiUrl}/calls/incoming`, {
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				Accept: 'application/json'
			}
		});

		if (!res.ok) {
			return json(
				{ enabled: true, livekit_configured: false, ringing: [], recent: [], error: `HTTP ${res.status}` },
				{ status: 200 }
			);
		}

		const data = (await res.json()) as any;
		return json({
			enabled: data?.live_call_enabled !== false,
			live_call_enabled: data?.live_call_enabled !== false,
			livekit_configured: Boolean(data?.livekit_configured),
			web_push_enabled: Boolean(data?.web_push_enabled),
			vapid_public_key: typeof data?.vapid_public_key === 'string' ? data.vapid_public_key : null,
			ringing: Array.isArray(data?.ringing) ? data.ringing : [],
			recent: Array.isArray(data?.recent) ? data.recent : []
		});
	} catch (err: any) {
		console.error('Failed to poll incoming HaqPlus calls:', err);
		return json({ enabled: false, livekit_configured: false, ringing: [], recent: [] });
	}
};

export const POST: RequestHandler = async ({ request, platform, locals }) => {
	try {
		const config = await getHaqplusConfig(getDb(platform));
		if (!isAdminLiveCallEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json({ success: false, message: 'লাইভ কল কনফিগার করা নেই' }, { status: 400 });
		}

		const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
		const visitorId = typeof body.visitor_id === 'string' ? body.visitor_id.trim() : '';
		if (!visitorId) {
			return json({ success: false, message: 'ভিজিটর আইডি পাওয়া যায়নি' }, { status: 400 });
		}

		const websiteName = locals.admin?.name || 'কাস্টমার সাপোর্ট';
		const res = await fetch(`${config.apiUrl}/calls/callback`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				'Content-Type': 'application/json',
				Accept: 'application/json'
			},
			body: JSON.stringify({
				visitor_id: visitorId,
				caller_name: typeof body.caller_name === 'string' ? body.caller_name : null,
				caller_phone: typeof body.caller_phone === 'string' ? body.caller_phone : null,
				caller_page_url: typeof body.caller_page_url === 'string' ? body.caller_page_url : null,
				admin_name: websiteName
			})
		});

		const data = (await res.json().catch(() => ({}))) as any;
		if (!res.ok) {
			return json(
				{
					success: false,
					detail: data?.detail || 'CALLBACK_FAILED',
					message:
						data?.detail === 'VISITOR_OFFLINE'
							? 'কাস্টমার এখন ওয়েবসাইটে অনলাইনে নেই।'
							: data?.detail === 'CALL_ALREADY_IN_PROGRESS'
								? 'ইতিমধ্যে একটি কল চালু আছে।'
								: 'কলব্যাক শুরু করা যায়নি।'
				},
				{ status: res.status }
			);
		}

		return json({ success: true, ...data });
	} catch (err: any) {
		console.error('Admin callback start failed:', err);
		return json({ success: false, message: 'কলব্যাক শুরু করা যায়নি।' }, { status: 500 });
	}
};
