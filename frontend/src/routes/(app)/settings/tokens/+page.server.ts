import { fail } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages.js';
import { api, readJson, splitErrors } from '#lib/server/backend.ts';
import { getJson } from '#lib/server/crud.ts';
import type { ApiErrors, Page } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

interface Token {
	id: string;
	name: string;
	expiry: string | null;
	created_at: string;
	last_used_at: string | null;
}

export const load: PageServerLoad = async (event) => {
	const body = await getJson<Page<Token> | Token[]>(event, '/iam/auth-tokens/?limit=200');
	return {
		title: m.tokens_title(),
		crumbs: [{ label: m.settings_title(), href: '/settings' }, { label: m.tokens_title() }],
		tokens: Array.isArray(body) ? body : body.results
	};
};

export const actions: Actions = {
	create: async (event) => {
		const data = await event.request.formData();
		const name = String(data.get('name') ?? '').trim();
		const days = Number(data.get('expiry_days') ?? 30);
		const values = { name, expiry_days: String(days) };
		if (!name) return fail(400, { values, errors: { name: [m.required()] } as Record<string, string[]> });
		if (!Number.isInteger(days) || days < 1 || days > 365) {
			return fail(400, {
				values,
				errors: { expiry_days: [m.token_days_range()] } as Record<string, string[]>
			});
		}
		const res = await api(event, '/iam/auth-tokens/', { method: 'POST', json: { name, expiry_days: days } });
		if (!res.ok) {
			const { fieldErrors, formErrors } = splitErrors(await readJson<ApiErrors>(res));
			return fail(400, { values, errors: fieldErrors, error: formErrors.join(' ') || undefined });
		}
		// The secret is returned once, to this response only (FR-AUTH-09).
		const created = await readJson<{ token: string; name: string }>(res);
		return { secret: created?.token ?? '', secretName: created?.name ?? name };
	},
	revoke: async (event) => {
		const data = await event.request.formData();
		const id = String(data.get('id') ?? '');
		if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(400, { error: m.non_field_error() });
		const res = await api(event, `/iam/auth-tokens/${id}/`, { method: 'DELETE' });
		return res.ok ? { revoked: true } : fail(res.status, { error: m.error_403_body() });
	}
};
