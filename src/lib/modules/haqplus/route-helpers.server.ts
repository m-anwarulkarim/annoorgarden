import type { RequestEvent } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index';
import { authorizeHaqplus, jsonResponse } from './auth.server';
import { getHaqplusConfig, type HaqplusConfig } from './config.server';
import { feedQuerySchema } from './schemas';

export interface FeedQuery {
	page: number;
	limit: number;
	updatedSince: Date | null;
}

export interface AuthorizedContext {
	db: ReturnType<typeof getDb>;
	config: HaqplusConfig;
	baseUrl: string;
}

/** Runs the token check; returns either a ready response (401/404/503) or the request context. */
export async function authorizedContext(
	event: RequestEvent
): Promise<
	{ response: Response; context?: undefined } | { context: AuthorizedContext; response?: undefined }
> {
	let db: ReturnType<typeof getDb>;
	let config: HaqplusConfig;
	try {
		db = getDb(event.platform);
		config = await getHaqplusConfig(db);
	} catch (err) {
		console.error('HaqPlus API: configuration unavailable:', err);
		return { response: jsonResponse({ message: 'Service unavailable' }, 503) };
	}
	const denied = await authorizeHaqplus(event.request, config);
	if (denied) return { response: denied };
	return { context: { db, config, baseUrl: config.storeUrl ?? event.url.origin } };
}

/** Parses page/limit/updated_since, or returns a 422 response. */
export function parseFeedQuery(
	url: URL
): { response: Response; query?: undefined } | { query: FeedQuery; response?: undefined } {
	const parsed = feedQuerySchema.safeParse(Object.fromEntries(url.searchParams));
	if (!parsed.success) {
		return {
			response: jsonResponse({ message: parsed.error.issues[0]?.message ?? 'Invalid query' }, 422)
		};
	}
	return {
		query: {
			page: parsed.data.page,
			limit: parsed.data.limit,
			updatedSince: parsed.data.updated_since
		}
	};
}

/** Builder for meta.next_url: the same URL with only `page` changed. */
export function nextUrlBuilder(url: URL) {
	return (page: number) => {
		const next = new URL(url);
		next.searchParams.set('page', String(page));
		return next.href;
	};
}
