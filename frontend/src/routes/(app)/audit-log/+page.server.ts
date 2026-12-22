import { m } from '#lib/paraglide/messages.js';
import { api, readJson } from '#lib/server/backend.ts';
import type { Page, Ref } from '#lib/types.ts';
import type { PageServerLoad } from './$types';

export interface AuditEntry {
	id: number;
	timestamp: string;
	actor: Ref | null;
	action: string;
	model: string;
	object_id: string;
	object_repr: string;
	changes: Record<string, [unknown, unknown]> | string | null;
}

export const load: PageServerLoad = async (event) => {
	const query = new URLSearchParams({ limit: '50' });
	for (const key of ['offset', 'model', 'date_from', 'date_to']) {
		const value = event.url.searchParams.get(key);
		if (value) query.set(key, value);
	}
	const res = await api(event, `/audit-log/?${query}`);
	return {
		title: m.audit_log_title(),
		crumbs: [{ label: m.settings_title(), href: '/settings' }, { label: m.audit_log_title() }],
		page: res.ok ? await readJson<Page<AuditEntry>>(res) : null,
		loadError: res.ok ? null : res.status === 403 ? m.error_403_body() : m.load_failed(),
		offset: Number(event.url.searchParams.get('offset') ?? 0) || 0
	};
};
