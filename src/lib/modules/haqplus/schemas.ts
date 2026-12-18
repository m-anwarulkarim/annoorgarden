import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;

/** Query string of the products and orders feeds. */
export const feedQuerySchema = z.object({
	page: z.coerce.number().int().min(1).max(100000).default(1),
	limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
	updated_since: z
		.string()
		.optional()
		.transform((value, ctx) => {
			if (!value) return null;
			const date = /^\d+$/.test(value)
				? new Date(Number(value) < 1e11 ? Number(value) * 1000 : Number(value))
				: new Date(value);
			if (Number.isNaN(date.getTime())) {
				ctx.addIssue({
					code: 'custom',
					message: 'updated_since must be an ISO-8601 time or epoch'
				});
				return z.NEVER;
			}
			return date;
		})
});

/** HaqPlus sends money as a string with two decimals; a plain number is accepted too. */
const money = z
	.union([z.string(), z.number()])
	.transform((value) => Number(value))
	.refine((value) => Number.isFinite(value) && value >= 0 && value < 1e9, 'invalid amount');

const orderLine = z.object({
	product_id: z.union([z.string(), z.number()]).transform(String).pipe(z.string().min(1).max(200)),
	quantity: z.number().int().min(1).max(100),
	unit_price: money,
	variant_id: z
		.union([z.string(), z.number()])
		.transform(String)
		.pipe(z.string().max(200))
		.nullish(),
	variant_label: z.string().max(300).nullish(),
	name: z.string().max(300).nullish()
});

const deliveryAreaField = z.enum(['inside_dhaka', 'outside_dhaka', 'sub_area']);

/** Delivery charge HaqPlus last showed the customer (additive, optional). */
const shippingField = z.object({ amount: money, label: z.string().max(100).nullish() });

const itemsField = z.array(orderLine).min(1).max(50);

/** POST /orders/validate */
export const validateBodySchema = z.object({
	reference: z.string().min(1).max(200),
	items: itemsField,
	total: money.optional(),
	subtotal: money.optional(),
	shipping: shippingField.optional(),
	currency: z.string().max(10).optional(),
	/** Not sent by HaqPlus today; when present it lets the store price the exact delivery zone. */
	customer: z
		.object({
			phone: z.string().max(30).nullish(),
			address: z.string().max(300).nullish(),
			delivery_area: deliveryAreaField.nullish()
		})
		.optional()
});

/** POST /orders */
export const createBodySchema = z.object({
	reference: z.string().min(1).max(200),
	customer: z.object({
		name: z.string().min(1).max(100),
		phone: z.string().min(1).max(30),
		address: z.string().min(1).max(300),
		delivery_area: deliveryAreaField.optional()
	}),
	items: itemsField,
	total: money,
	subtotal: money.optional(),
	shipping: shippingField.optional(),
	currency: z.string().max(10).optional()
});

export type ValidateBody = z.infer<typeof validateBodySchema>;
export type CreateBody = z.infer<typeof createBodySchema>;
export type OrderLine = z.infer<typeof orderLine>;
