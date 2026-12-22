import { api, readJson } from '#lib/server/backend.ts';
import type { Page, Ref } from '#lib/types.ts';
import type { LayoutServerLoad } from './$types';

/** The shell's data: the signed-in user (hooks guarantee one) and the domains for the switcher. */
export const load: LayoutServerLoad = async (event) => {
	const user = event.locals.user!;
	let domains: Ref[] = [];
	if ((user.permissions.view_folder?.length ?? 0) > 0) {
		const res = await api(event, '/folders/?content_type=DO&ordering=name&limit=500');
		if (res.ok) {
			const page = await readJson<Page<{ id: string; name: string }>>(res);
			domains = (page?.results ?? []).map((f) => ({ id: f.id, str: f.name }));
		}
	}
	// The remembered domain, only while it is still one the user can see.
	const saved = event.cookies.get('folder') ?? '';
	const folder = domains.some((d) => d.id === saved) ? saved : '';
	return { user, domains, folder };
};
