import { fail } from '@sveltejs/kit';
import { message, superValidate } from 'sveltekit-superforms';
import { zod as zod4 } from 'sveltekit-superforms/adapters/zod4';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';
import { api, readJson, splitErrors } from '#lib/server/backend.ts';
import { getJson } from '#lib/server/crud.ts';
import { holdsAnywhere } from '#lib/utils/crud.ts';
import type { ApiErrors } from '#lib/types.ts';
import type { Actions, PageServerLoad } from './$types';

const schema = z.object({
	currency: z
		.string()
		.trim()
		.min(1, { error: () => m.required() })
		.max(5, { error: () => m.too_long({ max: 5 }) }),
	default_language: z.enum(['en', 'fr']),
	security_objective_scale: z
		.string()
		.trim()
		.min(1, { error: () => m.required() })
});

export const load: PageServerLoad = async (event) => {
	const { value } = await getJson<{ value: z.infer<typeof schema> }>(event, '/settings/global/');
	return {
		title: m.settings_general(),
		crumbs: [{ label: m.settings_title(), href: '/settings' }, { label: m.settings_general() }],
		form: await superValidate(value, zod4(schema), { errors: false }),
		canChange: holdsAnywhere(event.locals.user!.permissions, 'change_globalsettings')
	};
};

export const actions: Actions = {
	default: async (event) => {
		const form = await superValidate(event.request, zod4(schema));
		if (!form.valid) return fail(400, { form });
		const res = await api(event, '/settings/global/', { method: 'PATCH', json: { value: form.data } });
		if (res.ok) return message(form, { type: 'success', text: m.settings_saved() });
		const { fieldErrors, formErrors } = splitErrors(await readJson<ApiErrors>(res));
		const text = [...formErrors, ...Object.values(fieldErrors).flat()].join(' ') || m.error_403_body();
		return message(form, { type: 'error', text }, { status: res.status >= 500 ? 502 : 400 });
	}
};
