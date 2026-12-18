import { and, gte, ne } from 'drizzle-orm';
import type { RequestEvent } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index';
import * as schema from '#lib/server/db/schema';
import { getHaqplusConfig, isWebhookEnabled, type HaqplusConfig } from './config.server';
import { getShapedProductsByIds, loadShapeContext } from './catalog.server';
import { drainDeletedProducts } from './delete-queue.server';
import { shapeOrders } from './orders-feed.server';
import { AI_ORDER_SOURCE } from './order-create.server';
import { deliverWebhook, type HaqplusEvent } from './webhook.server';
import type { ShapedProduct } from './shape';

/**
 * The single place that turns store changes into HaqPlus webhooks.
 *
 * It runs once per mutating request (from hooks.server.ts), AFTER the response is built and
 * inside waitUntil, so it can never slow down or break the original request. It finds what
 * the request changed by looking at `updated_at` (every admin edit, bulk action, checkout and
 * courier callback goes through drizzle, which stamps it), so every existing code path is
 * covered without touching it. Deleted products leave no row behind, so ProductService
 * reports those through `queueProductDeleted`.
 */

type Db = ReturnType<typeof getDb>;
type Scope = 'products' | 'orders';

/** Clock slack between the app and the database, and between near-simultaneous requests. */
const WINDOW_SLACK_MS = 3000;
const MAX_BATCH = 200;
const MAX_REMEMBERED = 5000;

const sent = new Map<string, number>();

/** Which kind of change a request can cause, from its path. Null means "nothing to report". */
export function scopeForRequest(method: string, pathname: string): Scope | null {
	if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
	if (pathname.startsWith('/admin/products') || pathname.startsWith('/admin/catalog'))
		return 'products';
	if (pathname.startsWith('/api/admin/data-transfer')) return 'products';
	if (
		pathname.startsWith('/admin/orders') ||
		pathname.startsWith('/admin/customers') ||
		pathname.startsWith('/checkout') ||
		pathname.startsWith('/lp/') ||
		pathname.startsWith('/products/') ||
		pathname.startsWith('/api/checkout') ||
		pathname.startsWith('/api/payment') ||
		pathname.startsWith('/api/webhooks') ||
		pathname.startsWith('/api/admin/courier') ||
		pathname === '/api/haqplus/orders'
	) {
		return 'orders';
	}
	return null;
}

function alreadySent(kind: string, id: string, updatedAt: number): boolean {
	const key = `${kind}:${id}`;
	if (sent.get(key) === updatedAt) return true;
	if (sent.size >= MAX_REMEMBERED) sent.clear();
	sent.set(key, updatedAt);
	return false;
}

function batches<T>(items: T[]): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += MAX_BATCH) out.push(items.slice(i, i + MAX_BATCH));
	return out;
}

/** inventory.updated entries use the same field names the products mapping reads. */
export function inventoryEntries(product: ShapedProduct): Record<string, unknown>[] {
	const entry: Record<string, unknown> = {
		id: product.id,
		price: product.price,
		in_stock: product.in_stock
	};
	if (product.stock !== null) entry.stock = product.stock;
	const variants = product.variants.map((variant) => {
		const row: Record<string, unknown> = {
			id: product.id,
			variant_id: variant.id,
			in_stock: variant.in_stock
		};
		if (variant.price !== null) row.price = variant.price;
		if (variant.stock !== null) row.stock = variant.stock;
		return row;
	});
	return [entry, ...variants];
}

async function emit(config: HaqplusConfig, event: HaqplusEvent, data: unknown, id: string) {
	const result = await deliverWebhook(config, event, data, `${event}:${id}:${crypto.randomUUID()}`);
	if (!result.ok) {
		console.warn(
			`HaqPlus webhook ${event} failed (status ${result.status ?? 'none'}, attempts ${result.attempts})`
		);
	}
}

async function sendProductEvents(
	db: Db,
	config: HaqplusConfig,
	scope: Scope,
	since: Date,
	baseUrl: string
) {
	const deleted = drainDeletedProducts();
	const rows = await db
		.select()
		.from(schema.products)
		.where(gte(schema.products.updatedAt, since))
		.all();
	const fresh = rows.filter(
		(row) => !alreadySent(`product-${scope}`, row.id, row.updatedAt.getTime())
	);

	const published = fresh.filter((row) => row.status === 'published');
	for (const row of fresh) if (row.status !== 'published') deleted.push(row.id);

	if (published.length > 0) {
		const ctx = await loadShapeContext(db, baseUrl);
		const shaped = await getShapedProductsByIds(
			db,
			published.map((row) => row.id),
			ctx
		);
		for (const part of batches(shaped)) {
			if (scope === 'products') await emit(config, 'product.upserted', part, part[0].id);
			else await emit(config, 'inventory.updated', part.flatMap(inventoryEntries), part[0].id);
		}
	}
	for (const part of batches([...new Set(deleted)]))
		await emit(config, 'product.deleted', part, part[0]);
}

async function sendOrderEvents(db: Db, config: HaqplusConfig, since: Date) {
	const rows = await db
		.select()
		.from(schema.orders)
		.where(and(gte(schema.orders.updatedAt, since), ne(schema.orders.status, 'incomplete')))
		.all();
	const fresh = rows.filter((row) => !alreadySent('order', row.id, row.updatedAt.getTime()));
	if (fresh.length === 0) return;

	const shaped = await shapeOrders(db, fresh);
	const created: typeof shaped = [];
	const updated: typeof shaped = [];
	fresh.forEach((row, index) => {
		const isNew = row.createdAt.getTime() >= since.getTime();
		// HaqPlus matches its own pushed orders by the id this response returns; announcing the
		// order before that response is stored would import it a second time.
		if (isNew && row.source === AI_ORDER_SOURCE) return;
		(isNew ? created : updated).push(shaped[index]);
	});
	for (const part of batches(created)) await emit(config, 'order.created', part, part[0].id);
	for (const part of batches(updated)) await emit(config, 'order.updated', part, part[0].id);
}

async function run(event: RequestEvent, scope: Scope, startedAt: number) {
	const db = getDb(event.platform);
	const config = await getHaqplusConfig(db);
	if (!isWebhookEnabled(config)) {
		drainDeletedProducts();
		return;
	}
	const since = new Date(startedAt - WINDOW_SLACK_MS);
	const baseUrl = config.storeUrl ?? event.url.origin;
	await sendProductEvents(db, config, scope, since, baseUrl);
	if (scope === 'orders') await sendOrderEvents(db, config, since);
}

/**
 * Entry point for hooks.server.ts. Returns immediately; the work is handed to
 * platform.ctx.waitUntil on Cloudflare and runs as a detached promise on Node.
 */
export function scheduleHaqplusEvents(event: RequestEvent, startedAt: number): void {
	const scope = scopeForRequest(event.request.method, event.url.pathname);
	if (!scope) return;
	const work = run(event, scope, startedAt).catch((err) =>
		console.warn('HaqPlus dispatch failed:', err?.message ?? err)
	);
	const platform = event.platform as
		{ ctx?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined;
	platform?.ctx?.waitUntil?.(work);
}
