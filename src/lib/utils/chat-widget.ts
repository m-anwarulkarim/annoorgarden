export interface ChatWidgetConfig {
	enableWhatsApp: boolean;
	whatsappNumber: string;
	whatsappDefaultMessage: string;
	enableMessenger: boolean;
	messengerPageId: string;
	enableFacebook: boolean;
	facebookPageUrl: string;
	enablePhone: boolean;
	phoneNumber: string;
	buttonPosition: 'bottom-right' | 'bottom-left';
	showOnLandingPages: boolean;
	enableTawkTo: boolean;
	tawkPropertyId: string;
}

export const DEFAULT_CHAT_WIDGET_CONFIG: ChatWidgetConfig = {
	enableWhatsApp: false,
	whatsappNumber: '',
	whatsappDefaultMessage: 'হ্যালো! প্রোডাক্ট সম্পর্কে বিস্তারিত জানতে চাই।',
	enableMessenger: false,
	messengerPageId: '',
	enableFacebook: false,
	facebookPageUrl: '',
	enablePhone: false,
	phoneNumber: '',
	buttonPosition: 'bottom-right',
	showOnLandingPages: true,
	enableTawkTo: false,
	tawkPropertyId: ''
};

export interface ActiveChatChannel {
	id: 'whatsapp' | 'messenger' | 'facebook' | 'phone';
	label: string;
	href: string;
	external: boolean;
}

export function normalizeChatWidgetConfig(raw?: Record<string, any> | null): ChatWidgetConfig {
	const r = raw && typeof raw === 'object' ? raw : {};
	return {
		enableWhatsApp: Boolean(r.enableWhatsApp),
		whatsappNumber: typeof r.whatsappNumber === 'string' ? r.whatsappNumber.trim() : '',
		whatsappDefaultMessage:
			typeof r.whatsappDefaultMessage === 'string'
				? r.whatsappDefaultMessage
				: DEFAULT_CHAT_WIDGET_CONFIG.whatsappDefaultMessage,
		enableMessenger: Boolean(r.enableMessenger),
		messengerPageId: typeof r.messengerPageId === 'string' ? r.messengerPageId.trim() : '',
		enableFacebook: Boolean(r.enableFacebook),
		facebookPageUrl: typeof r.facebookPageUrl === 'string' ? r.facebookPageUrl.trim() : '',
		enablePhone: Boolean(r.enablePhone),
		phoneNumber: typeof r.phoneNumber === 'string' ? r.phoneNumber.trim() : '',
		buttonPosition: r.buttonPosition === 'bottom-left' ? 'bottom-left' : 'bottom-right',
		showOnLandingPages: r.showOnLandingPages !== undefined ? Boolean(r.showOnLandingPages) : true,
		enableTawkTo: Boolean(r.enableTawkTo),
		tawkPropertyId: typeof r.tawkPropertyId === 'string' ? r.tawkPropertyId.trim() : ''
	};
}

function formatWhatsAppUrl(rawNumber: string, defaultMessage: string): string {
	let digits = rawNumber.replace(/\D/g, '');
	if (digits.startsWith('01') && digits.length === 11) {
		digits = '88' + digits;
	}
	if (!digits) return '';
	const msg = (defaultMessage || '').trim();
	return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
}

function formatMessengerUrl(rawId: string): string {
	const clean = rawId.trim();
	if (!clean) return '';
	if (/^https?:\/\//i.test(clean)) return clean;
	return `https://m.me/${clean.replace(/^@/, '')}`;
}

function formatFacebookUrl(rawUrl: string): string {
	const clean = rawUrl.trim();
	if (!clean) return '';
	if (/^https?:\/\//i.test(clean)) return clean;
	return `https://www.facebook.com/${clean.replace(/^@/, '')}`;
}

function formatPhoneUrl(rawPhone: string): string {
	const clean = rawPhone.replace(/[^\d+]/g, '');
	return clean ? `tel:${clean}` : '';
}

export function buildActiveChatChannels(config?: ChatWidgetConfig | null): ActiveChatChannel[] {
	if (!config) return [];
	const channels: ActiveChatChannel[] = [];

	if (config.enableWhatsApp && config.whatsappNumber.trim()) {
		const href = formatWhatsAppUrl(config.whatsappNumber, config.whatsappDefaultMessage);
		if (href) {
			channels.push({ id: 'whatsapp', label: 'WhatsApp', href, external: true });
		}
	}

	if (config.enableMessenger && config.messengerPageId.trim()) {
		const href = formatMessengerUrl(config.messengerPageId);
		if (href) {
			channels.push({ id: 'messenger', label: 'Messenger', href, external: true });
		}
	}

	if (config.enableFacebook && config.facebookPageUrl.trim()) {
		const href = formatFacebookUrl(config.facebookPageUrl);
		if (href) {
			channels.push({ id: 'facebook', label: 'Facebook', href, external: true });
		}
	}

	if (config.enablePhone && config.phoneNumber.trim()) {
		const href = formatPhoneUrl(config.phoneNumber);
		if (href) {
			channels.push({ id: 'phone', label: 'কল করুন', href, external: false });
		}
	}

	return channels;
}
