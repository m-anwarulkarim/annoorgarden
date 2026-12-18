import type { RequestHandler } from './$types';
import { jsonResponse } from '#lib/modules/haqplus/auth.server';
import { quoteDelivery } from '#lib/modules/haqplus/delivery-quote.server';
import { checkOrderLines } from '#lib/modules/haqplus/order-checks.server';
import { authorizedContext } from '#lib/modules/haqplus/route-helpers.server';
import { validateBodySchema } from '#lib/modules/haqplus/schemas';

/**
 * Live check before HaqPlus creates an order (validate_url contract). Always 200 with
 * { ok, message?, items[], shipping, total } for a well-formed request; a malformed one is a 422.
 */
export const POST: RequestHandler = async (event) => {
	const auth = await authorizedContext(event);
	if (auth.response) return auth.response;

	const body = validateBodySchema.safeParse(await event.request.json().catch(() => null));
	if (!body.success) return jsonResponse({ ok: false, message: 'Invalid order payload' }, 422);

	try {
		const check = await checkOrderLines(auth.context.db, body.data.items);
		const items = check.items.map((item) => ({
			product_id: item.product_id,
			...(item.variant_id ? { variant_id: item.variant_id } : {}),
			unit_price: item.unit_price,
			...(item.available_quantity !== null ? { available_quantity: item.available_quantity } : {}),
			in_stock: item.in_stock
		}));
		// Read-only: nothing is stored for a quote or verify call, whatever its Idempotency-Key.
		const delivery = await quoteDelivery(auth.context.db, check.subtotal, body.data.customer);
		return jsonResponse({
			ok: check.ok,
			...(check.message ? { message: check.message } : {}),
			items,
			shipping: { amount: delivery.amount.toFixed(2), label: delivery.label },
			total: (check.subtotal + delivery.amount).toFixed(2)
		});
	} catch (err) {
		console.error('HaqPlus order validation failed:', err);
		return jsonResponse({ message: 'Could not verify the order' }, 500);
	}
};
