# HaqPlus AI shopping assistant

HaqPlus AI is a chat assistant for the storefront. It reads this store's catalog, answers product,
price and stock questions, takes orders in chat and answers "where is my order?". This store
connects to it through the admin settings page and a small set of authenticated API endpoints.
Nothing runs until the owner turns it on, so shops that never open the page are unchanged.

## Turn it on (no .env needed)

1. Open **Admin > Settings > HaqPlus AI Assistant** (`/admin/settings/haqplus-ai`, the last card on the
   settings index). It follows the normal settings permission.
2. Fill in: **HaqPlus API URL** (ends in `/api/v1`), **Widget script URL** (`.../widget.js`),
   **Public key** (`pk_...`), and optionally **Store public base URL** (see Design).
3. Press **Generate secure token**. A 32-byte token is created and shown once. Copy it into the
   HaqPlus dashboard as the store auth token, with header `Authorization` and value `Bearer <token>`.
4. In HaqPlus enable the webhook, copy the signing secret (`whsec_...`, shown once) into
   **Webhook signing secret** here.
5. Switch **Assistant** on (and **Show widget on storefront** if wanted) and **Save**.
6. Press **Test connection**: it calls `{API URL}/access` and sends one signed, harmless
   `store.ping` event, then shows the result for each.

To turn it off, switch **Assistant** off and save. The API answers 404, no webhooks are sent and the
widget disappears (the settings cache is cleared on save; other isolates catch up within 60 s).

Settings live in the `store_settings` table, group `haqplus_ai`. Secrets are masked in the page and a
masked value on save means "keep the stored one".

## Connect from the HaqPlus dashboard

The settings page lists the exact URLs with copy buttons:

| Purpose           | Method and URL                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Products URL      | `GET {store}/api/haqplus/products` (pagination `page`, page param `page`, size param `limit`) |
| Categories URL    | `GET {store}/api/haqplus/categories`                                                          |
| validate_url      | `POST {store}/api/haqplus/orders/validate`                                                    |
| Orders URL (push) | `POST {store}/api/haqplus/orders`                                                             |
| orders_sync_url   | `GET {store}/api/haqplus/orders` (`orders_updated_since_param`: `updated_since`)              |

Products mapping (v2):

```json
{
	"items_path": "products",
	"id": "id",
	"name": "name",
	"price": "price",
	"currency": "currency",
	"default_currency": "BDT",
	"compare_at_price": "compare_at_price",
	"description": "description",
	"image_url": "image_url",
	"images": "images",
	"sku": "sku",
	"brand": "brand",
	"url": "url",
	"tags": "tags",
	"stock": "stock",
	"in_stock": "in_stock",
	"categories": "categories",
	"category_id": "id",
	"category_name": "name",
	"category_parent": "parent",
	"attributes": {
		"Model": "attributes.model",
		"Badge": "attributes.badge",
		"Highlights": "attributes.highlights",
		"Pre-order": "attributes.pre_order",
		"Pack unit": "attributes.unit",
		"Return policy": "attributes.return_policy"
	},
	"updated_at": "updated_at",
	"variants": {
		"path": "variants",
		"id": "id",
		"sku": "sku",
		"title": "title",
		"price": "price",
		"stock": "stock",
		"in_stock": "in_stock",
		"image_url": "image_url",
		"options": "options"
	},
	"category_feed": { "items_path": "categories", "id": "id", "name": "name", "parent": "parent" }
}
```

Orders mapping:

```json
{
	"items_path": "orders",
	"id": "id",
	"status": "status",
	"payment_status": "payment_status",
	"total": "total",
	"currency": "currency",
	"default_currency": "BDT",
	"created_at": "created_at",
	"updated_at": "updated_at",
	"customer_name": "customer.name",
	"customer_phone": "customer.phone",
	"customer_email": "customer.email",
	"shipping_address": "shipping_address.text",
	"tracking_number": "tracking_number",
	"tracking_url": "tracking_url",
	"items": {
		"path": "items",
		"product_id": "product_id",
		"name": "name",
		"quantity": "quantity",
		"unit_price": "unit_price",
		"variant_id": "variant_id",
		"variant_label": "variant_label"
	},
	"status_map": {
		"pending": "unfulfilled",
		"confirmed": "processing",
		"shipped": "shipped",
		"delivered": "delivered",
		"cancelled": "cancelled",
		"returned": "returned"
	},
	"payment_status_map": {
		"pending": "unpaid",
		"paid": "paid",
		"partial": "partially_paid",
		"refunded": "refunded"
	}
}
```

## Status vocabulary

The feed sends the store's own status text in `status` (legacy spellings folded: `dispatched` is
`shipped`, `paid` is `confirmed`, `refunded` is `cancelled`) plus `fulfillment_status` already in HaqPlus
names. Paste this as `status_map` (the settings page has a copy button):

| Store status                                                                      | HaqPlus fulfilment |
| --------------------------------------------------------------------------------- | ------------------ |
| pending, incomplete, pre_order, no_response, good_no_response, busy, hold, recall | unfulfilled        |
| confirmed, processing, printed, entry_done                                        | processing         |
| shipped                                                                           | shipped            |
| delivered, partial_delivered                                                      | delivered          |
| cancelled, missing (and any trashed order)                                        | cancelled          |
| pending_return, returned                                                          | returned           |

Payment status values: `pending` (unpaid) and `paid`. Abandoned checkouts (`incomplete`) are not sent.

## Endpoints (all need `Authorization: Bearer <token>`)

- Unconfigured or switched off: `404 {"message":"Not found"}`. Missing or wrong token: `401`.
  The token is compared in constant time.
- `GET /api/haqplus/products?page=&limit=&updated_since=` returns `{products, meta:{page,limit,total,has_more,next_url}}`.
  Pagination style: **page** (HaqPlus requests page 1, 2, ... until an empty page). Published products only;
  draft and archived ones are left out, so a complete HaqPlus sync deactivates them.
- `GET /api/haqplus/categories` returns `{categories:[{id,name,slug,parent,active}]}`.
- `POST /api/haqplus/orders/validate` follows the `validate_url` contract: `{ok, message?, items:[{product_id, variant_id?, unit_price, available_quantity?, in_stock}], shipping:{amount,label}, total}`.
  HaqPlus calls it at propose time (`Idempotency-Key: quote-<ref>`) and at confirm (`verify-<ref>`, body also
  carries `subtotal` and `shipping`). It is read-only: it creates no order and stores no key. `shipping` is the
  store's REAL delivery charge, computed by `OrderService.quoteDeliveryCharge` (the same code checkout uses:
  inside/outside Dhaka/sub-area charge, free-delivery threshold, product delivery settings); `total` is the
  current items subtotal plus that charge. HaqPlus sends no customer in this call, so an optional
  `customer:{address?, phone?, delivery_area?}` is read when present, otherwise the zone defaults to inside
  Dhaka (the checkout default) and the "free delivery on first order" offer is not evaluated.
- `POST /api/haqplus/orders` creates a real order. Header `Idempotency-Key` (falls back to `reference`).
  Success `201 {order_id, order_number, status, subtotal, delivery_charge, total, duplicate:false}`; the same key
  again returns `200` with the same order and `duplicate:true`. Price change, unavailable product or not enough
  stock is `409 {message}`; a bad phone or address is `422 {message}`; a request that races an identical one still
  in progress is `429` with `Retry-After` (HaqPlus treats it as temporary).
  The push may carry `subtotal`, `shipping:{amount}` and `total` (grand total). The store recomputes the delivery
  charge from the customer's address/zone and requires `shipping.amount` and `total` to equal items + its own
  charge; otherwise `409 {message, shipping:{amount,label}, total}` with the corrected numbers and no order. A push
  without `shipping` keeps the older contract (`total` = items total; the store adds its own delivery charge). The
  checkout `expectedTotal` guard is also passed, so a price change inside the order transaction is a `409` too.
  Idempotency is by the push key only; `quote-`/`verify-` keys of validate calls are never stored.
- `GET /api/haqplus/orders?page=&limit=&updated_since=` is the order feed (number, status, payment status,
  tracking number and URL, totals, timestamps, customer, address, items with product and variant ids).

## Webhooks to HaqPlus

When enabled with a signing secret, public key and API URL, the store posts signed events to
`{API URL}/webhooks/store/{public key}` (`X-HaqPlus-Timestamp`, `X-HaqPlus-Signature: sha256=hex(hmac(secret, "<ts>.<body>"))`,
`X-HaqPlus-Event-Id`): `product.upserted`, `product.deleted`, `inventory.updated`, `order.created`,
`order.updated` (and `store.ping` from the test button). Events use the same shaping code as the feeds,
so the saved mapping applies to both.

## Design

- **Config**: DB settings (`haqplus_ai` group) through the store's `makeSettingsPage`, read by one cached
  accessor (`getHaqplusConfig`, 60 s per-isolate cache from `#lib/server/cache`, cleared on save). The storefront
  layout and the CSP read that cache, so a page view costs no extra query.
- **Module**: `src/lib/modules/haqplus/` (config, auth, shape, catalog and order queries, order creation, webhook
  signing, dispatcher, widget component); routes under `src/routes/api/haqplus/**`; page under
  `src/routes/admin/settings/haqplus-ai/`.
- **No duplicated checkout logic**: order push re-verifies price and stock (including variant stock, which the
  storefront does not check), then calls `OrderService.createWebOrder`. The order is stored with source `HaqPlus AI`
  (no migration). Idempotency keys are rows in `store_settings` (group `haqplus_idem`) claimed with the unique
  index, so concurrent duplicates create one order.
- **Webhooks**: one dispatcher called from `hooks.server.ts` after a mutating admin/checkout/courier request,
  inside `waitUntil`. It finds what changed by `updated_at` (covering every admin edit, bulk action and checkout
  without touching them); deleted products are reported by two lines in `ProductService`. Failures are logged and
  never affect the request; timeout 5 s, 2 retries. AI orders are not announced as `order.created` (HaqPlus matches
  them by the id returned from the push).
- **Stock semantics**: `total_stock = 0` with `in_stock = 1` means stock is not tracked, so `stock` is `null`.
- **Delivery area** of an AI order is inferred from the address ("Dhaka" means inside Dhaka) unless the payload carries one.
- **Widget**: `HaqplusWidget.svelte` adds `widget.js` after hydration, never on `/admin`, `/checkout`, `/auth`.
  CSP gets only the configured widget and API origins.
- **Base URL**: product links and image URLs use the optional store base URL, else the request
  origin. The HaqPlus backend must be able to fetch images from it (for local Docker use `http://host.docker.internal:5173`).
