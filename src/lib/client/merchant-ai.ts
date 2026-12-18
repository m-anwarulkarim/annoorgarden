import { toast } from 'svelte-sonner';

export type MerchantAiTask =
	| 'parse-order'
	| 'landing-copy'
	| 'order-risk'
	| 'recovery-pitch'
	| 'business-brief'
	| 'review-reply'
	| 'copilot';

export async function callMerchantAi<T = Record<string, any>>(
	task: MerchantAiTask,
	payload: Record<string, any>
): Promise<T | null> {
	try {
		const res = await fetch(`/api/admin/haqplus/merchant-ai/${task}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});
		const json = (await res.json().catch(() => null)) as {
			ok?: boolean;
			data?: T;
			message?: string;
		} | null;

		if (!res.ok || !json?.ok || !json.data) {
			toast.error(json?.message || 'AI প্রসেসিং সফল হয়নি।');
			return null;
		}
		return json.data;
	} catch {
		toast.error('নেটওয়ার্ক ত্রুটি — AI সার্ভারের সাথে সংযোগ করা যায়নি।');
		return null;
	}
}
