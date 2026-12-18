import type { HaqplusConfig } from './config.server';

/** Outbound signed webhooks to HaqPlus (docs: INTEGRATION_GUIDE section 8). */

const REQUEST_TIMEOUT_MS = 5000;
const RETRY_DELAYS_MS = [400, 1500];

export type HaqplusEvent =
	| 'product.upserted'
	| 'product.deleted'
	| 'inventory.updated'
	| 'order.created'
	| 'order.updated'
	| 'store.ping';

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
	return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** `sha256=` + hex HMAC-SHA256 of "<timestamp>.<raw body>" keyed with the webhook secret. */
export async function signWebhook(
	secret: string,
	timestamp: string,
	rawBody: string
): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign(
		'HMAC',
		key,
		encoder.encode(`${timestamp}.${rawBody}`)
	);
	return `sha256=${toHex(signature)}`;
}

export interface WebhookRequest {
	url: string;
	headers: Record<string, string>;
	body: string;
}

export async function buildWebhookRequest(
	config: Pick<HaqplusConfig, 'apiUrl' | 'publicKey' | 'webhookSecret'>,
	event: HaqplusEvent,
	data: unknown,
	eventId: string,
	nowSeconds = Math.floor(Date.now() / 1000)
): Promise<WebhookRequest> {
	if (!config.apiUrl || !config.publicKey || !config.webhookSecret) {
		throw new Error('Webhook is not configured');
	}
	const body = JSON.stringify({ event, event_id: eventId, data });
	const timestamp = String(nowSeconds);
	return {
		url: `${config.apiUrl}/webhooks/store/${config.publicKey}`,
		body,
		headers: {
			'content-type': 'application/json',
			'x-haqplus-timestamp': timestamp,
			'x-haqplus-signature': await signWebhook(config.webhookSecret, timestamp, body),
			'x-haqplus-event-id': eventId
		}
	};
}

export interface DeliveryResult {
	ok: boolean;
	status: number | null;
	attempts: number;
	detail?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const isRetryable = (status: number) =>
	status >= 500 || status === 408 || status === 425 || status === 429;

/**
 * Sends one event: short timeout, two small retries on a network error or a temporary
 * answer. Never throws. The timestamp and signature are rebuilt per attempt so a retry is
 * never rejected as stale.
 */
export async function deliverWebhook(
	config: HaqplusConfig,
	event: HaqplusEvent,
	data: unknown,
	eventId: string
): Promise<DeliveryResult> {
	let last: DeliveryResult = { ok: false, status: null, attempts: 0 };
	for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
		try {
			const request = await buildWebhookRequest(config, event, data, eventId);
			const response = await fetch(request.url, {
				method: 'POST',
				headers: request.headers,
				body: request.body,
				redirect: 'manual',
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
			});
			last = { ok: response.ok, status: response.status, attempts: attempt + 1 };
			if (response.ok || !isRetryable(response.status)) return last;
		} catch (err) {
			last = {
				ok: false,
				status: null,
				attempts: attempt + 1,
				detail: err instanceof Error ? err.name : 'error'
			};
		}
		if (attempt < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[attempt]);
	}
	return last;
}
