import { env as dynamicPrivateEnv } from '$env/dynamic/private';
import { count, sql } from 'drizzle-orm';
import { ADMIN_MENU_LIST } from '#lib/constants/admin-permissions';
import { getDb } from '#lib/server/db/index';
import * as schema from '#lib/server/db/schema';
import { SettingsService } from '#lib/server/services/settings.service';

const ALL_MENU_IDS = ADMIN_MENU_LIST.map((m) => m.id);
const DEFAULT_HQ_API_ORIGIN = 'https://seedbd.shop';
const LICENSE_CACHE_TTL_MS = 5 * 60_000; // 5 minutes

// Compile-time detection: true ONLY in Test Dashboard (where /src/routes/admin/hq/+page.svelte exists)
export const IS_MOTHER_HQ =
	Object.keys(import.meta.glob('/src/routes/admin/hq/+page.svelte')).length > 0;
const HQ_SERVICE_MODULES = import.meta.glob('/src/lib/server/hq/hq.service.ts');

export interface DeveloperCreditConfig {
	enabled: boolean;
	prefixText: string;
	developerName: string;
	whatsappNumber: string;
	whatsappMessage: string;
}

export const DEFAULT_DEVELOPER_CREDIT_CONFIG: DeveloperCreditConfig = {
	enabled: true,
	prefixText: 'Developed by',
	developerName: 'Haq Plus IT',
	whatsappNumber: '01602867954',
	whatsappMessage: 'Hello Haq Plus IT, I want to build an e-commerce website.'
};

export interface StorePaidPlanOption {
	id: string;
	name: string;
	badge: string;
	monthlyPrice: number;
	description: string;
	allowedMenus: string[];
	maxProducts: number;
	maxLandingPages: number;
	featuresBullets: string[];
}

export interface StoreLicenseState {
	isMotherHq: boolean;
	managed: boolean;
	storeName: string;
	domain: string;
	planId: string;
	planName: string;
	monthlyFee: number;
	expiresAt: number | null;
	daysLeft: number;
	isExpired: boolean;
	lockMode: 'warning' | 'admin_lock' | 'full_suspend';
	allowedMenus: string[];
	hiddenMenus: string[];
	menuPrices: Record<string, number>;
	limits: {
		maxProducts: number;
		maxLandingPages: number;
		enablePixelCapi: boolean;
		enableAndroidBridge: boolean;
		showAiFeatures: boolean;
	};
	paidPlans: StorePaidPlanOption[];
	payment: {
		bkashNumber: string;
		nagadNumber: string;
		rocketNumber: string;
		supportWhatsapp: string;
		paymentInstructions: string;
	};
	developerCredit: DeveloperCreditConfig;
	broadcasts: Array<{
		id: string;
		type: string;
		title: string;
		content: string;
		videoUrl: string;
	}>;
}

const DEFAULT_UNLOCKED_STATE: StoreLicenseState = {
	isMotherHq: IS_MOTHER_HQ,
	managed: false,
	storeName: 'Store',
	domain: '',
	planId: 'enterprise',
	planName: IS_MOTHER_HQ ? 'Mother HQ Master' : 'Enterprise Plan',
	monthlyFee: 1290,
	expiresAt: null,
	daysLeft: 30,
	isExpired: false,
	lockMode: 'admin_lock',
	allowedMenus: ALL_MENU_IDS,
	hiddenMenus: [],
	menuPrices: {},
	limits: {
		maxProducts: 0,
		maxLandingPages: 0,
		enablePixelCapi: true,
		enableAndroidBridge: true,
		showAiFeatures: true
	},
	paidPlans: [],
	payment: {
		bkashNumber: '01602867954 (Personal / Send Money)',
		nagadNumber: '01602867954 (Personal / Send Money)',
		rocketNumber: '',
		supportWhatsapp: '01602867954',
		paymentInstructions: 'বিকাশ বা নগদে পেমেন্ট করে Transaction ID জমা দিন।'
	},
	developerCredit: { ...DEFAULT_DEVELOPER_CREDIT_CONFIG },
	broadcasts: []
};

let cachedLicense: { expiresAtMs: number; value: StoreLicenseState } | null = null;
let lastKnownGoodLicense: StoreLicenseState | null = null;
let lastTelemetrySentAtMs = 0;

function normalizeLogoUrl(rawLogo: string | undefined, domain: string): string {
	const trimmed = String(rawLogo || '').trim();
	if (!trimmed || trimmed === '/favicon.svg') return '';
	if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
	if (trimmed.startsWith('/') && domain) return `https://${domain}${trimmed}`;
	return '';
}

async function collectLightweightTelemetry(platform: any, domain: string): Promise<StoreTelemetryInput | undefined> {
	try {
		const db = getDb(platform);
		const dhakaOffsetMs = 6 * 60 * 60 * 1000;
		const dayMs = 24 * 60 * 60 * 1000;
		const todayStart = Math.floor((Date.now() + dhakaOffsetMs) / dayMs) * dayMs - dhakaOffsetMs;

		const [prodRows, orderRows, siteInfo] = await Promise.all([
			db.select({ cnt: count() }).from(schema.products).all().catch(() => [{ cnt: 0 }]),
			db
				.select({
					cnt: count(),
					todayCnt: sql<number>`coalesce(sum(case when ${schema.orders.createdAt} >= ${todayStart} then 1 else 0 end), 0)`
				})
				.from(schema.orders)
				.where(sql`coalesce(${schema.orders.isTrashed}, 0) = 0`)
				.all()
				.catch(() => [{ cnt: 0, todayCnt: 0 }]),
			SettingsService.getWebsiteInfo(db).catch(() => null)
		]);

		return {
			logoUrl: normalizeLogoUrl(siteInfo?.logoUrl, domain),
			productsCount: Number(prodRows[0]?.cnt) || 0,
			ordersCount: Number(orderRows[0]?.cnt) || 0,
			todayOrdersCount: Number(orderRows[0]?.todayCnt) || 0
		};
	} catch {
		return undefined;
	}
}

function resolveHqOrigin(platform?: any): string {
	const raw =
		platform?.env?.HQ_API_URL ||
		dynamicPrivateEnv?.HQ_API_URL ||
		(typeof process !== 'undefined' ? process.env?.HQ_API_URL : '') ||
		DEFAULT_HQ_API_ORIGIN;
	return String(raw).trim().replace(/\/+$/, '') || DEFAULT_HQ_API_ORIGIN;
}

function resolveLicenseKey(platform?: any): string {
	return String(
		platform?.env?.STORE_LICENSE_KEY ||
			dynamicPrivateEnv?.STORE_LICENSE_KEY ||
			(typeof process !== 'undefined' ? process.env?.STORE_LICENSE_KEY : '') ||
			''
	).trim();
}

function resolveStoreDomain(url: URL, platform?: any): string {
	const envOrigin = String(platform?.env?.ORIGIN || dynamicPrivateEnv?.ORIGIN || '').trim();
	const candidate =
		url.hostname && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1'
			? url.hostname
			: envOrigin || url.hostname;
	return candidate
		.toLowerCase()
		.replace(/^https?:\/\//, '')
		.replace(/\/.*$/, '')
		.replace(/:\d+$/, '')
		.replace(/^www\./, '');
}

export function clearStoreLicenseCache(): void {
	cachedLicense = null;
}

export interface StoreTelemetryInput {
	logoUrl?: string;
	productsCount?: number;
	ordersCount?: number;
	todayOrdersCount?: number;
}

export async function getStoreLicenseState(
	url: URL,
	platform?: any,
	forceRefresh = false,
	telemetry?: StoreTelemetryInput
): Promise<StoreLicenseState> {
	// Test Dashboard itself is the Mother HQ — zero network call, always unlocked
	if (IS_MOTHER_HQ) {
		const now = Date.now();
		if (!forceRefresh && cachedLicense && cachedLicense.expiresAtMs > now) {
			return cachedLicense.value;
		}
		let developerCredit = { ...DEFAULT_DEVELOPER_CREDIT_CONFIG };
		try {
			const loader = Object.values(HQ_SERVICE_MODULES)[0];
			if (loader) {
				const mod: any = await loader();
				if (mod?.HqService?.getDeveloperCredit) {
					developerCredit = await mod.HqService.getDeveloperCredit(getDb(platform));
				}
			}
		} catch {
			// keep default
		}
		const state: StoreLicenseState = {
			...DEFAULT_UNLOCKED_STATE,
			isMotherHq: true,
			developerCredit
		};
		cachedLicense = { expiresAtMs: now + 60_000, value: state };
		return state;
	}

	const now = Date.now();
	const wantsTelemetryPush = Boolean(telemetry) && now - lastTelemetrySentAtMs > 60_000;
	if (!forceRefresh && !wantsTelemetryPush && cachedLicense && cachedLicense.expiresAtMs > now) {
		return cachedLicense.value;
	}

	const hqOrigin = resolveHqOrigin(platform);
	const licenseKey = resolveLicenseKey(platform);
	const domain = resolveStoreDomain(url, platform);

	const effectiveTelemetry =
		telemetry ?? (now - lastTelemetrySentAtMs > 60_000 ? await collectLightweightTelemetry(platform, domain) : undefined);

	try {
		const params = new URLSearchParams();
		if (domain) params.set('domain', domain);
		if (licenseKey) params.set('key', licenseKey);
		const normalizedLogo = normalizeLogoUrl(effectiveTelemetry?.logoUrl, domain);
		if (normalizedLogo) {
			params.set('logo', normalizedLogo);
		}
		if (typeof effectiveTelemetry?.productsCount === 'number') {
			params.set('products', String(effectiveTelemetry.productsCount));
		}
		if (typeof effectiveTelemetry?.ordersCount === 'number') {
			params.set('orders', String(effectiveTelemetry.ordersCount));
		}
		if (typeof effectiveTelemetry?.todayOrdersCount === 'number') {
			params.set('todayOrders', String(effectiveTelemetry.todayOrdersCount));
		}

		const endpoint = `${hqOrigin}/api/hq/license?${params.toString()}`;
		const res = await fetch(endpoint, {
			headers: {
				Accept: 'application/json',
				'X-Store-Domain': domain,
				...(licenseKey ? { 'X-Store-License': licenseKey } : {})
			},
			signal: AbortSignal.timeout(2800)
		});

		if (!res.ok) {
			return lastKnownGoodLicense ?? DEFAULT_UNLOCKED_STATE;
		}

		if (effectiveTelemetry) {
			lastTelemetrySentAtMs = now;
		}

		const data = (await res.json()) as Record<string, any>;
		if (!data?.ok) {
			return lastKnownGoodLicense ?? DEFAULT_UNLOCKED_STATE;
		}

		const resolved: StoreLicenseState = data.managed
			? {
					isMotherHq: false,
					managed: true,
					storeName: String(data.storeName || domain),
					domain: String(data.domain || domain),
					planId: String(data.planId || 'business'),
					planName: String(data.planName || 'Business Plan'),
					monthlyFee: Number(data.monthlyFee) || 1290,
					expiresAt: Number(data.expiresAt) || null,
					daysLeft: Number(data.daysLeft) ?? 30,
					isExpired: Boolean(data.isExpired),
					lockMode: data.lockMode || 'admin_lock',
					allowedMenus: Array.isArray(data.allowedMenus) ? data.allowedMenus : ALL_MENU_IDS,
					hiddenMenus: Array.isArray(data.hiddenMenus) ? data.hiddenMenus : [],
					menuPrices:
						data.menuPrices && typeof data.menuPrices === 'object' && !Array.isArray(data.menuPrices)
							? data.menuPrices
							: {},
					limits: {
						maxProducts: Number(data.limits?.maxProducts) || 0,
						maxLandingPages: Number(data.limits?.maxLandingPages) || 0,
						enablePixelCapi: data.limits?.enablePixelCapi ?? true,
						enableAndroidBridge: data.limits?.enableAndroidBridge ?? true,
						showAiFeatures: data.limits?.showAiFeatures ?? true
					},
					paidPlans: Array.isArray(data.paidPlans) ? data.paidPlans : [],
					payment: data.payment || DEFAULT_UNLOCKED_STATE.payment,
					developerCredit:
						data.developerCredit && typeof data.developerCredit === 'object'
							? {
									enabled: data.developerCredit.enabled !== false,
									prefixText: String(
										data.developerCredit.prefixText ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.prefixText
									),
									developerName: String(
										data.developerCredit.developerName ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.developerName
									),
									whatsappNumber: String(
										data.developerCredit.whatsappNumber ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.whatsappNumber
									),
									whatsappMessage: String(
										data.developerCredit.whatsappMessage ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.whatsappMessage
									)
								}
							: { ...DEFAULT_DEVELOPER_CREDIT_CONFIG },
					broadcasts: Array.isArray(data.broadcasts) ? data.broadcasts : []
				}
			: {
					...DEFAULT_UNLOCKED_STATE,
					domain,
					paidPlans: Array.isArray(data.paidPlans) ? data.paidPlans : [],
					payment: data.payment || DEFAULT_UNLOCKED_STATE.payment,
					developerCredit:
						data.developerCredit && typeof data.developerCredit === 'object'
							? {
									enabled: data.developerCredit.enabled !== false,
									prefixText: String(
										data.developerCredit.prefixText ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.prefixText
									),
									developerName: String(
										data.developerCredit.developerName ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.developerName
									),
									whatsappNumber: String(
										data.developerCredit.whatsappNumber ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.whatsappNumber
									),
									whatsappMessage: String(
										data.developerCredit.whatsappMessage ?? DEFAULT_DEVELOPER_CREDIT_CONFIG.whatsappMessage
									)
								}
							: { ...DEFAULT_DEVELOPER_CREDIT_CONFIG },
					broadcasts: Array.isArray(data.broadcasts) ? data.broadcasts : []
				};

		cachedLicense = { expiresAtMs: now + LICENSE_CACHE_TTL_MS, value: resolved };
		lastKnownGoodLicense = resolved;
		return resolved;
	} catch {
		// Fail-open resilience: never take down a client store on a transient network timeout
		return lastKnownGoodLicense ?? DEFAULT_UNLOCKED_STATE;
	}
}

export async function submitRenewalToMotherHq(
	url: URL,
	platform: any,
	payload: Record<string, any>
): Promise<{ ok: boolean; message: string }> {
	const hqOrigin = resolveHqOrigin(platform);
	const licenseKey = resolveLicenseKey(platform);
	const domain = resolveStoreDomain(url, platform);

	try {
		const res = await fetch(`${hqOrigin}/api/hq/renew`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json',
				'X-Store-Domain': domain,
				...(licenseKey ? { 'X-Store-License': licenseKey } : {})
			},
			body: JSON.stringify({
				...payload,
				domain,
				licenseKey
			}),
			signal: AbortSignal.timeout(5000)
		});
		const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
		clearStoreLicenseCache();
		if (!res.ok || !json?.ok) {
			return { ok: false, message: json?.message || 'রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে।' };
		}
		return { ok: true, message: json.message || 'রিনিউয়াল রিকোয়েস্ট জমা হয়েছে!' };
	} catch {
		return { ok: false, message: 'হেডকোয়ার্টার সার্ভারের সাথে সংযোগ করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।' };
	}
}
