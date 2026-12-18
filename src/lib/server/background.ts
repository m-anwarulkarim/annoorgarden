import { waitUntil as cfWaitUntil } from 'cloudflare:workers';

/**
 * Schedules a background task on Cloudflare Workers using `cloudflare:workers` `waitUntil`
 * (with fallback to legacy `platform.ctx.waitUntil`).
 * Returns true if the runtime accepted the background task, or false if the caller should await it.
 */
export function runInBackground(promise: Promise<unknown>, platform?: any): boolean {
	const safe = promise.catch((err) => console.error('[Background task error]:', err));
	if (typeof platform?.ctx?.waitUntil === 'function') {
		try {
			platform.ctx.waitUntil(safe);
			return true;
		} catch {}
	}
	try {
		if (typeof cfWaitUntil === 'function') {
			cfWaitUntil(safe);
			return true;
		}
	} catch {
		// Outside Cloudflare Worker request context (e.g. Node dev/build)
	}
	return false;
}
