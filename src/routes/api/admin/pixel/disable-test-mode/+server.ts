import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '#lib/server/db/index';
import { PixelService } from '#lib/server/services/pixel.service';
import { clearCache } from '#lib/server/cache';

export const POST: RequestHandler = async ({ platform }) => {
	try {
		const db = getDb(platform);
		const current = await PixelService.getSettings(db);
		await PixelService.saveSettings(db, {
			...current,
			testModeEnabledAt: null
		});
		clearCache();

		return json({
			success: true,
			message: 'Meta Pixel টেস্ট মোড সফলভাবে বন্ধ করা হয়েছে! এখন সব ইভেন্ট লাইভ মোডে যাবে।'
		});
	} catch (err: any) {
		console.error('Failed to disable Meta Pixel test mode:', err);
		return json(
			{
				success: false,
				message: err?.message || 'টেস্ট মোড বন্ধ করতে সমস্যা হয়েছে।'
			},
			{ status: 500 }
		);
	}
};
