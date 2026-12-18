import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const origin = url.origin;
	return json({
		success: true,
		versionName: '2.5.0',
		versionCode: 8,
		minSupportedVersion: '2.4.0',
		downloadUrl: `${origin}/api/bridge/download/latest-apk`,
		githubUrl: 'https://github.com/m-anwarulkarim/CallSmsBridge/actions',
		changelog: 'ওয়েবসাইট থেকে সরাসরি কল কেটে দেওয়ার সুবিধা এবং ইন-অ্যাপ অটো আপডেট সিস্টেম যুক্ত করা হয়েছে।',
		forceUpdate: false,
		releasedAt: new Date().toISOString()
	});
};
