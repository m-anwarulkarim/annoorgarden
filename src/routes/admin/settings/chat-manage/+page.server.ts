import { makeSettingsPage } from '#lib/server/settings-page';
import { DEFAULT_CHAT_WIDGET_CONFIG } from '#lib/utils/chat-widget';
import type { PageServerLoad, Actions } from './$types';

const page = makeSettingsPage('chat_widgets', { ...DEFAULT_CHAT_WIDGET_CONFIG });

export const load: PageServerLoad = page.load;
export const actions: Actions = page.actions;
