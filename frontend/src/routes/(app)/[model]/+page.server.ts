import { superValidate } from 'sveltekit-superforms';
import { zod as zod4 } from 'sveltekit-superforms/adapters/zod4';
import { m } from '#lib/paraglide/messages.js';
import { api, readJson } from '#lib/server/backend.ts';
import {
	deleteAction,
	loadChoices,
	loadFilterOptions,
	loadPermissionOptions,
	modelOr404,
	saveAction
} from '#lib/server/crud.ts';
import { holdsAnywhere } from '#lib/utils/crud.ts';
import { schemaFor } from '#lib/utils/schema.ts';
import type { ApiObject, Page } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

const PASSTHROUGH = ['search', 'ordering', 'limit', 'offset'];

export const load: PageServerLoad = async (event) => {
	const def = modelOr404(event.params.model);
	const user = event.locals.user!;
	const query = new URLSearchParams();
	for (const key of PASSTHROUGH) {
		const value = event.url.searchParams.get(key);
		if (value) query.set(key, value);
	}
	if (!query.has('limit')) query.set('limit', '50');
	if (!query.has('ordering') && def.defaultOrdering) query.set('ordering', def.defaultOrdering);
	for (const filter of def.filters) {
		const value = event.url.searchParams.get(filter.field);
		if (value) query.set(filter.field, value);
	}
	// The domain switcher narrows every list that has a domain (§11.1).
	const folder = event.url.searchParams.get('folder') ?? event.cookies.get('folder');
	if (folder && def.filters.some((f) => f.field === 'folder')) query.set('folder', folder);

	const [res, choices, filterOptions] = await Promise.all([
		api(event, `/${def.endpoint}/?${query}`),
		loadChoices(event, def),
		loadFilterOptions(event, def)
	]);
	let rows: Page<ApiObject> | null = null;
	let loadError: string | null = null;
	if (res.ok) rows = await readJson<Page<ApiObject>>(res);
	else loadError = res.status === 403 ? m.error_403_body() : m.load_failed();

	const canAdd = holdsAnywhere(user.permissions, `add_${def.model}`);
	return {
		urlModel: def.urlModel,
		title: def.plural(),
		crumbs: [{ label: def.plural() }],
		rows,
		loadError,
		choices,
		filterOptions,
		canAdd,
		permissionOptions:
			def.fields.some((f) => f.kind === 'codenames') && canAdd ? await loadPermissionOptions(event) : [],
		form: canAdd ? await superValidate(zod4(schemaFor(def, 'create'))) : null
	};
};

export const actions: Actions = {
	create: (event) => saveAction(event, modelOr404(event.params.model), 'create'),
	delete: (event) => deleteAction(event, modelOr404(event.params.model))
};
