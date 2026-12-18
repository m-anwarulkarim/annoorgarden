import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '#lib/server/db/schema';
import {
	shapeCategory,
	shapeProduct,
	type ShapeContext,
	type ShapedProduct,
	type SpecRow
} from './shape';

type Db = DrizzleD1Database<typeof schema>;

/** D1 allows 100 bound parameters per statement, so id lists are queried in chunks. */
const ID_CHUNK = 50;

export interface PageInfo {
	page: number;
	limit: number;
	total: number;
	has_more: boolean;
	next_url: string | null;
}

export function chunkIds<T>(ids: T[], size = ID_CHUNK): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < ids.length; i += size) out.push(ids.slice(i, i + size));
	return out;
}

export async function loadShapeContext(db: Db, baseUrl: string): Promise<ShapeContext> {
	const [categories, brands] = await Promise.all([
		db
			.select({
				id: schema.categories.id,
				name: schema.categories.name,
				parentId: schema.categories.parentId
			})
			.from(schema.categories)
			.all(),
		db.select({ id: schema.brands.id, name: schema.brands.name }).from(schema.brands).all()
	]);
	return {
		baseUrl,
		categoriesById: new Map(categories.map((c) => [c.id, c])),
		brandNamesById: new Map(brands.map((b) => [b.id, b.name]))
	};
}

/** Shapes full product rows (with variants and specs) into the feed/webhook representation. */
export async function shapeProducts(
	db: Db,
	rows: (typeof schema.products.$inferSelect)[],
	ctx: ShapeContext
): Promise<ShapedProduct[]> {
	if (rows.length === 0) return [];
	const ids = rows.map((row) => row.id);
	const variantsByProduct = new Map<string, (typeof schema.productVariants.$inferSelect)[]>();
	const specsByProduct = new Map<string, SpecRow[]>();

	for (const part of chunkIds(ids)) {
		const [variants, specs] = await Promise.all([
			db
				.select()
				.from(schema.productVariants)
				.where(inArray(schema.productVariants.productId, part))
				.orderBy(asc(schema.productVariants.createdAt), asc(schema.productVariants.id))
				.all(),
			db
				.select()
				.from(schema.productSpecs)
				.where(inArray(schema.productSpecs.productId, part))
				.orderBy(asc(schema.productSpecs.sortOrder))
				.all()
		]);
		for (const variant of variants) {
			variantsByProduct.set(variant.productId, [
				...(variantsByProduct.get(variant.productId) ?? []),
				variant
			]);
		}
		for (const spec of specs) {
			specsByProduct.set(spec.productId, [
				...(specsByProduct.get(spec.productId) ?? []),
				{ key: spec.key, value: spec.value }
			]);
		}
	}

	return rows.map((row) =>
		shapeProduct(row, variantsByProduct.get(row.id) ?? [], specsByProduct.get(row.id) ?? [], ctx)
	);
}

export async function getShapedProductsByIds(db: Db, ids: string[], ctx: ShapeContext) {
	const rows: (typeof schema.products.$inferSelect)[] = [];
	for (const part of chunkIds([...new Set(ids)])) {
		rows.push(
			...(await db.select().from(schema.products).where(inArray(schema.products.id, part)).all())
		);
	}
	return shapeProducts(db, rows, ctx);
}

export interface CatalogQuery {
	page: number;
	limit: number;
	updatedSince: Date | null;
}

/**
 * Published products only. Draft and archived products are left out of the feed, which is
 * how HaqPlus learns they are gone (a complete read deactivates what it no longer sees).
 * Ordered by creation time then id, which never changes, so page N is stable between calls.
 */
export async function listCatalogPage(
	db: Db,
	query: CatalogQuery,
	baseUrl: string,
	buildNextUrl: (page: number) => string
): Promise<{ products: ShapedProduct[]; meta: PageInfo }> {
	const where = and(
		eq(schema.products.status, 'published'),
		query.updatedSince ? gte(schema.products.updatedAt, query.updatedSince) : undefined
	);
	const offset = (query.page - 1) * query.limit;

	const [ctx, rows, countRow] = await Promise.all([
		loadShapeContext(db, baseUrl),
		db
			.select()
			.from(schema.products)
			.where(where)
			.orderBy(asc(schema.products.createdAt), asc(schema.products.id))
			.limit(query.limit)
			.offset(offset)
			.all(),
		db
			.select({ total: sql<number>`count(*)` })
			.from(schema.products)
			.where(where)
			.get()
	]);

	const total = Number(countRow?.total ?? 0);
	const hasMore = offset + rows.length < total;
	return {
		products: await shapeProducts(db, rows, ctx),
		meta: {
			page: query.page,
			limit: query.limit,
			total,
			has_more: hasMore,
			next_url: hasMore ? buildNextUrl(query.page + 1) : null
		}
	};
}

export async function listCategories(db: Db) {
	const rows = await db
		.select()
		.from(schema.categories)
		.where(eq(schema.categories.isActive, true))
		.orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name))
		.all();
	return rows.map(shapeCategory);
}
