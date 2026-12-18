import { json, type RequestHandler } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index';
import { getHaqplusConfig, isMerchantAiEnabled } from '#lib/modules/haqplus/config.server';
import { R2Service } from '#lib/server/services/r2.service';
import { MediaService } from '#lib/server/services/media.service';
import { SettingsService, DEFAULT_WEBSITE_INFO } from '#lib/server/services/settings.service';
import { hasAnyMenuAccess } from '#lib/constants/admin-permissions';

const JSON_TASKS = new Set([
	'parse-order',
	'landing-copy',
	'order-risk',
	'recovery-pitch',
	'business-brief',
	'review-reply',
	'copilot'
]);

const TASK_MENUS: Record<string, string[] | null> = {
	'product-from-photo': ['products'],
	'parse-order': ['orders'],
	'order-risk': ['orders'],
	'recovery-pitch': ['orders'],
	'landing-copy': ['landing-pages'],
	'review-reply': ['reviews'],
	'business-brief': ['dashboard', 'reports'],
	copilot: null
};

function formatSize(bytes: number): string {
	return bytes > 1024 * 1024
		? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
		: `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function mapUpstreamError(status: number, detail: string): string {
	if (status === 402 || detail.includes('AI_SUBSCRIPTION_EXPIRED')) {
		return 'আপনার AI সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে। AI প্যানেল থেকে প্ল্যান রিনিউ করুন।';
	}
	if (status === 403 && detail.includes('AI_FEATURE_LOCKED')) {
		return '🔒 এই AI ফিচারটি আপনার বর্তমান AI প্ল্যানে আনলক করা নেই। উচ্চতর AI প্ল্যানে আপগ্রেড করুন!';
	}
	if (status === 403 && detail.includes('MERCHANT_AI_DISABLED')) {
		return 'আপনার স্টোরের জন্য এই AI প্যাকটি বর্তমানে সক্রিয় নেই।';
	}
	if (status === 401) {
		return 'HaqPlus AI সিক্রেট কী (sk_...) সঠিক নয়। সেটিংস থেকে কী যাচাই করুন।';
	}
	if (status === 413) {
		return 'ছবিটি অনেক বড় (সর্বোচ্চ ৮ MB আপলোড করা যাবে)।';
	}
	if (status === 503) {
		return 'AI মডেল সাময়িকভাবে ব্যস্ত আছে, কিছুক্ষণ পর আবার চেষ্টা করুন।';
	}
	return detail || 'AI প্রসেসিংয়ে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
}

export const GET: RequestHandler = async ({ params, platform }) => {
	if (params.task !== 'status') {
		return json({ ok: false, message: 'Unknown endpoint' }, { status: 404 });
	}
	try {
		const db = getDb(platform);
		const config = await getHaqplusConfig(db);
		if (!isMerchantAiEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json({ ok: true, configured: false, enabled: false });
		}
		const res = await fetch(`${config.apiUrl}/merchant-ai/status`, {
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				Accept: 'application/json',
				'User-Agent': 'StoreAdminProxy/1.0'
			}
		});
		if (!res.ok) {
			return json({ ok: true, configured: true, enabled: false });
		}
		const data = (await res.json()) as { enabled?: boolean; tenant_name?: string };
		return json({ ok: true, configured: true, enabled: Boolean(data.enabled), tenantName: data.tenant_name });
	} catch {
		return json({ ok: true, configured: false, enabled: false });
	}
};

export const POST: RequestHandler = async ({ params, request, platform, locals }) => {
	const task = params.task || '';
	const admin = locals.admin!;

	const requiredMenus = TASK_MENUS[task];
	if (requiredMenus === undefined && task !== 'product-from-photo' && !JSON_TASKS.has(task)) {
		return json({ ok: false, message: 'অবৈধ AI টাস্ক' }, { status: 404 });
	}
	if (
		admin.role !== 'Owner' &&
		Array.isArray(requiredMenus) &&
		!hasAnyMenuAccess(admin.permissions, requiredMenus)
	) {
		return json({ ok: false, message: 'এই ফিচার ব্যবহারের অনুমতি নেই।' }, { status: 403 });
	}

	try {
		const db = getDb(platform);
		const config = await getHaqplusConfig(db);
		if (!isMerchantAiEnabled(config) || !config.apiUrl || !config.tenantSecretKey) {
			return json(
				{
					ok: false,
					code: 'NOT_CONFIGURED',
					message: 'প্রথমে সেটিংস → HaqPlus AI পেজে গিয়ে সিক্রেট কী (sk_...) সংযুক্ত করুন।'
				},
				{ status: 400 }
			);
		}

		// 1. Multipart 1-Photo Auto Product Listing + R2 Upload
		if (task === 'product-from-photo') {
			const inForm = await request.formData();
			const file = inForm.get('image');
			if (!(file instanceof File) || file.size === 0) {
				return json({ ok: false, message: 'অনুগ্রহ করে একটি প্রোডাক্ট ছবি নির্বাচন করুন।' }, { status: 400 });
			}
			if (file.size > 8 * 1024 * 1024) {
				return json({ ok: false, message: 'ছবিটি ৮ MB-এর কম হতে হবে।' }, { status: 413 });
			}

			const siteInfo = await SettingsService.getWebsiteInfo(db).catch(() => DEFAULT_WEBSITE_INFO);
			const outForm = new FormData();
			outForm.append('image', file, file.name || 'product.jpg');
			outForm.append('background_mode', String(inForm.get('background_mode') || 'studio_white'));
			outForm.append('categories_json', String(inForm.get('categories_json') || '[]'));
			const hint = String(inForm.get('hint') || '').trim();
			if (hint) outForm.append('hint', hint);
			outForm.append('store_name', siteInfo.websiteName || 'Store');

			const upstream = await fetch(`${config.apiUrl}/merchant-ai/product-from-photo`, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${config.tenantSecretKey}`,
					Accept: 'application/json',
					'User-Agent': 'StoreAdminProxy/1.0'
				},
				body: outForm,
				signal: AbortSignal.timeout(45000)
			});

			const payload = (await upstream.json().catch(() => ({}))) as Record<string, any>;
			if (!upstream.ok) {
				const detail = typeof payload?.detail === 'string' ? payload.detail : '';
				return json(
					{ ok: false, message: mapUpstreamError(upstream.status, detail) },
					{ status: upstream.status }
				);
			}

			// Upload cleaned WebP image directly into this store's R2 + Media Gallery
			let cleanedImageUrl = '';
			let mediaItem: any = null;
			const cleaned = payload.cleaned_image;
			if (cleaned?.base64) {
				const mime = cleaned.mime_type || 'image/webp';
				const dataUrl = `data:${mime};base64,${cleaned.base64}`;
				const cleanSlug =
					String(payload.slug || 'ai-product')
						.toLowerCase()
						.replace(/[^a-z0-9-]+/g, '-')
						.replace(/^-+|-+$/g, '')
						.slice(0, 60) || 'ai-product';
				const filename = `${cleanSlug}.webp`;

				const uploadRes = await R2Service.uploadBase64(dataUrl, {
					platform,
					folder: 'products',
					filename
				});
				cleanedImageUrl = uploadRes.url;
				mediaItem = await MediaService.addMedia(db, {
					name: filename,
					url: uploadRes.url,
					folder: 'products',
					size: formatSize(uploadRes.sizeBytes),
					dimensions: `${cleaned.width || 1200} x ${cleaned.height || 1200}`,
					mimeType: 'image/webp'
				}).catch(() => null);
			}

			const { cleaned_image: _omitRawBase64, ...listingFields } = payload;
			return json({
				ok: true,
				cleanedImageUrl,
				mediaItem,
				cleanedMeta: cleaned
					? {
							width: cleaned.width,
							height: cleaned.height,
							backgroundMode: cleaned.background_applied || cleaned.background_mode
						}
					: null,
				...listingFields
			});
		}

		// 2. Structured JSON Merchant AI Tasks
		const body = await request.json().catch(() => ({}));
		const upstreamBody = task === 'parse-order' ? body : { data: body?.data ?? body };
		const upstream = await fetch(`${config.apiUrl}/merchant-ai/${task}`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${config.tenantSecretKey}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
				'User-Agent': 'StoreAdminProxy/1.0'
			},
			body: JSON.stringify(upstreamBody),
			signal: AbortSignal.timeout(25000)
		});

		const payload = (await upstream.json().catch(() => ({}))) as Record<string, any>;
		if (!upstream.ok) {
			const detail = typeof payload?.detail === 'string' ? payload.detail : '';
			return json(
				{ ok: false, message: mapUpstreamError(upstream.status, detail) },
				{ status: upstream.status }
			);
		}

		return json({ ok: true, data: payload });
	} catch (err) {
		console.error(`Merchant AI proxy [${task}] error:`, err);
		return json(
			{ ok: false, message: 'AI সার্ভার সাময়িকভাবে অফলাইনে আছে। আপনার ওয়েবসাইট ও অর্ডার প্যানেল ১০০% সচল আছে।' },
			{ status: 502 }
		);
	}
};
