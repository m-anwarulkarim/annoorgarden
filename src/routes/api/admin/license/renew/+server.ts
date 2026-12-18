import { json, type RequestHandler } from '@sveltejs/kit';
import {
	clearStoreLicenseCache,
	getStoreLicenseState,
	submitRenewalToMotherHq
} from '#lib/server/license-client.server';

export const POST: RequestHandler = async ({ request, url, platform }) => {
	const body = (await request.json().catch(() => ({}))) as Record<string, any>;
	if (body?.action === 'refresh') {
		clearStoreLicenseCache();
		const state = await getStoreLicenseState(url, platform, true);
		return json({ ok: true, license: state });
	}
	const result = await submitRenewalToMotherHq(url, platform, body);
	return json(result, { status: result.ok ? 200 : 400 });
};
