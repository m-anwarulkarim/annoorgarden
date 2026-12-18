import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '#lib/server/db/schema';
import { OrderService } from '#lib/server/services/order.service';
import type { DeliveryArea } from '#lib/utils/order-pricing';

type Db = DrizzleD1Database<typeof schema>;

export interface DeliveryQuote {
	/** The store's delivery charge in whole taka. */
	amount: number;
	label: string;
	area: DeliveryArea;
}

export interface QuoteCustomer {
	phone?: string | null;
	address?: string | null;
	delivery_area?: DeliveryArea | null;
}

const AREA_LABEL: Record<DeliveryArea, string> = {
	inside_dhaka: 'Inside Dhaka',
	outside_dhaka: 'Outside Dhaka',
	sub_area: 'Sub area'
};

/** Chooses the delivery zone: an explicit value wins, otherwise "Dhaka" in the address means inside. */
export function inferDeliveryArea(
	address: string,
	explicit?: string
): 'inside_dhaka' | 'outside_dhaka' | 'sub_area' {
	if (explicit === 'inside_dhaka' || explicit === 'outside_dhaka' || explicit === 'sub_area')
		return explicit;
	return /dhaka|ঢাকা/i.test(address) ? 'inside_dhaka' : 'outside_dhaka';
}

/**
 * Delivery charge for an order, from the store's OWN pricing rules (OrderService, the same call
 * checkout uses). The zone is the explicit one, else inferred from the address; when HaqPlus sends
 * no customer at all (the validate call) the store's checkout default, inside Dhaka, is used.
 */
export async function quoteDelivery(
	db: Db,
	subtotal: number,
	customer?: QuoteCustomer | null
): Promise<DeliveryQuote> {
	const area: DeliveryArea = customer?.address
		? inferDeliveryArea(customer.address, customer.delivery_area ?? undefined)
		: (customer?.delivery_area ?? 'inside_dhaka');
	const amount = await OrderService.quoteDeliveryCharge(db, {
		subtotal,
		area,
		phone: customer?.phone
	});
	return {
		amount,
		area,
		label: amount === 0 ? 'Free delivery' : `Delivery (${AREA_LABEL[area]})`
	};
}
