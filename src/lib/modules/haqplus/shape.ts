import type { Product, ProductVariant, Category } from '#lib/server/db/schema';
import { getCourierTrackingUrl } from '#lib/utils/courier';
import { canonicalStatus, fulfillmentFor } from './status';

/**
 * Pure shaping functions. The products/orders feeds AND the webhooks use these same
 * functions, so HaqPlus (which applies one saved mapping to both) always sees one shape.
 */

export const STORE_CURRENCY = 'BDT';
const MAX_DESCRIPTION_CHARS = 2000;
const MAX_TAGS = 20;

export interface ShapeContext {
	/** Public base such as https://shop.example.com (no trailing slash). */
	baseUrl: string;
	categoriesById: Map<string, Pick<Category, 'id' | 'name' | 'parentId'>>;
	brandNamesById: Map<string, string>;
}

export interface SpecRow {
	key: string;
	value: string;
}

export interface ShapedCategory {
	id: string;
	name: string;
	parent: string | null;
}

export interface ShapedVariant {
	id: string;
	sku: string;
	title: string;
	options: Record<string, string>;
	/** Null means "same as the product price". */
	price: number | null;
	stock: number | null;
	in_stock: boolean;
	image_url: string | null;
}

export interface ShapedProduct {
	id: string;
	name: string;
	slug: string;
	description: string;
	price: number;
	compare_at_price: number | null;
	currency: string;
	image_url: string | null;
	images: string[];
	categories: ShapedCategory[];
	brand: string | null;
	sku: string | null;
	tags: string[];
	attributes: {
		model: string | null;
		badge: string | null;
		highlights: string[];
		pre_order: string | null;
		unit: string | null;
		return_policy: string | null;
	};
	/** Null means the store does not track stock for this product. */
	stock: number | null;
	in_stock: boolean;
	pre_order: boolean;
	variants: ShapedVariant[];
	url: string;
	updated_at: string;
	active: boolean;
}

/** Makes a stored path absolute so HaqPlus can fetch it. Returns null for empty/invalid input. */
export function absoluteUrl(value: string | null | undefined, baseUrl: string): string | null {
	const raw = (value ?? '').trim();
	if (!raw) return null;
	if (/^https?:\/\//i.test(raw)) return raw;
	if (raw.startsWith('//')) return `https:${raw}`;
	if (raw.startsWith('/')) return `${baseUrl}${raw}`;
	if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return null; // data:, javascript:, ...
	return `${baseUrl}/${raw}`;
}

const HTML_ENTITIES: Record<string, string> = {
	'&nbsp;': ' ',
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#39;': "'"
};

/** The admin editor stores rich text. HaqPlus wants plain text. */
export function htmlToText(html: string | null | undefined): string {
	if (!html) return '';
	return html
		.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<\/(p|div|li|h[1-6]|tr)>|<br\s*\/?>/gi, '\n')
		.replace(/<[^>]*>/g, ' ')
		.replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => HTML_ENTITIES[m] ?? m)
		.replace(/[ \t\f\v]+/g, ' ')
		.replace(/\s*\n\s*/g, '\n')
		.trim();
}

function parseJsonArray(raw: string | null | undefined): string[] {
	if (!raw) return [];
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
	} catch {
		return [];
	}
}

function toIso(value: Date | number | null | undefined): string {
	const date = value instanceof Date ? value : new Date(value ?? 0);
	return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

/** Category, sub-category and child-category of a product as a parent-linked list. */
export function shapeCategories(product: Product, ctx: ShapeContext): ShapedCategory[] {
	const ids = [product.categoryId, product.subCategoryId, product.childCategoryId].filter(
		(id): id is string => Boolean(id)
	);
	const out: ShapedCategory[] = [];
	const seen = new Set<string>();
	for (const id of ids) {
		const category = ctx.categoriesById.get(id);
		if (!category || seen.has(id)) continue;
		seen.add(id);
		out.push({ id: category.id, name: category.name, parent: category.parentId ?? null });
	}
	if (out.length === 0 && product.category) {
		out.push({ id: product.category, name: product.category, parent: null });
	}
	return out;
}

/**
 * Stock semantics of this store: total_stock = 0 with in_stock = 1 means "not tracked".
 * A tracked product (total_stock > 0, or marked out of stock) reports its real count.
 */
export function isStockTracked(product: Pick<Product, 'totalStock' | 'inStock'>): boolean {
	return product.totalStock > 0 || !product.inStock;
}

export function shapeVariant(
	variant: ProductVariant,
	product: Product,
	ctx: ShapeContext
): ShapedVariant {
	const tracked = isStockTracked(product);
	const options: Record<string, string> = {};
	if (variant.size) options.size = variant.size;
	if (variant.color) options.color = variant.color;
	if (Object.keys(options).length === 0 && variant.name) options.option = variant.name;
	return {
		id: variant.id,
		sku: variant.sku,
		title: variant.name,
		options,
		price: variant.price ?? null,
		stock: tracked ? variant.stock : null,
		in_stock: tracked
			? variant.stock > 0 && (product.inStock || product.isPreOrder)
			: product.inStock,
		image_url: absoluteUrl(variant.image, ctx.baseUrl)
	};
}

export function shapeProduct(
	product: Product,
	variants: ProductVariant[],
	specs: SpecRow[],
	ctx: ShapeContext
): ShapedProduct {
	const compare = Math.max(product.regularPrice ?? 0, product.originalPrice ?? 0);
	const tracked = isStockTracked(product);
	const imageList = [product.image, product.featuredImage, ...parseJsonArray(product.galleryImages)]
		.map((value) => absoluteUrl(value, ctx.baseUrl))
		.filter((value): value is string => value !== null);
	const images = [...new Set(imageList)];
	const description = htmlToText(product.description) || product.tagline || '';

	return {
		id: product.id,
		name: product.name,
		slug: product.slug,
		description: description.slice(0, MAX_DESCRIPTION_CHARS),
		price: product.price,
		compare_at_price: compare > product.price ? compare : null,
		currency: STORE_CURRENCY,
		image_url: images[0] ?? null,
		images,
		categories: shapeCategories(product, ctx),
		brand: product.brandId ? (ctx.brandNamesById.get(product.brandId) ?? null) : null,
		sku: product.sku || null,
		tags: (product.seoKeywords ?? '')
			.split(',')
			.map((tag) => tag.trim())
			.filter(Boolean)
			.slice(0, MAX_TAGS),
		attributes: {
			model: product.model || null,
			badge: product.badge || null,
			highlights: specs.map((spec) => `${spec.key}: ${spec.value}`),
			pre_order: product.isPreOrder ? 'Yes' : null,
			unit: product.bundleUnitLabel || null,
			return_policy: htmlToText(product.returnPolicy).slice(0, 300) || null
		},
		stock: tracked ? product.totalStock : null,
		in_stock: product.inStock || product.isPreOrder,
		pre_order: product.isPreOrder,
		variants: variants.map((variant) => shapeVariant(variant, product, ctx)),
		url: `${ctx.baseUrl}/products/${encodeURIComponent(product.slug)}`,
		updated_at: toIso(product.updatedAt),
		active: product.status === 'published'
	};
}

export function shapeCategory(category: Category) {
	return {
		id: category.id,
		name: category.name,
		slug: category.slug,
		parent: category.parentId ?? null,
		active: category.isActive
	};
}

// ---------------------------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------------------------

export interface OrderRow {
	id: string;
	orderNumber: string | null;
	customerName: string;
	customerEmail: string;
	customerPhone: string | null;
	shippingAddress: string;
	deliveryArea: string | null;
	subtotal: number | null;
	deliveryCharge: number;
	discountAmount: number;
	total: number;
	paymentMethod: string;
	paymentStatus: string;
	status: string;
	courierProvider: string | null;
	trackingCode: string | null;
	consignmentId: string | null;
	courierStatus: string | null;
	source: string | null;
	isTrashed: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface OrderItemRow {
	productId: string | null;
	variantId: string | null;
	productName: string;
	variantName: string | null;
	unitPrice: number;
	quantity: number;
}

/** Order number without the leading #, the id HaqPlus stores and the customer knows. */
export function publicOrderNumber(order: Pick<OrderRow, 'id' | 'orderNumber'>): string {
	return (order.orderNumber || order.id).replace(/^#/, '');
}

export function shapeOrder(order: OrderRow, items: OrderItemRow[]) {
	// A trashed order is gone for the shop, so HaqPlus is told it was cancelled.
	const status = order.isTrashed ? 'cancelled' : canonicalStatus(order.status);
	const trackingNumber = order.trackingCode || order.consignmentId || null;
	const email = order.customerEmail?.includes('@') ? order.customerEmail : null;
	return {
		id: publicOrderNumber(order),
		order_number: publicOrderNumber(order),
		status,
		fulfillment_status: fulfillmentFor(status, order.isTrashed),
		payment_status: order.paymentStatus,
		payment_method: order.paymentMethod,
		courier: order.courierProvider || null,
		courier_status: order.courierStatus || null,
		tracking_number: trackingNumber,
		tracking_url: trackingNumber
			? getCourierTrackingUrl(
					order.courierProvider ?? '',
					trackingNumber,
					order.consignmentId ?? undefined
				) || null
			: null,
		subtotal: order.subtotal ?? 0,
		delivery_charge: order.deliveryCharge,
		discount: order.discountAmount,
		total: order.total,
		currency: STORE_CURRENCY,
		source: order.source || null,
		created_at: toIso(order.createdAt),
		updated_at: toIso(order.updatedAt),
		customer: { name: order.customerName, phone: order.customerPhone || null, email },
		shipping_address: {
			text: order.shippingAddress,
			area: order.deliveryArea || null
		},
		items: items.map((item) => ({
			product_id: item.productId,
			variant_id: item.variantId,
			name: item.productName,
			variant_label: item.variantName,
			quantity: item.quantity,
			unit_price: item.unitPrice
		}))
	};
}

export type ShapedOrder = ReturnType<typeof shapeOrder>;
