import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ platform }) => {
	// 1. If stored in R2 bucket
	try {
		const r2 = platform?.env?.R2;
		if (r2) {
			const obj = await r2.get('bridge/CallSmsBridge-latest.apk');
			if (obj) {
				return new Response(obj.body as any, {
					headers: {
						'Content-Type': 'application/vnd.android.package-archive',
						'Content-Disposition': 'attachment; filename="CallSmsBridge-v2.5.0.apk"',
						'Cache-Control': 'no-cache'
					}
				});
			}
		}
	} catch (err) {
		console.warn('R2 APK lookup failed, falling back to GitHub:', err);
	}

	// 2. Fallback redirect to GitHub releases
	throw redirect(302, 'https://github.com/m-anwarulkarim/CallSmsBridge/releases/latest');
};
