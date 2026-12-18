import { normalizeOrderStatus } from '#lib/constants/order-status';

/**
 * The store's own order status vocabulary, mapped to the HaqPlus fulfilment names.
 * The feed sends the store's status text untouched; this table is what you paste into the
 * HaqPlus orders `status_map` (and what the feed adds as `fulfillment_status`).
 */
export type HaqplusFulfillment =
	'unfulfilled' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export const ORDER_STATUS_MAP: Record<string, HaqplusFulfillment> = {
	pending: 'unfulfilled',
	incomplete: 'unfulfilled',
	pre_order: 'unfulfilled',
	no_response: 'unfulfilled',
	good_no_response: 'unfulfilled',
	busy: 'unfulfilled',
	hold: 'unfulfilled',
	recall: 'unfulfilled',
	confirmed: 'processing',
	processing: 'processing',
	printed: 'processing',
	entry_done: 'processing',
	shipped: 'shipped',
	delivered: 'delivered',
	partial_delivered: 'delivered',
	cancelled: 'cancelled',
	missing: 'cancelled',
	pending_return: 'returned',
	returned: 'returned'
};

/** Store payment_status values. */
export const PAYMENT_STATUS_MAP: Record<string, 'unpaid' | 'paid' | 'partially_paid' | 'refunded'> =
	{
		pending: 'unpaid',
		paid: 'paid',
		partial: 'partially_paid',
		refunded: 'refunded'
	};

/** The store status after folding legacy spellings (paid, dispatched, refunded...). */
export function canonicalStatus(status: string): string {
	return normalizeOrderStatus(status || 'pending');
}

export function fulfillmentFor(status: string, isTrashed = false): HaqplusFulfillment {
	if (isTrashed) return 'cancelled';
	return ORDER_STATUS_MAP[canonicalStatus(status)] ?? 'processing';
}
