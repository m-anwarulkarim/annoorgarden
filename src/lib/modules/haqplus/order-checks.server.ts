import { inArray } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '#lib/server/db/schema';
import { chunkIds } from './catalog.server';
import { isStockTracked } from './shape';
import type { OrderLine } from './schemas';

type Db = DrizzleD1Database<typeof schema>;

export interface CheckedItem {
	product_id: string;
	variant_id: string | null;
	unit_price: string;
	available_quantity: number | null;
	in_stock: boolean;
}

export interface OrderCheck {
	ok: boolean;
	message: string | null;
	items: CheckedItem[];
	/** Sum of the CURRENT prices times quantities. */
	subtotal: number;
}

const money = (value: number) => value.toFixed(2);
/** Compares amounts to the cent; the store sells in whole taka but the contract has 2 decimals. */
const sameAmount = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);

/**
 * Read-only check of an order against the live catalog, with the same rules checkout applies
 * (published product, in stock unless pre-order, quantity within tracked stock) plus the
 * variant stock, which the storefront checkout does not look at.
 */
export async function checkOrderLines(db: Db, lines: OrderLine[]): Promise<OrderCheck> {
	const productIds = [...new Set(lines.map((line) => line.product_id))];
	const variantIds = [
		...new Set(lines.flatMap((line) => (line.variant_id ? [line.variant_id] : [])))
	];
	const products = new Map<string, typeof schema.products.$inferSelect>();
	const variants = new Map<string, typeof schema.productVariants.$inferSelect>();
	for (const part of chunkIds(productIds)) {
		for (const row of await db
			.select()
			.from(schema.products)
			.where(inArray(schema.products.id, part))
			.all()) {
			products.set(row.id, row);
		}
	}
	for (const part of chunkIds(variantIds)) {
		for (const row of await db
			.select()
			.from(schema.productVariants)
			.where(inArray(schema.productVariants.id, part))
			.all()) {
			variants.set(row.id, row);
		}
	}

	const requested = new Map<string, number>();
	const problems: string[] = [];
	const items: CheckedItem[] = [];
	let subtotal = 0;

	for (const line of lines) {
		const product = products.get(line.product_id);
		const label = line.name || line.product_id;
		if (!product || product.status !== 'published') {
			problems.push(`"${label}" is no longer available.`);
			items.push({
				product_id: line.product_id,
				variant_id: line.variant_id ?? null,
				unit_price: money(line.unit_price),
				available_quantity: 0,
				in_stock: false
			});
			continue;
		}
		const variant = line.variant_id ? variants.get(line.variant_id) : undefined;
		if (line.variant_id && variant?.productId !== product.id) {
			problems.push(`The selected option of "${product.name}" no longer exists.`);
		}
		const price = variant?.price ?? product.price;
		const tracked = isStockTracked(product);
		const orderable = product.inStock || product.isPreOrder;
		const total = (requested.get(product.id) ?? 0) + line.quantity;
		requested.set(product.id, total);

		let available: number | null = null;
		if (tracked && !product.isPreOrder) {
			available = variant
				? Math.min(variant.stock, product.totalStock || variant.stock)
				: product.totalStock;
		}
		const inStock = orderable && (available === null || available > 0);
		if (!orderable) problems.push(`"${product.name}" is out of stock.`);
		else if (available !== null && line.quantity > available) {
			problems.push(`Only ${available} of "${product.name}" are in stock.`);
		} else if (tracked && !product.isPreOrder && total > product.totalStock) {
			problems.push(`Only ${product.totalStock} of "${product.name}" are in stock.`);
		}
		if (!sameAmount(price, line.unit_price)) {
			problems.push(
				`The price of "${product.name}" is now ${money(price)} (was ${money(line.unit_price)}).`
			);
		}
		subtotal += price * line.quantity;
		items.push({
			product_id: product.id,
			variant_id: variant?.id ?? null,
			unit_price: money(price),
			available_quantity: available,
			in_stock: inStock
		});
	}

	return {
		ok: problems.length === 0,
		message: problems.length ? problems.join(' ') : null,
		items,
		subtotal
	};
}

export { sameAmount };
