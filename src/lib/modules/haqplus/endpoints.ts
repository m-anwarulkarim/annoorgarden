/** The store endpoints the owner pastes into the HaqPlus dashboard. */
export interface EndpointInfo {
	id: string;
	label: string;
	method: 'GET' | 'POST';
	url: string;
	hint: string;
}

export function buildEndpointList(baseUrl: string): EndpointInfo[] {
	const base = baseUrl.replace(/\/+$/, '');
	return [
		{
			id: 'products',
			label: 'Products feed',
			method: 'GET',
			url: `${base}/api/haqplus/products`,
			hint: 'Products URL. Pagination: page, page param "page", size param "limit".'
		},
		{
			id: 'categories',
			label: 'Categories feed',
			method: 'GET',
			url: `${base}/api/haqplus/categories`,
			hint: 'Categories URL (optional).'
		},
		{
			id: 'validate',
			label: 'Order validation',
			method: 'POST',
			url: `${base}/api/haqplus/orders/validate`,
			hint: 'validate_url: live price and stock check before an order is placed.'
		},
		{
			id: 'orders-push',
			label: 'Order push',
			method: 'POST',
			url: `${base}/api/haqplus/orders`,
			hint: 'Orders URL: creates the real store order.'
		},
		{
			id: 'orders-feed',
			label: 'Orders feed',
			method: 'GET',
			url: `${base}/api/haqplus/orders`,
			hint: 'orders_sync_url, with updated_since param "updated_since".'
		}
	];
}
