/**
 * Products that were deleted for good. A deleted row leaves nothing to find by `updated_at`,
 * so ProductService reports the ids here and the dispatcher turns them into product.deleted
 * events after the request. Kept in its own import-free file so the service stays light.
 */
const MAX_QUEUED = 5000;
const pending = new Set<string>();

export function queueProductDeleted(ids: string[]): void {
	for (const id of ids) if (pending.size < MAX_QUEUED) pending.add(id);
}

export function drainDeletedProducts(): string[] {
	const ids = [...pending];
	pending.clear();
	return ids;
}
