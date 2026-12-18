import { and, eq } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '#lib/server/db/schema';
import {
	OrderPriceChangedError,
	OrderService,
	OrderValidationError
} from '#lib/server/services/order.service';
import { checkOrderLines, sameAmount } from './order-checks.server';
import type { CreateBody } from './schemas';
import { publicOrderNumber } from './shape';
import { inferDeliveryArea, quoteDelivery, type DeliveryQuote } from './delivery-quote.server';

export { inferDeliveryArea };

type Db = DrizzleD1Database<typeof schema>;

export const AI_ORDER_SOURCE = 'HaqPlus AI';
const IDEMPOTENCY_GROUP = 'haqplus_idem';
const PENDING_PREFIX = 'pending:';
const PENDING_STALE_MS = 120_000;

export class HaqplusOrderError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly headers: Record<string, string> = {},
		/** Extra JSON fields for the reply body, e.g. a corrected `shipping` and `total`. */
		readonly extra: Record<string, unknown> = {}
	) {
		super(message);
	}
}

export interface CreatedOrderResponse {
	order_id: string;
	order_number: string;
	status: string;
	subtotal: number;
	delivery_charge: number;
	discount: number;
	total: number;
	currency: string;
	duplicate: boolean;
}

type Claim = { state: 'claimed' } | { state: 'done'; orderId: string } | { state: 'busy' };

const money = (value: number) => value.toFixed(2);

function mismatch(message: string, delivery: DeliveryQuote, grandTotal: number): HaqplusOrderError {
	return new HaqplusOrderError(
		message,
		409,
		{},
		{
			shipping: { amount: money(delivery.amount), label: delivery.label },
			total: money(grandTotal)
		}
	);
}

/**
 * The pushed total must be what the store would charge: the items plus its own delivery charge.
 * HaqPlus sends `shipping` (and `subtotal`) once a delivery charge was shown to the customer, then
 * `total` is the grand total. Without them `total` is the items total (older contract); the
 * store still adds its own delivery charge when it creates the order.
 */
function assertExpectedTotals(
	body: CreateBody,
	itemsSubtotal: number,
	delivery: DeliveryQuote,
	grandTotal: number
) {
	if (body.subtotal !== undefined && !sameAmount(itemsSubtotal, body.subtotal)) {
		throw mismatch(
			`The items now total ${money(itemsSubtotal)}, not ${money(body.subtotal)}. Delivery is ${money(delivery.amount)}, new total ${money(grandTotal)}.`,
			delivery,
			grandTotal
		);
	}
	if (body.shipping) {
		if (!sameAmount(body.shipping.amount, delivery.amount) || !sameAmount(body.total, grandTotal)) {
			throw mismatch(
				`The delivery charge is ${money(delivery.amount)}, not ${money(body.shipping.amount)}. The new total is ${money(grandTotal)}.`,
				delivery,
				grandTotal
			);
		}
		return;
	}
	if (!sameAmount(itemsSubtotal, body.total) && !sameAmount(grandTotal, body.total)) {
		throw mismatch(
			`The items now total ${money(itemsSubtotal)}, not ${money(body.total)}. Delivery is ${money(delivery.amount)}, new total ${money(grandTotal)}.`,
			delivery,
			grandTotal
		);
	}
}

/**
 * Idempotency lives in store_settings (group haqplus_idem), so no schema change is needed.
 * The unique (group, key) index makes the claim atomic: of two simultaneous requests with the
 * same key exactly one inserts the row and creates the order.
 */
async function claimKey(db: Db, key: string, retried = false): Promise<Claim> {
	const pending = `${PENDING_PREFIX}${Date.now()}`;
	const where = and(
		eq(schema.storeSettings.group, IDEMPOTENCY_GROUP),
		eq(schema.storeSettings.key, key)
	);
	const inserted = await db
		.insert(schema.storeSettings)
		.values({ group: IDEMPOTENCY_GROUP, key, value: pending })
		.onConflictDoNothing()
		.returning({ id: schema.storeSettings.id })
		.all();
	if (inserted.length > 0) return { state: 'claimed' };

	const row = await db
		.select({ value: schema.storeSettings.value })
		.from(schema.storeSettings)
		.where(where)
		.get();
	if (!row) return retried ? { state: 'busy' } : claimKey(db, key, true);
	if (!row.value.startsWith(PENDING_PREFIX)) return { state: 'done', orderId: row.value };

	const startedAt = Number(row.value.slice(PENDING_PREFIX.length));
	if (Date.now() - startedAt > PENDING_STALE_MS) {
		const taken = await db
			.update(schema.storeSettings)
			.set({ value: pending })
			.where(and(where, eq(schema.storeSettings.value, row.value)))
			.returning({ id: schema.storeSettings.id })
			.all();
		if (taken.length > 0) return { state: 'claimed' };
	}
	return { state: 'busy' };
}

async function releaseKey(db: Db, key: string) {
	await db
		.delete(schema.storeSettings)
		.where(
			and(eq(schema.storeSettings.group, IDEMPOTENCY_GROUP), eq(schema.storeSettings.key, key))
		);
}

async function describeOrder(
	db: Db,
	orderId: string,
	duplicate: boolean
): Promise<CreatedOrderResponse> {
	const order = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
	if (!order)
		throw new HaqplusOrderError('The order for this Idempotency-Key no longer exists.', 409);
	const number = publicOrderNumber(order);
	return {
		order_id: number,
		order_number: number,
		status: order.status,
		subtotal: order.subtotal ?? 0,
		delivery_charge: order.deliveryCharge,
		discount: order.discountAmount,
		total: order.total,
		currency: 'BDT',
		duplicate
	};
}

/**
 * Creates the store order for a HaqPlus push. It re-verifies price and stock against the live
 * catalog and then hands the order to the SAME OrderService.createWebOrder the storefront
 * checkout uses, so totals, delivery charge, stock decrement, customer record and admin
 * notification all follow the store's own rules.
 */
export async function createHaqplusOrder(
	db: Db,
	body: CreateBody,
	idempotencyKey: string,
	defer?: (work: Promise<unknown>) => void
): Promise<CreatedOrderResponse> {
	const claim = await claimKey(db, idempotencyKey);
	if (claim.state === 'done') return describeOrder(db, claim.orderId, true);
	if (claim.state === 'busy') {
		// 429 is treated as temporary by HaqPlus, which retries with the same key.
		throw new HaqplusOrderError('This order is still being processed. Retry shortly.', 429, {
			'retry-after': '5'
		});
	}

	try {
		const check = await checkOrderLines(db, body.items);
		if (!check.ok)
			throw new HaqplusOrderError(check.message ?? 'Order could not be verified.', 409);
		const deliveryArea = inferDeliveryArea(body.customer.address, body.customer.delivery_area);
		const delivery = await quoteDelivery(db, check.subtotal, {
			phone: body.customer.phone,
			address: body.customer.address,
			delivery_area: deliveryArea
		});
		const grandTotal = check.subtotal + delivery.amount;
		assertExpectedTotals(body, check.subtotal, delivery, grandTotal);

		const result = await OrderService.createWebOrder(
			db,
			{
				customerName: body.customer.name,
				customerPhone: body.customer.phone,
				shippingAddress: body.customer.address,
				deliveryArea,
				paymentMethod: 'cod',
				orderNote: `HaqPlus AI order ref ${body.reference}`,
				items: body.items.map((line) => ({
					id: line.product_id,
					quantity: line.quantity,
					variantId: line.variant_id || null
				})),
				// Race guard: the store re-prices inside the order transaction and refuses a
				// different total. Only whole-taka totals fit the checkout contract.
				...(Number.isInteger(grandTotal) ? { expectedTotal: grandTotal } : {})
			},
			{ source: AI_ORDER_SOURCE, ipAddress: 'haqplus-ai', userAgent: 'HaqPlus AI assistant', defer }
		);

		await db
			.update(schema.storeSettings)
			.set({ value: result.orderId })
			.where(
				and(
					eq(schema.storeSettings.group, IDEMPOTENCY_GROUP),
					eq(schema.storeSettings.key, idempotencyKey)
				)
			);
		return describeOrder(db, result.orderId, false);
	} catch (err) {
		await releaseKey(db, idempotencyKey).catch((e) =>
			console.error('HaqPlus idempotency release failed:', e)
		);
		if (err instanceof HaqplusOrderError) throw err;
		if (err instanceof OrderPriceChangedError) {
			throw new HaqplusOrderError(
				'The total changed while the order was being placed. Please confirm the new total.',
				409
			);
		}
		if (err instanceof OrderValidationError) throw new HaqplusOrderError(err.message, 422);
		throw err;
	}
}
