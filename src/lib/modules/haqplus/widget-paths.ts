/** Routes where the assistant must never appear: back office, payment and sign-in. */
const HIDDEN_PREFIXES = ['/admin', '/checkout', '/auth'];

export function isWidgetPath(pathname: string): boolean {
	return !HIDDEN_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
}
