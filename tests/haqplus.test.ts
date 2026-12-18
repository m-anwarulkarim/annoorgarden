// HaqPlus AI integration: config, auth, shaping, feeds, order creation, webhooks.
// Same harness as logic.test.ts: real code on in-memory SQLite behind a D1 shim.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from '../src/lib/server/db/schema';
import { clearCache } from '../src/lib/server/cache';
import {
	normalizeConfig,
	getHaqplusConfig,
	isApiEnabled,
	isWebhookEnabled,
	getWidgetConfig,
	getWidgetCspOrigins
} from '../src/lib/modules/haqplus/config.server';
import { authorizeHaqplus, safeEqual } from '../src/lib/modules/haqplus/auth.server';
import { signWebhook, buildWebhookRequest } from '../src/lib/modules/haqplus/webhook.server';
import { absoluteUrl, htmlToText } from '../src/lib/modules/haqplus/shape';
import { fulfillmentFor } from '../src/lib/modules/haqplus/status';
import { isWidgetPath } from '../src/lib/modules/haqplus/widget-paths';
import {
	scopeForRequest,
	scheduleHaqplusEvents,
	inventoryEntries
} from '../src/lib/modules/haqplus/dispatcher.server';
import { inferDeliveryArea } from '../src/lib/modules/haqplus/order-create.server';
import { GET as productsGet } from '../src/routes/api/haqplus/products/+server';
import { GET as categoriesGet } from '../src/routes/api/haqplus/categories/+server';
import { POST as validatePost } from '../src/routes/api/haqplus/orders/validate/+server';
import { GET as ordersGet, POST as ordersPost } from '../src/routes/api/haqplus/orders/+server';
import {
	load as settingsLoad,
	actions as settingsActions
} from '../src/routes/admin/settings/haqplus-ai/+page.server';
import { ProductService } from '../src/lib/server/services/product.service';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys = ON');
for (const stmt of fs.readFileSync(process.env.TEST_SCHEMA_SQL!, 'utf8').split(/;\s*$/m)) {
	const clean = stmt.replace(/^--.*$/gm, '').trim();
	if (clean) sqlite.exec(clean);
}

function statement(query: string, params: any[] = []): any {
	const norm = (v: any) => (v === undefined ? null : v);
	const __meta = { __q: query, __p: params };
	return {
		...__meta,
		bind: (...values: any[]) => statement(query, values),
		all: async () => ({
			results: sqlite.prepare(query).all(...params.map(norm)),
			success: true,
			meta: {}
		}),
		run: async () => {
			if (/returning/i.test(query)) {
				return { results: sqlite.prepare(query).all(...params.map(norm)), success: true, meta: {} };
			}
			const r = sqlite.prepare(query).run(...params.map(norm));
			return { results: [], success: true, meta: { changes: Number(r.changes) } };
		},
		first: async () => sqlite.prepare(query).get(...params.map(norm)) ?? null,
		raw: async () => {
			const s: any = sqlite.prepare(query);
			s.setReturnArrays(true);
			return s.all(...params.map(norm));
		}
	};
}
const d1: any = {
	prepare: (q: string) => statement(q),
	batch: async (stmts: any[]) => {
		sqlite.exec('BEGIN');
		try {
			const out = [];
			for (const s of stmts) {
				try {
					out.push(await s.run());
				} catch (err) {
					console.error('BATCHFAIL', s.__q, JSON.stringify(s.__p));
					throw err;
				}
			}
			sqlite.exec('COMMIT');
			return out;
		} catch (e) {
			sqlite.exec('ROLLBACK');
			throw e;
		}
	}
};
const db: any = drizzle(d1, { schema });
const platform: any = { env: { DB: d1 }, ctx: { waitUntil() {} } };
const exec = (q: string, ...a: any[]) => sqlite.prepare(q).run(...a);
const now = Date.now();
const TOKEN = 'tok_' + crypto.randomBytes(24).toString('hex');
const SECRET = 'whsec_' + crypto.randomBytes(16).toString('hex');

function saveSettings(values: Record<string, string>) {
	for (const [key, value] of Object.entries(values)) {
		exec(
			`INSERT INTO store_settings (id,"group",key,value,updated_at) VALUES (?, 'haqplus_ai', ?, ?, ?) ON CONFLICT("group",key) DO UPDATE SET value=excluded.value`,
			`hp-${key}`,
			key,
			value,
			now
		);
	}
	clearCache();
}

exec(
	`INSERT INTO store_settings (id,"group",key,value,updated_at) VALUES ('pay1','payment','enable_cod','true',?)`,
	now
);
exec(
	`INSERT INTO categories (id,name,slug,parent_id,is_active,sort_order,created_at,updated_at) VALUES ('c-seed','Seeds','seeds',NULL,1,0,?,?)`,
	now,
	now
);
exec(
	`INSERT INTO categories (id,name,slug,parent_id,is_active,sort_order,created_at,updated_at) VALUES ('c-chili','Chili','chili','c-seed',1,0,?,?)`,
	now,
	now
);
exec(
	`INSERT INTO brands (id,name,slug,created_at,updated_at) VALUES ('b1','AB Seed','ab-seed',?,?)`,
	now,
	now
);
const product = (id: string, extra = '') =>
	exec(
		`INSERT INTO products (id,name,slug,price,regular_price,original_price,image,gallery_images,description,status,in_stock,total_stock,category_id,sub_category_id,brand_id,seo_keywords,created_at,updated_at) VALUES ('${id}','Prod ${id}','prod-${id}',100,150,150,'/images/${id}.webp','["https://cdn.test/${id}-2.jpg"]','<p>Nice &amp; <b>good</b></p>','published',1,10,'c-seed','c-chili','b1','a, b',${now + Number(id.slice(1))},${now}) ${extra}`
	);
product('p1');
product('p2');
exec(`UPDATE products SET total_stock=0 WHERE id='p2'`); // untracked
exec(
	`INSERT INTO products (id,name,slug,price,original_price,image,description,status,in_stock,total_stock,created_at,updated_at) VALUES ('p3','Draft','draft',5,5,'/x.png','d','draft',1,0,?,?)`,
	now,
	now
);
exec(
	`INSERT INTO products (id,name,slug,price,original_price,image,description,status,in_stock,total_stock,created_at,updated_at) VALUES ('p4','Variants','variants',200,200,'/x.png','d','published',1,6,?,?)`,
	now + 4,
	now
);
exec(
	`INSERT INTO product_variants (id,product_id,sku,name,size,color,price,stock,created_at) VALUES ('v-m','p4','V-M','M Red','M','Red',250,4,?)`,
	now
);
exec(
	`INSERT INTO product_variants (id,product_id,sku,name,size,color,price,stock,created_at) VALUES ('v-l','p4','V-L','L Red','L','Red',NULL,0,?)`,
	now + 1
);

let passed = 0;
const failures: string[] = [];
async function test(name: string, fn: () => Promise<void> | void) {
	try {
		await fn();
		passed++;
		console.log('PASS', name);
	} catch (e: any) {
		failures.push(name);
		console.log('FAIL', name, '::', String(e?.message || e).slice(0, 400));
	}
}

const authed = (url: string, init: RequestInit = {}) =>
	new Request(url, {
		...init,
		headers: {
			authorization: `Bearer ${TOKEN}`,
			'content-type': 'application/json',
			...(init.headers as any)
		}
	});
const call = async (handler: any, req: Request) => {
	const res: Response = await handler({ request: req, url: new URL(req.url), platform });
	return { status: res.status, body: (await res.json()) as any, headers: res.headers };
};

await test('config: nothing set means inert', () => {
	const c = normalizeConfig({});
	assert.equal(isApiEnabled(c), false);
	assert.equal(isWebhookEnabled(c), false);
	assert.equal(getWidgetConfig(c), null);
	assert.equal(getWidgetCspOrigins(c), null);
});

await test('config: enabled flag gates everything and bad values are dropped', () => {
	const values = {
		apiToken: TOKEN,
		webhookSecret: SECRET,
		publicKey: 'pk_abc',
		apiUrl: 'http://localhost:8001/api/v1/',
		widgetUrl: 'http://localhost:30001/widget.js',
		showWidget: true
	};
	assert.equal(isApiEnabled(normalizeConfig({ ...values, enabled: false })), false);
	const on = normalizeConfig({ ...values, enabled: true });
	assert.equal(isApiEnabled(on), true);
	assert.equal(on.apiUrl, 'http://localhost:8001/api/v1');
	assert.deepEqual(getWidgetCspOrigins(on), {
		script: 'http://localhost:30001',
		connect: 'http://localhost:8001'
	});
	assert.equal(normalizeConfig({ enabled: true, apiToken: 'short' }).apiToken, null);
	assert.equal(normalizeConfig({ enabled: true, apiUrl: 'javascript:alert(1)' }).apiUrl, null);
	assert.equal(normalizeConfig({ enabled: true, publicKey: 'bad key;' }).publicKey, null);
	assert.equal(
		getWidgetConfig(normalizeConfig({ ...values, enabled: true, showWidget: false })),
		null
	);
});

await test('config: accessor reads the database, caches, and sees changes after the cache is cleared', async () => {
	clearCache();
	assert.equal((await getHaqplusConfig(db)).enabled, false);
	saveSettings({
		enabled: 'true',
		apiToken: TOKEN,
		webhookSecret: SECRET,
		publicKey: 'pk_test1',
		apiUrl: 'http://localhost:8001/api/v1',
		widgetUrl: 'http://localhost:30001/widget.js',
		showWidget: 'true'
	});
	assert.equal((await getHaqplusConfig(db)).enabled, true);
	exec(`UPDATE store_settings SET value='false' WHERE "group"='haqplus_ai' AND key='enabled'`);
	assert.equal((await getHaqplusConfig(db)).enabled, true, 'served from cache');
	clearCache();
	assert.equal((await getHaqplusConfig(db)).enabled, false);
	exec(`UPDATE store_settings SET value='true' WHERE "group"='haqplus_ai' AND key='enabled'`);
	clearCache();
});

await test('auth: 404 when disabled, 401 for missing or wrong token, ok for the right one', async () => {
	const off = normalizeConfig({});
	assert.equal(
		(await authorizeHaqplus(authed('http://s.test/api/haqplus/products'), off))!.status,
		404
	);
	const on = await getHaqplusConfig(db);
	assert.equal((await authorizeHaqplus(new Request('http://s.test/x'), on))!.status, 401);
	assert.equal(
		(await authorizeHaqplus(
			new Request('http://s.test/x', { headers: { authorization: 'Bearer nope' } }),
			on
		))!.status,
		401
	);
	assert.equal(await authorizeHaqplus(authed('http://s.test/x'), on), null);
	assert.equal(await safeEqual('abc', 'abc'), true);
	assert.equal(await safeEqual('abc', 'abd'), false);
	assert.equal(await safeEqual('abc', 'abcd'), false);
});

await test('webhook: signature is sha256 hex of "<ts>.<raw body>" and the envelope matches the guide', async () => {
	const body = '{"event":"inventory.updated","data":{"id":"p-7","stock":3}}';
	const expected =
		'sha256=' + crypto.createHmac('sha256', SECRET).update(`1700000000.${body}`).digest('hex');
	assert.equal(await signWebhook(SECRET, '1700000000', body), expected);
	const req = await buildWebhookRequest(
		{ apiUrl: 'http://localhost:8001/api/v1', publicKey: 'pk_x', webhookSecret: SECRET },
		'product.deleted',
		['p1'],
		'evt-1',
		1700000000
	);
	assert.equal(req.url, 'http://localhost:8001/api/v1/webhooks/store/pk_x');
	assert.deepEqual(JSON.parse(req.body), {
		event: 'product.deleted',
		event_id: 'evt-1',
		data: ['p1']
	});
	assert.equal(req.headers['x-haqplus-timestamp'], '1700000000');
	assert.equal(req.headers['x-haqplus-event-id'], 'evt-1');
	assert.equal(
		req.headers['x-haqplus-signature'],
		await signWebhook(SECRET, '1700000000', req.body)
	);
});

await test('shape helpers: absolute urls, html to text, status mapping, widget paths, delivery area', () => {
	assert.equal(absoluteUrl('/a.png', 'https://s.test'), 'https://s.test/a.png');
	assert.equal(absoluteUrl('https://c.test/a.png', 'https://s.test'), 'https://c.test/a.png');
	assert.equal(absoluteUrl('javascript:alert(1)', 'https://s.test'), null);
	assert.equal(htmlToText('<p>Hi &amp; <b>there</b></p><script>x()</script>'), 'Hi & there');
	assert.equal(fulfillmentFor('confirmed'), 'processing');
	assert.equal(fulfillmentFor('dispatched'), 'shipped');
	assert.equal(fulfillmentFor('pending', true), 'cancelled');
	for (const p of ['/admin', '/admin/x', '/checkout', '/auth/login'])
		assert.equal(isWidgetPath(p), false, p);
	for (const p of ['/', '/products/a', '/checkouts-info', '/administrator'])
		assert.equal(isWidgetPath(p), true, p);
	assert.equal(inferDeliveryArea('House 1, Dhaka'), 'inside_dhaka');
	assert.equal(inferDeliveryArea('Rajshahi'), 'outside_dhaka');
	assert.equal(inferDeliveryArea('Rajshahi', 'sub_area'), 'sub_area');
});

await test('products feed: published only, paginated, real shape', async () => {
	const unauth = await call(productsGet, new Request('http://s.test/api/haqplus/products'));
	assert.equal(unauth.status, 401);
	const res = await call(productsGet, authed('http://s.test/api/haqplus/products?limit=2&page=1'));
	assert.equal(res.status, 200);
	assert.equal(res.body.meta.total, 3);
	assert.equal(res.body.meta.has_more, true);
	assert.match(res.body.meta.next_url, /page=2/);
	assert.equal(res.body.products.length, 2);
	const p1 = res.body.products.find((p: any) => p.id === 'p1');
	assert.equal(p1.price, 100);
	assert.equal(p1.compare_at_price, 150);
	assert.equal(p1.image_url, 'http://s.test/images/p1.webp');
	assert.deepEqual(p1.images, ['http://s.test/images/p1.webp', 'https://cdn.test/p1-2.jpg']);
	assert.deepEqual(
		p1.categories.map((c: any) => [c.id, c.parent]),
		[
			['c-seed', null],
			['c-chili', 'c-seed']
		]
	);
	assert.equal(p1.brand, 'AB Seed');
	assert.deepEqual(p1.tags, ['a', 'b']);
	assert.equal(p1.description, 'Nice & good');
	assert.equal(p1.stock, 10);
	assert.equal(p1.url, 'http://s.test/products/prod-p1');
	const page2 = await call(
		productsGet,
		authed('http://s.test/api/haqplus/products?limit=2&page=2')
	);
	assert.equal(page2.body.products.length, 1);
	assert.equal(page2.body.meta.has_more, false);
	const all = [...res.body.products, ...page2.body.products];
	assert.equal(
		all.some((p: any) => p.id === 'p3'),
		false,
		'draft hidden'
	);
	const untracked = all.find((p: any) => p.id === 'p2');
	assert.equal(untracked.stock, null);
	assert.equal(untracked.in_stock, true);
	const withVariants = all.find((p: any) => p.id === 'p4');
	assert.deepEqual(
		withVariants.variants.map((v: any) => [v.id, v.price, v.stock, v.in_stock, v.options.size]),
		[
			['v-m', 250, 4, true, 'M'],
			['v-l', null, 0, false, 'L']
		]
	);
	assert.equal(
		(await call(productsGet, authed('http://s.test/api/haqplus/products?page=0'))).status,
		422
	);
	const future = await call(
		productsGet,
		authed(
			`http://s.test/api/haqplus/products?updated_since=${new Date(now + 60000).toISOString()}`
		)
	);
	assert.equal(future.body.meta.total, 0);
});

await test('categories feed returns the tree with parents', async () => {
	const res = await call(categoriesGet, authed('http://s.test/api/haqplus/categories'));
	assert.deepEqual(res.body.categories.map((c: any) => [c.id, c.parent]).sort(), [
		['c-chili', 'c-seed'],
		['c-seed', null]
	]);
});

const line = (extra: Record<string, unknown> = {}) => ({
	product_id: 'p1',
	quantity: 1,
	unit_price: '100.00',
	name: 'Prod p1',
	...extra
});

await test('validate: ok, price change, out of stock, variant stock, unknown product', async () => {
	const post = (items: any[]) =>
		call(
			validatePost,
			authed('http://s.test/api/haqplus/orders/validate', {
				method: 'POST',
				body: JSON.stringify({ reference: 'r', items, total: '1' })
			})
		);
	assert.equal((await post([line()])).body.ok, true);
	const price = await post([line({ unit_price: '90.00' })]);
	assert.equal(price.body.ok, false);
	assert.equal(price.body.items[0].unit_price, '100.00');
	assert.match(price.body.message, /price/i);
	const qty = await post([line({ quantity: 11 })]);
	assert.equal(qty.body.ok, false);
	assert.equal(qty.body.items[0].available_quantity, 10);
	const variantStock = await post([
		{ product_id: 'p4', variant_id: 'v-l', quantity: 1, unit_price: '200.00' }
	]);
	assert.equal(variantStock.body.ok, false);
	assert.equal(
		(await post([{ product_id: 'p4', variant_id: 'v-m', quantity: 1, unit_price: '250.00' }])).body
			.ok,
		true
	);
	assert.equal((await post([line({ product_id: 'nope' })])).body.ok, false);
	assert.equal((await post([line({ product_id: 'p3' })])).body.ok, false, 'draft is unavailable');
	assert.equal(
		(await call(validatePost, authed('http://s.test/x', { method: 'POST', body: '{}' }))).status,
		422
	);
});

const customer = { name: 'Rahim Uddin', phone: '01712345678', address: 'House 1, Road 2, Dhaka' };
const push = (body: any, key: string) =>
	call(
		ordersPost,
		authed('http://s.test/api/haqplus/orders', {
			method: 'POST',
			headers: { 'idempotency-key': key },
			body: JSON.stringify(body)
		})
	);
const orderCount = () => (sqlite.prepare('select count(*) c from orders').get() as any).c as number;
const stockOf = (id: string) =>
	(sqlite.prepare('select total_stock t from products where id=?').get(id) as any).t as number;

await test('order push: creates a real order through checkout rules and marks the source', async () => {
	const before = orderCount();
	const res = await push(
		{
			reference: 'ref-1',
			customer,
			items: [line({ quantity: 2 })],
			total: '200.00',
			currency: 'BDT'
		},
		'key-1'
	);
	assert.equal(res.status, 201, JSON.stringify(res.body));
	assert.ok(res.body.order_id);
	assert.equal(res.body.duplicate, false);
	assert.equal(orderCount(), before + 1);
	const row = sqlite
		.prepare('select * from orders where order_number=?')
		.get(res.body.order_id) as any;
	assert.equal(row.source, 'HaqPlus AI');
	assert.equal(row.status, 'pending');
	assert.equal(row.subtotal, 200);
	assert.equal(row.total, res.body.total);
	assert.equal(row.customer_phone, '01712345678');
	assert.equal(stockOf('p1'), 8, 'stock decremented by the shared order code');
	const item = sqlite.prepare('select * from order_items where order_id=?').get(row.id) as any;
	assert.equal(item.product_id, 'p1');
	assert.equal(item.unit_price, 100);
	assert.equal(item.quantity, 2);
});

await test('order push: the same Idempotency-Key returns the same order and creates nothing', async () => {
	const body = { reference: 'ref-2', customer, items: [line()], total: '100.00' };
	const first = await push(body, 'key-2');
	const before = orderCount();
	const stock = stockOf('p1');
	const again = await push(body, 'key-2');
	assert.equal(again.status, 200);
	assert.equal(again.body.order_id, first.body.order_id);
	assert.equal(again.body.duplicate, true);
	assert.equal(orderCount(), before);
	assert.equal(stockOf('p1'), stock);
});

await test('order push: simultaneous requests with one key create exactly one order', async () => {
	const before = orderCount();
	const body = { reference: 'ref-3', customer, items: [line()], total: '100.00' };
	const results = await Promise.all([
		push(body, 'key-3'),
		push(body, 'key-3'),
		push(body, 'key-3')
	]);
	assert.equal(orderCount(), before + 1);
	const ids = new Set(
		results.filter((r) => r.status === 200 || r.status === 201).map((r) => r.body.order_id)
	);
	assert.equal(ids.size, 1);
	for (const r of results) assert.ok([200, 201, 429].includes(r.status), String(r.status));
});

await test('order push: price change, out of stock, bad phone and wrong total are 4xx with a message and create nothing', async () => {
	const before = orderCount();
	const stock = stockOf('p1');
	const cases: [any, string][] = [
		[{ reference: 'a', customer, items: [line({ unit_price: '80.00' })], total: '80.00' }, 'k-a'],
		[{ reference: 'b', customer, items: [line({ quantity: 99 })], total: '9900.00' }, 'k-b'],
		[
			{ reference: 'c', customer: { ...customer, phone: '123' }, items: [line()], total: '100.00' },
			'k-c'
		],
		[{ reference: 'd', customer, items: [line()], total: '999.00' }, 'k-d'],
		[{ reference: 'e', customer, items: [line({ product_id: 'p3' })], total: '100.00' }, 'k-e']
	];
	for (const [body, key] of cases) {
		const res = await push(body, key);
		assert.ok(
			res.status >= 400 && res.status < 500 && res.status !== 429,
			`${key} -> ${res.status}`
		);
		assert.equal(typeof res.body.message, 'string');
	}
	assert.equal(orderCount(), before);
	assert.equal(stockOf('p1'), stock);
	// A rejected key can be retried after the problem is fixed.
	const fixed = await push({ reference: 'a', customer, items: [line()], total: '100.00' }, 'k-a');
	assert.equal(fixed.status, 201);
});

const quote = (body: Record<string, unknown>, key = 'quote-r') =>
	call(
		validatePost,
		authed('http://s.test/api/haqplus/orders/validate', {
			method: 'POST',
			headers: { 'idempotency-key': key },
			body: JSON.stringify({ reference: 'r', items: [line()], total: '100.00', ...body })
		})
	);
const idemRows = () =>
	(
		sqlite
			.prepare(`select count(*) c from store_settings where "group"='haqplus_idem'`)
			.get() as any
	).c as number;

await test('validate: returns the store delivery charge and grand total, and stores nothing', async () => {
	const before = { orders: orderCount(), idem: idemRows(), stock: stockOf('p1') };
	const quoted = await quote({});
	assert.equal(quoted.body.ok, true);
	assert.deepEqual(quoted.body.shipping, { amount: '60.00', label: 'Delivery (Inside Dhaka)' });
	assert.equal(quoted.body.total, '160.00');
	const outside = await quote({ customer: { address: 'Rangpur Sadar' } }, 'verify-r');
	assert.deepEqual(outside.body.shipping, { amount: '120.00', label: 'Delivery (Outside Dhaka)' });
	assert.equal(outside.body.total, '220.00');
	const area = await quote({ customer: { delivery_area: 'sub_area' } });
	assert.equal(area.body.shipping.amount, '100.00');
	// The confirm-time call also carries subtotal and shipping; it is accepted and still read-only.
	const verify = await quote(
		{ subtotal: '100.00', shipping: { amount: '60.00' }, total: '160.00' },
		'verify-r'
	);
	assert.equal(verify.body.ok, true);
	assert.equal(verify.body.total, '160.00');
	assert.deepEqual(
		{ orders: orderCount(), idem: idemRows(), stock: stockOf('p1') },
		before,
		'quote and verify calls create no order, key or stock change'
	);
});

await test('validate: delivery follows the store settings, free-delivery threshold and a price change', async () => {
	exec(
		`INSERT INTO store_settings (id,"group",key,value,updated_at) VALUES ('d1','delivery','inside_dhaka_charge','80',?), ('d2','delivery','enable_free_delivery','true',?), ('d3','delivery','free_shipping_threshold','500',?)`,
		now,
		now,
		now
	);
	clearCache();
	try {
		const small = await quote({});
		assert.equal(small.body.shipping.amount, '80.00');
		assert.equal(small.body.total, '180.00');
		const big = await quote({ items: [line({ quantity: 6 })], total: '600.00' });
		assert.equal(big.body.shipping.amount, '0.00', 'free delivery over the threshold');
		assert.equal(big.body.shipping.label, 'Free delivery');
		assert.equal(big.body.total, '600.00');
		const changed = await quote({ items: [line({ unit_price: '90.00' })] });
		assert.equal(changed.body.ok, false);
		assert.equal(changed.body.total, '180.00', 'the total uses the CURRENT price');
	} finally {
		exec(`DELETE FROM store_settings WHERE "group"='delivery'`);
		clearCache();
	}
});

await test('order push with delivery: accepts the grand total and stores the store delivery charge', async () => {
	const res = await push(
		{
			reference: 'ref-ship',
			customer,
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '60.00' },
			total: '160.00'
		},
		'key-ship'
	);
	assert.equal(res.status, 201, JSON.stringify(res.body));
	assert.equal(res.body.delivery_charge, 60);
	assert.equal(res.body.total, 160);
	const row = sqlite
		.prepare('select * from orders where order_number=?')
		.get(res.body.order_id) as any;
	assert.equal(row.delivery_charge, 60);
	assert.equal(row.total, 160);
	// The same key returns the same order even though the body is only compared by key.
	const again = await push(
		{
			reference: 'ref-ship',
			customer,
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '60.00' },
			total: '160.00'
		},
		'key-ship'
	);
	assert.equal(again.status, 200);
	assert.equal(again.body.order_id, res.body.order_id);
});

await test('order push with delivery: a wrong delivery charge or total is a 409 with the corrected numbers', async () => {
	const before = orderCount();
	const stock = stockOf('p1');
	const wrongShipping = await push(
		{
			reference: 'w1',
			customer,
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '0.00' },
			total: '100.00'
		},
		'k-w1'
	);
	assert.equal(wrongShipping.status, 409);
	assert.equal(wrongShipping.body.shipping.amount, '60.00');
	assert.equal(wrongShipping.body.total, '160.00');
	assert.match(wrongShipping.body.message, /delivery/i);
	// Quoted for inside Dhaka, but the customer is outside Dhaka.
	const outside = await push(
		{
			reference: 'w2',
			customer: { ...customer, address: 'Rangpur Sadar' },
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '60.00' },
			total: '160.00'
		},
		'k-w2'
	);
	assert.equal(outside.status, 409);
	assert.equal(outside.body.shipping.amount, '120.00');
	assert.equal(outside.body.total, '220.00');
	// Right delivery, wrong grand total.
	const wrongTotal = await push(
		{
			reference: 'w3',
			customer,
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '60.00' },
			total: '150.00'
		},
		'k-w3'
	);
	assert.equal(wrongTotal.status, 409);
	assert.equal(wrongTotal.body.total, '160.00');
	assert.equal(orderCount(), before);
	assert.equal(stockOf('p1'), stock);
	const corrected = await push(
		{
			reference: 'w2',
			customer: { ...customer, address: 'Rangpur Sadar' },
			items: [line()],
			subtotal: '100.00',
			shipping: { amount: '120.00' },
			total: '220.00'
		},
		'k-w2'
	);
	assert.equal(corrected.status, 201, 'a rejected key can be retried with the corrected total');
	assert.equal(corrected.body.delivery_charge, 120);
});

await test('order push: requires the token', async () => {
	const res = await call(
		ordersPost,
		new Request('http://s.test/api/haqplus/orders', { method: 'POST', body: '{}' })
	);
	assert.equal(res.status, 401);
});

await test('orders feed: real orders only, with items, tracking and status vocabulary', async () => {
	exec(
		`INSERT INTO orders (id,order_number,customer_name,customer_email,customer_phone,shipping_address,total,items,status,tracking_code,courier_provider,created_at,updated_at) VALUES ('inc','999','X','01711111111','01711111111','addr',10,'[]','incomplete',NULL,NULL,?,?)`,
		now,
		now
	);
	exec(
		`UPDATE orders SET status='shipped', tracking_code='TRK1', courier_provider='Steadfast', payment_status='paid' WHERE order_number=(select order_number from orders where source='HaqPlus AI' order by created_at limit 1)`
	);
	const res = await call(ordersGet, authed('http://s.test/api/haqplus/orders?limit=100'));
	assert.equal(res.status, 200);
	assert.equal(
		res.body.orders.some((o: any) => o.id === '999'),
		false
	);
	const shipped = res.body.orders.find((o: any) => o.status === 'shipped');
	assert.equal(shipped.fulfillment_status, 'shipped');
	assert.equal(shipped.tracking_number, 'TRK1');
	assert.match(shipped.tracking_url, /steadfast/);
	assert.equal(shipped.payment_status, 'paid');
	assert.equal(shipped.items[0].product_id, 'p1');
	assert.equal(shipped.customer.phone, '01712345678');
	assert.equal(res.body.meta.total, res.body.orders.length);
});

await test('dispatcher: scope rules and inventory entries', () => {
	assert.equal(scopeForRequest('GET', '/admin/products'), null);
	assert.equal(scopeForRequest('POST', '/admin/products/new'), 'products');
	assert.equal(scopeForRequest('POST', '/checkout'), 'orders');
	assert.equal(scopeForRequest('POST', '/admin/orders/list'), 'orders');
	assert.equal(scopeForRequest('POST', '/auth/login'), null);
	const entries = inventoryEntries({
		id: 'p',
		price: 5,
		in_stock: true,
		stock: null,
		variants: [{ id: 'v', price: null, stock: 2, in_stock: true }]
	} as any);
	assert.deepEqual(entries, [
		{ id: 'p', price: 5, in_stock: true },
		{ id: 'p', variant_id: 'v', in_stock: true, stock: 2 }
	]);
});

await test('dispatcher: a product edit sends one correctly signed product.upserted, orders send order events, delete sends product.deleted', async () => {
	const sent: { url: string; headers: any; body: any }[] = [];
	const realFetch = globalThis.fetch;
	globalThis.fetch = (async (url: any, init: any) => {
		sent.push({ url: String(url), headers: init.headers, body: init.body });
		return new Response('{"status":"processed"}', { status: 200 });
	}) as any;
	try {
		const waits: Promise<unknown>[] = [];
		const evt = (method: string, path: string) =>
			({
				request: new Request('http://s.test' + path, { method }),
				url: new URL('http://s.test' + path),
				platform: { ...platform, ctx: { waitUntil: (p: Promise<unknown>) => waits.push(p) } }
			}) as any;

		const started = Date.now();
		exec(`UPDATE products SET price=111, updated_at=? WHERE id='p1'`, Date.now());
		scheduleHaqplusEvents(evt('POST', '/admin/products/edit/p1'), started);
		await Promise.all(waits.splice(0));
		const upsert = sent.find((s) => JSON.parse(s.body).event === 'product.upserted')!;
		assert.ok(upsert, 'product.upserted sent');
		assert.equal(upsert.url, 'http://localhost:8001/api/v1/webhooks/store/pk_test1');
		const envelope = JSON.parse(upsert.body);
		assert.equal(envelope.data[0].price, 111);
		const ts = upsert.headers['x-haqplus-timestamp'];
		assert.equal(
			upsert.headers['x-haqplus-signature'],
			'sha256=' + crypto.createHmac('sha256', SECRET).update(`${ts}.${upsert.body}`).digest('hex')
		);
		assert.equal(envelope.event_id, upsert.headers['x-haqplus-event-id']);

		// the same change is not announced twice
		sent.length = 0;
		scheduleHaqplusEvents(evt('POST', '/admin/products/edit/p1'), started);
		await Promise.all(waits.splice(0));
		assert.equal(sent.length, 0);

		// an order status change from the admin
		sent.length = 0;
		const started2 = Date.now();
		exec(`UPDATE orders SET created_at=created_at-3600000 WHERE source='HaqPlus AI'`);
		exec(
			`UPDATE orders SET status='delivered', updated_at=? WHERE source='HaqPlus AI' AND order_number=(select order_number from orders where source='HaqPlus AI' order by created_at limit 1)`,
			Date.now()
		);
		scheduleHaqplusEvents(evt('POST', '/admin/orders/list'), started2);
		await Promise.all(waits.splice(0));
		const updated = sent.map((s) => JSON.parse(s.body)).find((b) => b.event === 'order.updated');
		assert.ok(updated, 'order.updated sent');
		assert.equal(updated.data[0].status, 'delivered');
		assert.equal(updated.data[0].fulfillment_status, 'delivered');

		// deleting a product (through the real service) is reported
		sent.length = 0;
		const started3 = Date.now();
		await ProductService.deleteProduct(db, 'p2');
		scheduleHaqplusEvents(evt('POST', '/admin/products'), started3);
		await Promise.all(waits.splice(0));
		const deleted = sent.map((s) => JSON.parse(s.body)).find((b) => b.event === 'product.deleted');
		assert.deepEqual(deleted.data, ['p2']);

		// a failing HaqPlus never breaks the caller
		globalThis.fetch = (async () => {
			throw new Error('down');
		}) as any;
		exec(`UPDATE products SET price=222, updated_at=? WHERE id='p1'`, Date.now());
		scheduleHaqplusEvents(evt('POST', '/admin/products/edit/p1'), Date.now() - 1000);
		await Promise.all(waits.splice(0));
	} finally {
		globalThis.fetch = realFetch;
	}
});

await test('dispatcher: does nothing and calls nobody when the assistant is disabled', async () => {
	const realFetch = globalThis.fetch;
	let calls = 0;
	globalThis.fetch = (async () => {
		calls++;
		return new Response('{}');
	}) as any;
	try {
		exec(`UPDATE store_settings SET value='false' WHERE "group"='haqplus_ai' AND key='enabled'`);
		clearCache();
		const waits: Promise<unknown>[] = [];
		const started = Date.now();
		exec(`UPDATE products SET price=333, updated_at=? WHERE id='p1'`, Date.now());
		scheduleHaqplusEvents(
			{
				request: new Request('http://s.test/admin/products', { method: 'POST' }),
				url: new URL('http://s.test/admin/products'),
				platform: { ...platform, ctx: { waitUntil: (p: Promise<unknown>) => waits.push(p) } }
			} as any,
			started
		);
		await Promise.all(waits);
		assert.equal(calls, 0);
		const res = await call(productsGet, authed('http://s.test/api/haqplus/products'));
		assert.equal(res.status, 404, 'API looks absent while disabled');
	} finally {
		globalThis.fetch = realFetch;
	}
});

await test('settings page: generates a 32-byte token, masks secrets on load, saves without leaking', async () => {
	const generated: any = await (settingsActions as any).generateToken({ platform });
	assert.equal(generated.success, true);
	assert.match(generated.generatedToken, /^[0-9a-f]{64}$/);
	const readStored = () =>
		(
			sqlite
				.prepare(`select value v from store_settings where "group"='haqplus_ai' and key='apiToken'`)
				.get() as any
		).v;
	assert.equal(readStored(), generated.generatedToken);
	const loaded: any = await (settingsLoad as any)({
		platform,
		url: new URL('http://s.test/admin/settings/haqplus-ai')
	});
	assert.equal(loaded.settings.apiToken, '••••••••');
	assert.equal(loaded.settings.webhookSecret, '••••••••');
	assert.equal(JSON.stringify(loaded).includes(generated.generatedToken), false);
	assert.equal(loaded.endpoints.length, 5);
	const fd = new FormData();
	fd.append(
		'settings',
		JSON.stringify({
			enabled: true,
			apiToken: '••••••••',
			webhookSecret: '',
			publicKey: 'pk_test1'
		})
	);
	await (settingsActions as any).save({
		request: new Request('http://s.test/x', { method: 'POST', body: fd }),
		platform
	});
	assert.equal(readStored(), generated.generatedToken, 'masked value keeps the stored secret');
	assert.equal((await getHaqplusConfig(db)).apiToken, generated.generatedToken);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
	console.log('Failed:', failures.join(' | '));
	process.exitCode = 1;
}
