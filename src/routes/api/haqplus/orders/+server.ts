import type { RequestHandler } from './$types';
import { jsonResponse } from '#lib/modules/haqplus/auth.server';
import { createHaqplusOrder, HaqplusOrderError } from '#lib/modules/haqplus/order-create.server';
import { listOrdersPage } from '#lib/modules/haqplus/orders-feed.server';
import {
	authorizedContext,
	nextUrlBuilder,
	parseFeedQuery
} from '#lib/modules/haqplus/route-helpers.server';
import { createBodySchema } from '#lib/modules/haqplus/schemas';

/** Order feed for HaqPlus: { orders: [...], meta: { page, limit, total, has_more, next_url } }. */
export const GET: RequestHandler = async (event) => {
	const auth = await authorizedContext(event);
	if (auth.response) return auth.response;
	const parsed = parseFeedQuery(event.url);
	if (parsed.response) return parsed.response;
	try {
		const { orders, meta } = await listOrdersPage(
			auth.context.db,
			parsed.query,
			nextUrlBuilder(event.url)
		);
		return jsonResponse({ orders, meta });
	} catch (err) {
		console.error('HaqPlus orders feed failed:', err);
		return jsonResponse({ message: 'Could not load orders' }, 500);
	}
};

/** Creates the real store order for an order HaqPlus pushed. Idempotent on `Idempotency-Key`. */
export const POST: RequestHandler = async (event) => {
	const auth = await authorizedContext(event);
	if (auth.response) return auth.response;

	const body = createBodySchema.safeParse(await event.request.json().catch(() => null));
	if (!body.success) {
		return jsonResponse(
			{ message: `Invalid order payload: ${body.error.issues[0]?.message ?? ''}`.trim() },
			422
		);
	}
	const key = (event.request.headers.get('idempotency-key') || body.data.reference)
		.trim()
		.slice(0, 200);

	try {
		const created = await createHaqplusOrder(auth.context.db, body.data, key, (work) =>
			event.platform?.ctx?.waitUntil?.(work)
		);
		return jsonResponse(created, created.duplicate ? 200 : 201);
	} catch (err) {
		if (err instanceof HaqplusOrderError)
			return jsonResponse({ message: err.message, ...err.extra }, err.status, err.headers);
		console.error('HaqPlus order creation failed:', err);
		return jsonResponse({ message: 'The store could not create the order. Try again.' }, 500);
	}
};
