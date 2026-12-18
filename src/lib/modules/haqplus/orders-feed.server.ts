import { and, asc, gte, inArray, ne, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '#lib/server/db/schema';
import { chunkIds, type PageInfo } from './catalog.server';
import { shapeOrder, type OrderItemRow, type ShapedOrder } from './shape';

type Db = DrizzleD1Database<typeof schema>;

/** Abandoned checkouts are not orders, so they never reach HaqPlus. */
const NOT_INCOMPLETE = ne(schema.orders.status, 'incomplete');

export async function shapeOrders(
	db: Db,
	rows: (typeof schema.orders.$inferSelect)[]
): Promise<ShapedOrder[]> {
	if (rows.length === 0) return [];
	const itemsByOrder = new Map<string, OrderItemRow[]>();
	for (const part of chunkIds(rows.map((row) => row.id))) {
		const items = await db
			.select()
			.from(schema.orderItems)
			.where(inArray(schema.orderItems.orderId, part))
			.all();
		for (const item of items) {
			itemsByOrder.set(item.orderId, [...(itemsByOrder.get(item.orderId) ?? []), item]);
		}
	}
	return rows.map((row) => shapeOrder(row, itemsByOrder.get(row.id) ?? []));
}

export async function getShapedOrdersByIds(db: Db, ids: string[]): Promise<ShapedOrder[]> {
	const rows: (typeof schema.orders.$inferSelect)[] = [];
	for (const part of chunkIds([...new Set(ids)])) {
		rows.push(
			...(await db
				.select()
				.from(schema.orders)
				.where(and(inArray(schema.orders.id, part), NOT_INCOMPLETE))
				.all())
		);
	}
	return shapeOrders(db, rows);
}

/**
 * Ordered by creation time then id (both immutable), so page N stays stable while orders
 * change. `updated_since` narrows the list to orders touched after that moment.
 */
export async function listOrdersPage(
	db: Db,
	query: { page: number; limit: number; updatedSince: Date | null },
	buildNextUrl: (page: number) => string
): Promise<{ orders: ShapedOrder[]; meta: PageInfo }> {
	const where = and(
		NOT_INCOMPLETE,
		query.updatedSince ? gte(schema.orders.updatedAt, query.updatedSince) : undefined
	);
	const offset = (query.page - 1) * query.limit;
	const [rows, countRow] = await Promise.all([
		db
			.select()
			.from(schema.orders)
			.where(where)
			.orderBy(asc(schema.orders.createdAt), asc(schema.orders.id))
			.limit(query.limit)
			.offset(offset)
			.all(),
		db
			.select({ total: sql<number>`count(*)` })
			.from(schema.orders)
			.where(where)
			.get()
	]);
	const total = Number(countRow?.total ?? 0);
	const hasMore = offset + rows.length < total;
	return {
		orders: await shapeOrders(db, rows),
		meta: {
			page: query.page,
			limit: query.limit,
			total,
			has_more: hasMore,
			next_url: hasMore ? buildNextUrl(query.page + 1) : null
		}
	};
}
