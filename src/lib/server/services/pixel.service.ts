import { eq, and } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import { runInBackground } from '#lib/server/background';

export type TrackingMode = 'native_direct' | 'capi_only' | 'disabled';
export type CatalogMatchKey = 'id' | 'sku';
export type ContentType = 'product' | 'product_group';

export interface MetaPixelSettings {
	trackingMode: TrackingMode;
	pixelId: string;
	backupPixelId?: string;
	capiToken: string;
	testEventCode?: string;
	testModeEnabledAt?: string | null;
	defaultCurrency: string;
	catalogMatchKey: CatalogMatchKey;
	contentType: ContentType;
	events: {
		pageView: boolean;
		viewContent: boolean;
		addToCart: boolean;
		initiateCheckout: boolean;
		purchase: boolean;
	};
	advancedMatching: {
		enabled: boolean;
		matchPhone: boolean;
		matchEmail: boolean;
		matchName: boolean;
		matchCity: boolean;
	};
	enableCollaborativeAds: boolean;
	partnerSegmentId?: string;
	updatedAt?: string | number;
}

export const DEFAULT_PIXEL_SETTINGS: MetaPixelSettings = {
	// Tracking is disabled by default — user must configure from Dashboard > Settings > Facebook Pixel
	trackingMode: 'disabled',
	pixelId: '',
	backupPixelId: '',
	capiToken: '',
	testEventCode: '',
	testModeEnabledAt: null,
	defaultCurrency: 'BDT',
	catalogMatchKey: 'id',
	contentType: 'product',
	events: {
		pageView: true,
		viewContent: true,
		addToCart: true,
		initiateCheckout: true,
		purchase: true
	},
	advancedMatching: {
		enabled: true,
		matchPhone: true,
		matchEmail: true,
		matchName: true,
		matchCity: true
	},
	enableCollaborativeAds: false,
	partnerSegmentId: ''
};

const GRAPH_API_VERSION = 'v23.0';

export const TEST_MODE_TTL_MS = 24 * 60 * 60 * 1000;

export function isTestModeActive(
	s: Pick<MetaPixelSettings, 'testEventCode' | 'testModeEnabledAt'>,
	now = Date.now()
): boolean {
	if (!s.testEventCode?.trim() || !s.testModeEnabledAt) return false;
	const startedAt = Date.parse(s.testModeEnabledAt);
	return Number.isFinite(startedAt) && now - startedAt < TEST_MODE_TTL_MS;
}

export class PixelService {
	/**
	 * SHA-256 hasher for Advanced Matching customer privacy compliance
	 */
	static async hashValue(val?: string | null): Promise<string | undefined> {
		if (!val) return undefined;
		const clean = val.trim().toLowerCase();
		if (!clean) return undefined;

		const encoder = new TextEncoder();
		const data = encoder.encode(clean);
		const hashBuffer = await crypto.subtle.digest('SHA-256', data);
		const hashArray = Array.from(new Uint8Array(hashBuffer));
		return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
	}

	/**
	 * Normalizes Bangladeshi and international phone numbers into E.164 digits format
	 */
	static normalizePhone(phone?: string | null): string | undefined {
		if (!phone) return undefined;
		let digits = phone.replace(/\D/g, '');
		if (digits.startsWith('01') && digits.length === 11) {
			digits = '88' + digits;
		}
		return digits || undefined;
	}

	/**
	 * Meta expects city as lowercase letters only (no spaces or punctuation). Returns undefined when unknown
	 * so we never send a wrong value.
	 */
	static normalizeCity(city?: string | null): string | undefined {
		const clean = (city || '').toLowerCase().replace(/[^\p{L}]/gu, '');
		return clean || undefined;
	}

	/**
	 * Retrieves Meta Pixel Settings from D1 store_settings table
	 */
	static async getSettings(db: DrizzleD1Database<typeof schema>): Promise<MetaPixelSettings> {
		try {
			const row = await db
				.select()
				.from(schema.storeSettings)
				.where(and(eq(schema.storeSettings.group, 'tracking'), eq(schema.storeSettings.key, 'facebook_pixel')))
				.get();

			if (!row || !row.value) {
				return DEFAULT_PIXEL_SETTINGS;
			}

			const parsed = JSON.parse(row.value);
			return {
				...DEFAULT_PIXEL_SETTINGS,
				...parsed,
				events: {
					...DEFAULT_PIXEL_SETTINGS.events,
					...(parsed.events || {})
				},
				advancedMatching: {
					...DEFAULT_PIXEL_SETTINGS.advancedMatching,
					...(parsed.advancedMatching || {})
				}
			};
		} catch (err) {
			console.error('Failed to load facebook_pixel settings:', err);
			return DEFAULT_PIXEL_SETTINGS;
		}
	}

	/**
	 * Saves Meta Pixel Settings to D1 store_settings table
	 */
	static async saveSettings(
		db: DrizzleD1Database<typeof schema>,
		settings: MetaPixelSettings
	): Promise<boolean> {
		try {
			const jsonStr = JSON.stringify({
				...settings,
				updatedAt: new Date().toISOString()
			});

			const existing = await db
				.select()
				.from(schema.storeSettings)
				.where(and(eq(schema.storeSettings.group, 'tracking'), eq(schema.storeSettings.key, 'facebook_pixel')))
				.get();

			if (existing) {
				await db
					.update(schema.storeSettings)
					.set({
						value: jsonStr,
						updatedAt: new Date()
					})
					.where(eq(schema.storeSettings.id, existing.id));
			} else {
				await db.insert(schema.storeSettings).values({
					id: crypto.randomUUID(),
					group: 'tracking',
					key: 'facebook_pixel',
					value: jsonStr,
					updatedAt: new Date()
				});
			}

			return true;
		} catch (err) {
			console.error('Failed to save facebook_pixel settings:', err);
			return false;
		}
	}

	/**
	 * Inspects if Google Tag Manager (GTM) Container ID is configured in D1
	 */
	static async getGtmStatus(db: DrizzleD1Database<typeof schema>): Promise<{
		isGtmConfigured: boolean;
		gtmId?: string;
	}> {
		try {
			const row = await db
				.select()
				.from(schema.storeSettings)
				.where(and(eq(schema.storeSettings.group, 'tracking'), eq(schema.storeSettings.key, 'gtm')))
				.get();

			if (row && row.value) {
				try {
					const parsed = JSON.parse(row.value);
					if (parsed?.gtmId || parsed?.containerId) {
						return { isGtmConfigured: true, gtmId: parsed.gtmId || parsed.containerId };
					}
				} catch {
					if (row.value.trim().startsWith('GTM-')) {
						return { isGtmConfigured: true, gtmId: row.value.trim() };
					}
				}
			}
			return { isGtmConfigured: false };
		} catch {
			return { isGtmConfigured: false };
		}
	}

	/**
	 * Tests Meta Conversions API (CAPI) connectivity by sending a test event to Graph API
	 */
	static async testCapiConnection(
		pixelId: string,
		capiToken: string,
		testEventCode?: string
	): Promise<{ success: boolean; message: string; details?: any }> {
		if (!pixelId || !capiToken) {
			return {
				success: false,
				message: 'Pixel ID এবং CAPI Access Token উভয়ই প্রদান করা আবশ্যক।'
			};
		}

		const cleanPixelId = pixelId.trim();
		const cleanToken = capiToken.trim();

		// Construct test payload compliant with Meta Conversions API specifications
		const testPayload: Record<string, any> = {
			data: [
				{
					event_name: 'TestEvent',
					event_time: Math.floor(Date.now() / 1000),
					action_source: 'website',
					event_source_url: 'https://test-store.local/admin/settings/facebook-pixel',
					event_id: `TEST-${Date.now()}`,
					user_data: {
						client_user_agent: 'Meta CAPI Verification Probe / 2.0',
						em: [await this.hashValue('test.customer@example.com')],
						ph: [await this.hashValue('8801700000000')]
					},
					custom_data: {
						currency: 'BDT',
						value: 100
					}
				}
			]
		};

		if (testEventCode && testEventCode.trim()) {
			testPayload.test_event_code = testEventCode.trim();
		}

		try {
			const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${cleanPixelId}/events?access_token=${encodeURIComponent(cleanToken)}`;
			const response = await fetch(endpoint, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(testPayload)
			});

			const resData = (await response.json()) as any;

			if (response.ok && (resData?.events_received || resData?.fbtrace_id)) {
				return {
					success: true,
					message: testEventCode
						? `CAPI সংযোগ সফল! Meta Events Manager > Test Events ট্যাবে ইভেন্ট পুশ হয়েছে (Trace ID: ${resData.fbtrace_id || 'OK'})।`
						: `CAPI অ্যাক্সেস টোকেন বৈধ এবং মেটা সার্ভারের সাথে সফলভাবে সংযুক্ত (Trace ID: ${resData.fbtrace_id || 'OK'})।`,
					details: resData
				};
			} else {
				const errMsg = resData?.error?.message || response.statusText || 'Unknown Meta API error';
				return {
					success: false,
					message: `মেটা এপিআই ত্রুটি: ${errMsg}`,
					details: resData
				};
			}
		} catch (err: any) {
			return {
				success: false,
				message: `কানেকশন টেস্ট ব্যর্থ: ${err?.message || 'নেটওয়ার্ক সংযোগে সমস্যা'}`
			};
		}
	}

	private static isEventEnabled(settings: MetaPixelSettings, eventName: string): boolean {
		const map: Record<string, keyof MetaPixelSettings['events']> = {
			PageView: 'pageView',
			ViewContent: 'viewContent',
			AddToCart: 'addToCart',
			InitiateCheckout: 'initiateCheckout',
			Purchase: 'purchase'
		};
		const key = map[eventName];
		return key ? settings.events[key] !== false : false;
	}

	private static async postEvents(settings: MetaPixelSettings, events: Record<string, any>[]) {
		const payload: Record<string, any> = { data: events };
		if (isTestModeActive(settings)) {
			payload.test_event_code = settings.testEventCode!.trim();
		}
		const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${settings.pixelId.trim()}/events?access_token=${encodeURIComponent(settings.capiToken.trim())}`;
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});
		const resData = (await response.json()) as any;
		if (response.ok && (resData?.events_received || resData?.fbtrace_id)) {
			return { success: true, message: `CAPI event pushed (Trace: ${resData.fbtrace_id})` };
		}
		console.warn('Meta CAPI warning:', resData?.error?.message || response.statusText);
		return { success: false, message: resData?.error?.message as string | undefined };
	}

	/**
	 * Server-side mirror of a browser event (ViewContent, AddToCart, InitiateCheckout).
	 * Uses the browser's event_id so Meta deduplicates the pair into one event.
	 */
	static async sendCAPIEvent(
		db: DrizzleD1Database<typeof schema>,
		event: {
			eventName: string;
			eventId: string;
			customData: Record<string, any>;
			eventSourceUrl: string;
			ipAddress?: string;
			userAgent?: string;
			fbp?: string;
			fbc?: string;
		}
	): Promise<{ success: boolean; message?: string; skipped?: boolean }> {
		try {
			const settings = await this.getSettings(db);
			if (settings.trackingMode === 'disabled' || !this.isEventEnabled(settings, event.eventName)) {
				return { success: true, skipped: true };
			}
			if (!settings.pixelId || !settings.capiToken) {
				return { success: false, skipped: true, message: 'Pixel ID or CAPI token missing' };
			}

			return await this.postEvents(settings, [
				{
					event_name: event.eventName,
					event_time: Math.floor(Date.now() / 1000),
					action_source: 'website',
					event_source_url: event.eventSourceUrl,
					event_id: event.eventId,
					user_data: {
						client_ip_address: event.ipAddress,
						client_user_agent: event.userAgent,
						...(event.fbp ? { fbp: event.fbp } : {}),
						...(event.fbc ? { fbc: event.fbc } : {}),
						country: [await this.hashValue('bd')]
					},
					...(event.eventName === 'PageView'
						? {}
						: {
								custom_data: {
									currency: settings.defaultCurrency || 'BDT',
									content_type: settings.contentType || 'product',
									...event.customData
								}
							})
				}
			]);
		} catch (err: any) {
			console.error(`Meta CAPI ${event.eventName} exception:`, err);
			return { success: false, message: err?.message };
		}
	}

	/**
	 * Dispatches an asynchronous server-side Meta Conversions API (CAPI) Purchase event
	 */
	static async sendCAPIPurchase(
		db: DrizzleD1Database<typeof schema>,
		orderData: {
			orderId: string;
			orderNumber: string;
			customerName?: string;
			customerPhone?: string;
			customerEmail?: string;
			shippingAddress?: string;
			city?: string;
			total: number;
			items: any[];
			currency?: string;
			ipAddress?: string;
			userAgent?: string;
			fbp?: string;
			fbc?: string;
			eventSourceUrl?: string;
		}
	): Promise<{ success: boolean; message?: string; skipped?: boolean }> {
		try {
			console.log(`[CAPI Purchase] START order=${orderData.orderNumber} total=${orderData.total}`);
			const settings = await this.getSettings(db);

			if (settings.trackingMode === 'disabled' || !settings.events.purchase) {
				console.log(`[CAPI Purchase] SKIPPED — trackingMode=${settings.trackingMode}, events.purchase=${settings.events.purchase}`);
				return { success: true, skipped: true, message: 'Purchase tracking disabled in settings' };
			}

			if (!settings.pixelId || !settings.capiToken) {
				console.log(`[CAPI Purchase] SKIPPED — pixelId=${!!settings.pixelId}, capiToken=${!!settings.capiToken}`);
				return { success: false, skipped: true, message: 'Pixel ID or CAPI token missing' };
			}
			console.log(`[CAPI Purchase] SENDING to pixel=${settings.pixelId}, items=${orderData.items?.length}`);

			// 1. Customer matching parameters with normalization and SHA-256
			const normalizedPhone = this.normalizePhone(orderData.customerPhone);
			const hashedPhone = settings.advancedMatching.matchPhone ? await this.hashValue(normalizedPhone) : undefined;
			const hashedEmail = settings.advancedMatching.matchEmail ? await this.hashValue(orderData.customerEmail) : undefined;

			let firstName: string | undefined;
			let lastName: string | undefined;
			if (orderData.customerName) {
				const parts = orderData.customerName.trim().split(/\s+/);
				firstName = parts[0];
				if (parts.length > 1) {
					lastName = parts.slice(1).join(' ');
				}
			}
			const hashedFn = settings.advancedMatching.matchName ? await this.hashValue(firstName) : undefined;
			const hashedLn = settings.advancedMatching.matchName ? await this.hashValue(lastName) : undefined;
			const hashedCity = settings.advancedMatching.matchCity ? await this.hashValue(this.normalizeCity(orderData.city)) : undefined;
			const hashedCountry = await this.hashValue('bd');

			// 2. Format items for custom_data.contents
			const contents = (orderData.items || []).map((item) => {
				const id = settings.catalogMatchKey === 'sku' && item.sku ? item.sku : item.id || item.productId;
				return {
					id: String(id),
					quantity: Number(item.quantity) || 1,
					item_price: Number(item.price) || 0
				};
			});

			// 3. Construct CAPI payload
			const eventId = orderData.orderNumber || orderData.orderId;
			const payload: Record<string, any> = {
				data: [
					{
						event_name: 'Purchase',
						event_time: Math.floor(Date.now() / 1000),
						action_source: 'website',
						event_source_url: orderData.eventSourceUrl || '/checkout',
						event_id: eventId,
						user_data: {
							client_ip_address: orderData.ipAddress,
							client_user_agent: orderData.userAgent,
							...(orderData.fbp ? { fbp: orderData.fbp } : {}),
							...(orderData.fbc ? { fbc: orderData.fbc } : {}),
							...(hashedPhone ? { ph: [hashedPhone], external_id: [hashedPhone] } : {}),
							...(hashedEmail ? { em: [hashedEmail] } : {}),
							...(hashedFn ? { fn: [hashedFn] } : {}),
							...(hashedLn ? { ln: [hashedLn] } : {}),
							...(hashedCity ? { ct: [hashedCity] } : {}),
							country: [hashedCountry]
						},
						custom_data: {
							currency: orderData.currency || settings.defaultCurrency || 'BDT',
							value: Number(orderData.total) || 0,
							content_type: settings.contentType || 'product',
							contents,
							content_ids: contents.map((c) => c.id),
							num_items: contents.reduce((sum, c) => sum + c.quantity, 0)
						}
					}
				]
			};

			const result = await this.postEvents(settings, payload.data);
			console.log(`[CAPI Purchase] RESULT order=${orderData.orderNumber}:`, JSON.stringify(result));
			return result;
		} catch (err: any) {
			console.error(`[CAPI Purchase] EXCEPTION order=${orderData.orderNumber}:`, err);
			return { success: false, message: err?.message };
		}
	}

	/**
	 * Fires the server-side Purchase for a freshly created order without delaying the response.
	 * Shared by the storefront checkout and landing pages so both report to Meta the same way.
	 */
	static async dispatchOrderPurchase(
		db: DrizzleD1Database<typeof schema>,
		order: {
			orderId: string;
			orderNumber: string;
			customerName?: string;
			customerPhone?: string;
			total: number;
			items: any[];
		},
		ctx: {
			request: Request;
			cookies: { get(name: string): string | undefined };
			origin: string;
			path: string;
			ipAddress?: string;
			deliveryArea?: string;
			shippingAddress?: string;
			platform?: any;
			waitUntil?: (p: Promise<unknown>) => void;
		}
	): Promise<void> {
		try {
			// Customers are not asked for an email, so none is sent (a phone number is not an email).
			const ipCity = ctx.request.headers.get('cf-ipcity') || undefined;
			const city = ctx.deliveryArea === 'inside_dhaka' ? 'Dhaka' : ipCity;
			const work = this.sendCAPIPurchase(db, {
				orderId: order.orderId,
				orderNumber: order.orderNumber,
				customerName: order.customerName,
				customerPhone: order.customerPhone,
				shippingAddress: ctx.shippingAddress,
				city,
				total: order.total,
				items: order.items,
				currency: 'BDT',
				ipAddress: ctx.ipAddress,
				userAgent: ctx.request.headers.get('user-agent') || undefined,
				fbp: ctx.cookies.get('_fbp') || undefined,
				fbc: ctx.cookies.get('_fbc') || undefined,
				eventSourceUrl: `${ctx.origin}${ctx.path}`
			}).catch((err) => console.error('Background CAPI Purchase Error:', err));

			const scheduled = runInBackground(work, ctx.platform);
			if (!scheduled) {
				await work;
			}
		} catch (err) {
			console.error('CAPI dispatch init error:', err);
		}
	}

	/**
	 * Returns sanitized public tracking config safe to expose to client-side layouts
	 */
	static async getPublicConfig(db: DrizzleD1Database<typeof schema>): Promise<{
		trackingMode: TrackingMode;
		pixelId: string;
		backupPixelId?: string;
		defaultCurrency: string;
		catalogMatchKey: CatalogMatchKey;
		events: MetaPixelSettings['events'];
		advancedMatching: boolean;
		capiEnabled: boolean;
		testEventCode?: string;
		testModeEnabledAt?: string | null;
	}> {
		const s = await this.getSettings(db);
		// Only expose test code when the admin's Test Mode toggle is actually active.
		// Otherwise a stale code in settings could keep tagging live browser events as test.
		const activeTestCode = isTestModeActive(s) ? s.testEventCode?.trim() : undefined;
		return {
			trackingMode: s.trackingMode,
			pixelId: s.pixelId,
			backupPixelId: s.backupPixelId,
			defaultCurrency: s.defaultCurrency,
			catalogMatchKey: s.catalogMatchKey,
			events: s.events,
			advancedMatching: s.advancedMatching.enabled,
			capiEnabled: Boolean(s.pixelId?.trim() && s.capiToken?.trim()),
			testEventCode: activeTestCode || undefined,
			testModeEnabledAt: activeTestCode ? s.testModeEnabledAt || null : null
		};
	}
}

