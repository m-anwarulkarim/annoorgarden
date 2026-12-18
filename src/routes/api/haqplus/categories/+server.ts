import type { RequestHandler } from './$types';
import { jsonResponse } from '#lib/modules/haqplus/auth.server';
import { listCategories } from '#lib/modules/haqplus/catalog.server';
import { authorizedContext } from '#lib/modules/haqplus/route-helpers.server';

/** Active categories with their parent id. HaqPlus reads this feed from a single page. */
export const GET: RequestHandler = async (event) => {
	const auth = await authorizedContext(event);
	if (auth.response) return auth.response;
	try {
		return jsonResponse({ categories: await listCategories(auth.context.db) });
	} catch (err) {
		console.error('HaqPlus categories feed failed:', err);
		return jsonResponse({ message: 'Could not load categories' }, 500);
	}
};
