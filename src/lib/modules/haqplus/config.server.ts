import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from '#lib/server/db/schema';
import { cached } from '#lib/server/cache';
import { SettingsService } from '#lib/server/services/settings.service';

/**
 * HaqPlus AI configuration. It lives in the store's admin settings
 * (/admin/settings/haqplus-ai), stored in the database like every other setting.
 * Every feature switches on only when "enabled" is on AND its own fields are filled,
 * so a store that never opens the page behaves exactly as before.
 */

export const HAQPLUS_SETTINGS_GROUP = 'haqplus_ai';
const CACHE_KEY = 'haqplus-config';
const CACHE_TTL_MS = 60_000;
const MIN_TOKEN_LENGTH = 24;

type Db = DrizzleD1Database<typeof schema>;

/** Shape of the stored settings group, with the defaults the settings page starts from. */
export const HAQPLUS_DEFAULTS = {
	enabled: false,
	apiUrl: '',
	widgetUrl: '',
	publicKey: '',
	showWidget: false,
	enableLiveCall: false,
	apiToken: '',
	webhookSecret: '',
	tenantSecretKey: '',
	storeUrl: ''
};
export const HAQPLUS_SECRET_KEYS: (keyof typeof HAQPLUS_DEFAULTS & string)[] = [
	'apiToken',
	'webhookSecret',
	'tenantSecretKey'
];

export interface HaqplusConfig {
	enabled: boolean;
	/** Bearer token HaqPlus must send to /api/haqplus/*. Null disables the whole API. */
	apiToken: string | null;
	/** Webhook signing secret. Null disables outbound webhooks. */
	webhookSecret: string | null;
	tenantSecretKey: string | null;
	publicKey: string | null;
	/** HaqPlus API base including /api/v1, without a trailing slash. */
	apiUrl: string | null;
	widgetUrl: string | null;
	showWidget: boolean;
	enableLiveCall: boolean;
	/** Public base for product links and images. Null means "use the request origin". */
	storeUrl: string | null;
}

export interface HaqplusLiveCallConfig {
	publicKey: string;
	apiUrl: string;
}

export interface HaqplusWidgetConfig {
	publicKey: string;
	widgetUrl: string;
	/** The HaqPlus API origin, which is what widget.js expects in data-api-url. */
	apiOrigin: string;
}

/** Returns a clean http(s) URL or null. Anything else (javascript:, spaces, junk) is dropped. */
export function cleanUrl(raw: unknown): string | null {
	if (typeof raw !== 'string' || !raw.trim()) return null;
	try {
		const url = new URL(raw.trim());
		if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
		if (url.username || url.password) return null;
		return url.href.replace(/\/+$/, '');
	} catch {
		return null;
	}
}

function text(value: unknown): string {
	return typeof value === 'string' ? value.trim() : '';
}

function flag(value: unknown): boolean {
	return value === true || value === 'true';
}

/** Turns the raw stored settings into a validated config. Pure, so it is easy to test. */
export function normalizeConfig(raw: Record<string, unknown> | null | undefined): HaqplusConfig {
	const data = raw ?? {};
	const publicKey = text(data.publicKey);
	const token = text(data.apiToken);
	const secret = text(data.webhookSecret);
	const tenantSecret = text(data.tenantSecretKey);
	return {
		enabled: flag(data.enabled),
		apiToken: token.length >= MIN_TOKEN_LENGTH ? token : null,
		webhookSecret: secret || null,
		tenantSecretKey: tenantSecret || null,
		publicKey: /^pk_[A-Za-z0-9_-]+$/.test(publicKey) ? publicKey : null,
		apiUrl: cleanUrl(data.apiUrl),
		widgetUrl: cleanUrl(data.widgetUrl),
		showWidget: flag(data.showWidget),
		enableLiveCall: flag(data.enableLiveCall),
		storeUrl: cleanUrl(data.storeUrl)
	};
}

/**
 * The one accessor for HaqPlus settings. Cached per isolate, so the storefront layout and
 * the webhook hook do not add a database query to every request. Saving the settings page
 * clears the cache. A database failure reads as "not configured", never as an error.
 */
export async function getHaqplusConfig(db: Db): Promise<HaqplusConfig> {
	try {
		return await cached(CACHE_KEY, CACHE_TTL_MS, async () =>
			normalizeConfig(await SettingsService.getSettingsGroup(db, HAQPLUS_SETTINGS_GROUP))
		);
	} catch (err) {
		console.error('HaqPlus settings could not be read:', err);
		return normalizeConfig(null);
	}
}

export function isApiEnabled(config: HaqplusConfig): boolean {
	return config.enabled && config.apiToken !== null;
}

export function isWebhookEnabled(config: HaqplusConfig): boolean {
	return config.enabled && Boolean(config.webhookSecret && config.publicKey && config.apiUrl);
}

/** What the browser needs to load the widget. Never contains a secret. */
export function getWidgetConfig(config: HaqplusConfig): HaqplusWidgetConfig | null {
	if (!config.enabled || !config.showWidget) return null;
	if (!config.publicKey || !config.widgetUrl || !config.apiUrl) return null;
	return {
		publicKey: config.publicKey,
		widgetUrl: config.widgetUrl,
		apiOrigin: new URL(config.apiUrl).origin
	};
}

export function getLiveCallConfig(config: HaqplusConfig): HaqplusLiveCallConfig | null {
	if (!config.enabled || !config.enableLiveCall) return null;
	if (!config.publicKey || !config.apiUrl) return null;
	return {
		publicKey: config.publicKey,
		apiUrl: config.apiUrl
	};
}

export function isAdminLiveCallEnabled(config: HaqplusConfig): boolean {
	return Boolean(config.enabled && config.enableLiveCall && config.apiUrl && config.tenantSecretKey);
}

export function isMerchantAiEnabled(config: HaqplusConfig): boolean {
	return Boolean(config.enabled && config.apiUrl && config.tenantSecretKey);
}

export type AdminLiveCallStatus = 'ready' | 'needs_secret' | 'disabled';

export function getAdminLiveCallStatus(config: HaqplusConfig): AdminLiveCallStatus {
	if (!config.enabled || !config.enableLiveCall || !config.apiUrl) return 'disabled';
	return config.tenantSecretKey ? 'ready' : 'needs_secret';
}

/** Origins the page may load the widget script from and send widget requests to. */
export function getWidgetCspOrigins(
	config: HaqplusConfig
): { script: string; connect: string } | null {
	const widget = getWidgetConfig(config);
	if (!widget) return null;
	return { script: new URL(widget.widgetUrl).origin, connect: widget.apiOrigin };
}
