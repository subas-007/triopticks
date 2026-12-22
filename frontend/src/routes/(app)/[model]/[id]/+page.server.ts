import { error, fail, type RequestEvent } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages.js';
import { api, readJson, splitErrors } from '#lib/server/backend.ts';
import { deleteAction, getJson, loadChoices, modelOr404 } from '#lib/server/crud.ts';
import { labelOf } from '#lib/utils/crud.ts';
import type { ApiErrors, ApiObject } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async (event) => {
	const def = modelOr404(event.params.model);
	if (!UUID.test(event.params.id)) error(404, m.error_404_title());
	const [obj, choices] = await Promise.all([
		getJson<ApiObject>(event, `/${def.endpoint}/${event.params.id}/`),
		loadChoices(event, def)
	]);
	const name = labelOf(def, obj);
	// Frameworks show their requirement tree (FR-LIB-09); a failure leaves the rest of the page usable.
	let tree: { children: unknown[] } | null = null;
	let treeError: string | null = null;
	if (def.tree) {
		const res = await api(event, `/${def.endpoint}/${event.params.id}/tree/`);
		if (res.ok) tree = await readJson<{ children: unknown[] }>(res);
		else treeError = m.load_failed();
	}
	return {
		urlModel: def.urlModel,
		obj,
		choices,
		tree,
		treeError,
		title: name,
		crumbs: [{ label: def.plural(), href: `/${def.urlModel}` }, { label: name }]
	};
};

async function post(event: RequestEvent, path: string, json?: unknown) {
	const res = await api(event, path, { method: 'POST', json });
	if (res.ok) return { done: true };
	const { formErrors, fieldErrors } = splitErrors(await readJson<ApiErrors>(res));
	const text = [...formErrors, ...Object.values(fieldErrors).flat()].join(' ') || m.error_403_body();
	return fail(res.status >= 500 ? 502 : res.status, { actionError: text });
}

export const actions: Actions = {
	delete: (event) => deleteAction(event, modelOr404(event.params.model)),
	deactivate: (event) => post(event, `/users/${event.params.id}/deactivate/`),
	activate: (event) => post(event, `/users/${event.params.id}/activate/`),
	members: async (event) => {
		const data = await event.request.formData();
		const add = data.getAll('add').map(String).filter(Boolean);
		const remove = data.getAll('remove').map(String).filter(Boolean);
		return post(event, `/user-groups/${event.params.id}/members/`, { add, remove });
	}
};
