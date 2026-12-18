import type { RequestHandler } from './$types';
import { jsonResponse } from '#lib/modules/haqplus/auth.server';
import { listCatalogPage } from '#lib/modules/haqplus/catalog.server';
import {
	authorizedContext,
	nextUrlBuilder,
	parseFeedQuery
} from '#lib/modules/haqplus/route-helpers.server';

/**
 * Paginated product catalog for HaqPlus (page style: ?page=&limit=&updated_since=).
 * Response: { products: [...], meta: { page, limit, total, has_more, next_url } }.
 */
export const GET: RequestHandler = async (event) => {
	const auth = await authorizedContext(event);
	if (auth.response) return auth.response;
	const parsed = parseFeedQuery(event.url);
	if (parsed.response) return parsed.response;

	try {
		const { products, meta } = await listCatalogPage(
			auth.context.db,
			parsed.query,
			auth.context.baseUrl,
			nextUrlBuilder(event.url)
		);
		return jsonResponse({ products, meta });
	} catch (err) {
		console.error('HaqPlus products feed failed:', err);
		return jsonResponse({ message: 'Could not load products' }, 500);
	}
};
