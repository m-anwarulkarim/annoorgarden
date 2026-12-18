import { isApiEnabled, type HaqplusConfig } from './config.server';

const encoder = new TextEncoder();

async function sha256(value: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

/**
 * Constant-time string comparison. Both sides are hashed first, so the comparison runs
 * over equal-length buffers and the secret's length cannot leak through timing.
 */
export async function safeEqual(a: string, b: string): Promise<boolean> {
	const [hashA, hashB] = await Promise.all([sha256(a), sha256(b)]);
	let diff = 0;
	for (let i = 0; i < hashA.length; i++) diff |= hashA[i] ^ hashB[i];
	return diff === 0;
}

export function bearerToken(request: Request): string | null {
	const header = request.headers.get('authorization') ?? '';
	const match = /^Bearer\s+(.+)$/i.exec(header.trim());
	return match ? match[1].trim() : null;
}

export function jsonResponse(
	body: unknown,
	status = 200,
	headers: Record<string, string> = {}
): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'cache-control': 'no-store',
			...headers
		}
	});
}

/**
 * Guard for every /api/haqplus/* route. Returns a response to send back when the request
 * must not continue, or null when it is authorised.
 *
 * - Feature not configured: 404, so an unconfigured store looks like the route does not exist.
 * - Missing or wrong token: 401 with the same body, so the two cases cannot be told apart.
 */
export async function authorizeHaqplus(
	request: Request,
	config: HaqplusConfig
): Promise<Response | null> {
	if (!isApiEnabled(config) || !config.apiToken) return jsonResponse({ message: 'Not found' }, 404);
	const presented = bearerToken(request);
	if (!presented || !(await safeEqual(presented, config.apiToken))) {
		return jsonResponse({ message: 'Unauthorized' }, 401, { 'www-authenticate': 'Bearer' });
	}
	return null;
}
