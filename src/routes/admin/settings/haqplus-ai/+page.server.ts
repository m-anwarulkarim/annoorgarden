import { fail } from '@sveltejs/kit';
import { makeSettingsPage } from '#lib/server/settings-page';
import { clearCache } from '#lib/server/cache';
import { getDb } from '#lib/server/db/index';
import { SettingsService } from '#lib/server/services/settings.service';
import {
	HAQPLUS_DEFAULTS,
	HAQPLUS_SECRET_KEYS,
	HAQPLUS_SETTINGS_GROUP,
	normalizeConfig,
	type HaqplusConfig
} from '#lib/modules/haqplus/config.server';
import { buildEndpointList } from '#lib/modules/haqplus/endpoints';
import { ORDER_STATUS_MAP, PAYMENT_STATUS_MAP } from '#lib/modules/haqplus/status';
import { deliverWebhook } from '#lib/modules/haqplus/webhook.server';
import type { PageServerLoad, Actions } from './$types';

const page = makeSettingsPage(HAQPLUS_SETTINGS_GROUP, HAQPLUS_DEFAULTS, HAQPLUS_SECRET_KEYS);
const TOKEN_BYTES = 32;
const TEST_TIMEOUT_MS = 8000;

function randomToken(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
	return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const load: PageServerLoad = async (event) => {
	const base = await page.load(event);
	const saved = normalizeConfig(base.settings as Record<string, unknown>);
	const storeBase = saved.storeUrl ?? event.url.origin;
	return {
		...base,
		// Secrets arrive masked; the page only needs to know whether they are set.
		hasToken: Boolean(base.settings.apiToken),
		hasWebhookSecret: Boolean(base.settings.webhookSecret),
		endpoints: buildEndpointList(storeBase),
		orderStatusMap: ORDER_STATUS_MAP,
		paymentStatusMap: PAYMENT_STATUS_MAP
	};
};

/** The full stored config (with real secrets) for the actions below. Never sent to the browser. */
async function storedConfig(platform: App.Platform | undefined): Promise<HaqplusConfig> {
	const raw = await SettingsService.getSettingsGroup(getDb(platform), HAQPLUS_SETTINGS_GROUP);
	return normalizeConfig(raw);
}

async function probe(url: string, headers: Record<string, string>) {
	try {
		const response = await fetch(url, {
			headers,
			redirect: 'manual',
			signal: AbortSignal.timeout(TEST_TIMEOUT_MS)
		});
		return { ok: response.ok, status: response.status };
	} catch (err) {
		return {
			ok: false,
			status: null as number | null,
			error: err instanceof Error ? err.name : 'error'
		};
	}
}

export const actions: Actions = {
	save: async (event) => {
		const result = await page.actions.save(event);
		clearCache();
		return result;
	},

	/** Creates a new 32-byte token, stores it, and returns it ONCE so it can be pasted into HaqPlus. */
	generateToken: async ({ platform }) => {
		try {
			const token = randomToken();
			await SettingsService.setSetting(getDb(platform), HAQPLUS_SETTINGS_GROUP, 'apiToken', token);
			clearCache();
			return { success: true, generatedToken: token };
		} catch (err) {
			console.error('HaqPlus token generation failed:', err);
			return fail(500, { message: 'টোকেন তৈরি করা যায়নি। আবার চেষ্টা করুন।' });
		}
	},

	/** Calls HaqPlus /access, then sends one signed, harmless event when a signing secret is set. */
	testConnection: async ({ platform }) => {
		const config = await storedConfig(platform);
		if (!config.apiUrl) return fail(400, { message: 'আগে HaqPlus API URL সেভ করুন।' });
		if (!config.publicKey) return fail(400, { message: 'আগে Public key (pk_...) সেভ করুন।' });

		const access = await probe(`${config.apiUrl}/access`, { 'x-public-key': config.publicKey });
		let webhook: { ok: boolean; status: number | null; skipped?: boolean } = {
			ok: false,
			status: null,
			skipped: true
		};
		if (config.webhookSecret) {
			const sent = await deliverWebhook(
				config,
				'store.ping',
				{ message: 'connection test' },
				`store.ping:${crypto.randomUUID()}`
			);
			webhook = { ok: sent.ok, status: sent.status };
		}
		return { success: true, test: { access, webhook } };
	}
};
