/** BFF hooks (Spec §4.1, AT-FE-HOOKS): locale, the session from the httpOnly token, route guard. */
import { redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { backend, readJson, THEME_COOKIE, TOKEN_COOKIE } from '#lib/server/backend.ts';
import type { CurrentUser, Theme } from '#lib/types.ts';

const THEMES = new Set<Theme>(['light', 'dark', 'system']);

const i18n: Handle = ({ event, resolve }) =>
	// No URL-based locale strategy, so the request is passed on unchanged (event.request is read-only).
	paraglideMiddleware(event.request, ({ locale }) => {
		return resolve(event, {
			transformPageChunk: ({ html }) => html.replace('%paraglide.lang%', locale)
		});
	});

export const session: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(TOKEN_COOKIE) ?? null;
	event.locals.token = token;
	event.locals.user = null;

	if (token) {
		try {
			const res = await backend(token, '/iam/current-user/', {}, fetch);
			if (res.ok) {
				event.locals.user = await readJson<CurrentUser>(res);
			} else if (res.status === 401) {
				event.cookies.delete(TOKEN_COOKIE, { path: '/' });
				event.locals.token = null;
			}
		} catch {
			// Backend down: treat as signed out for this request; the page shows the error.
			event.locals.token = null;
		}
	}

	const cookieTheme = event.cookies.get(THEME_COOKIE) as Theme | undefined;
	const theme =
		cookieTheme && THEMES.has(cookieTheme) ? cookieTheme : (event.locals.user?.preferences.theme ?? 'system');
	event.locals.theme = theme;

	const routeId = event.route.id ?? '';
	if (routeId.startsWith('/(app)') && !event.locals.user) {
		const next = event.url.pathname + event.url.search;
		redirect(303, `/login?next=${encodeURIComponent(next)}`);
	}

	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%theme%', theme)
	});
};

export const handle = sequence(i18n, session);
