/**
 * The model registry (Spec §11.2): one entry per resource drives its list, detail and form.
 * Labels are functions so they follow the active locale.
 */
import { m } from '#lib/paraglide/messages.js';

export type FieldKind =
	'text' | 'email' | 'password' | 'textarea' | 'select' | 'fk' | 'm2m' | 'checkbox' | 'number' | 'codenames';

export interface FieldDef {
	name: string;
	label: () => string;
	kind: FieldKind;
	required?: boolean;
	/** fk / m2m: the registry key whose endpoint lists the options. */
	target?: UrlModel;
	/** select: the choice endpoint, e.g. `perimeters/lc_status`. */
	choices?: string;
	/** Only on create (e.g. a user's initial password). */
	createOnly?: boolean;
	/** Only on edit. */
	editOnly?: boolean;
	hint?: () => string;
	maxLength?: number;
	/** The API accepts null (role assignment's user / user group). */
	nullable?: boolean;
	/** Extra query for the options endpoint, e.g. `content_type=DO`. */
	optionsQuery?: string;
}

export type ColumnKind = 'text' | 'fk' | 'm2m' | 'bool' | 'date' | 'choice' | 'codenames';

export interface ColumnDef {
	field: string;
	label: () => string;
	kind?: ColumnKind;
	/** Ordering key the API accepts; absent = not sortable. */
	sort?: string;
	choices?: string;
}

export interface FilterDef {
	field: string;
	label: () => string;
	kind: 'choice' | 'fk' | 'bool';
	choices?: string;
	target?: UrlModel;
}

export interface ModelDef {
	urlModel: UrlModel;
	/** API path under /api, no slashes. */
	endpoint: string;
	/** Django model name, for permission codenames (`view_<model>`). */
	model: string;
	singular: () => string;
	plural: () => string;
	/** The field that names an object; folders ask for it to be typed before delete. */
	nameField: string;
	columns: ColumnDef[];
	detail: ColumnDef[];
	fields: FieldDef[];
	filters: FilterDef[];
	search: boolean;
	defaultOrdering?: string;
	/** Typing the name is required to delete (folders, §11.4). */
	confirmByName?: boolean;
	/** Builtin rows are read-only in the UI as in the API. */
	builtinReadOnly?: boolean;
	/** Users: deactivate/activate actions; no delete of self. */
	activation?: boolean;
	/** User groups: the members table. */
	members?: boolean;
}

const created: ColumnDef = {
	field: 'created_at',
	label: () => m.f_created_at(),
	kind: 'date',
	sort: 'created_at'
};
const updated: ColumnDef = { field: 'updated_at', label: () => m.f_updated_at(), kind: 'date' };

export const URL_MODELS = [
	'folders',
	'perimeters',
	'users',
	'user-groups',
	'roles',
	'role-assignments',
	'filtering-labels'
] as const;

export type UrlModel = (typeof URL_MODELS)[number];

export const REGISTRY: Record<UrlModel, ModelDef> = {
	folders: {
		urlModel: 'folders',
		endpoint: 'folders',
		model: 'folder',
		singular: () => m.model_folder(),
		plural: () => m.model_folder_plural(),
		nameField: 'name',
		columns: [
			{ field: 'name', label: () => m.f_name(), sort: 'name' },
			{ field: 'description', label: () => m.f_description() },
			{ field: 'parent_folder', label: () => m.f_parent_folder(), kind: 'fk' },
			created
		],
		detail: [
			{ field: 'name', label: () => m.f_name() },
			{ field: 'description', label: () => m.f_description() },
			{
				field: 'content_type',
				label: () => m.f_content_type(),
				kind: 'choice',
				choices: 'folders/content_type'
			},
			{ field: 'parent_folder', label: () => m.f_parent_folder(), kind: 'fk' },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' },
			created,
			updated
		],
		fields: [
			{ name: 'name', label: () => m.f_name(), kind: 'text', required: true, maxLength: 200 },
			{ name: 'description', label: () => m.f_description(), kind: 'textarea' },
			{ name: 'parent_folder', label: () => m.f_parent_folder(), kind: 'fk', target: 'folders' }
		],
		filters: [],
		search: true,
		defaultOrdering: 'name',
		confirmByName: true,
		builtinReadOnly: true
	},
	perimeters: {
		urlModel: 'perimeters',
		endpoint: 'perimeters',
		model: 'perimeter',
		singular: () => m.model_perimeter(),
		plural: () => m.model_perimeter_plural(),
		nameField: 'name',
		columns: [
			{ field: 'ref_id', label: () => m.f_ref_id(), sort: 'ref_id' },
			{ field: 'name', label: () => m.f_name(), sort: 'name' },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk' },
			{
				field: 'lc_status',
				label: () => m.f_lc_status(),
				kind: 'choice',
				choices: 'perimeters/lc_status',
				sort: 'lc_status'
			},
			{ field: 'filtering_labels', label: () => m.f_filtering_labels(), kind: 'm2m' }
		],
		detail: [
			{ field: 'ref_id', label: () => m.f_ref_id() },
			{ field: 'name', label: () => m.f_name() },
			{ field: 'description', label: () => m.f_description() },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk' },
			{ field: 'lc_status', label: () => m.f_lc_status(), kind: 'choice', choices: 'perimeters/lc_status' },
			{ field: 'filtering_labels', label: () => m.f_filtering_labels(), kind: 'm2m' },
			created,
			updated
		],
		fields: [
			{ name: 'name', label: () => m.f_name(), kind: 'text', required: true, maxLength: 200 },
			{ name: 'ref_id', label: () => m.f_ref_id(), kind: 'text', maxLength: 100 },
			{ name: 'description', label: () => m.f_description(), kind: 'textarea' },
			{ name: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders', required: true },
			{ name: 'lc_status', label: () => m.f_lc_status(), kind: 'select', choices: 'perimeters/lc_status' },
			{
				name: 'filtering_labels',
				label: () => m.f_filtering_labels(),
				kind: 'm2m',
				target: 'filtering-labels'
			}
		],
		filters: [
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders' },
			{ field: 'lc_status', label: () => m.f_lc_status(), kind: 'choice', choices: 'perimeters/lc_status' }
		],
		search: true,
		defaultOrdering: 'ref_id'
	},
	users: {
		urlModel: 'users',
		endpoint: 'users',
		model: 'user',
		singular: () => m.model_user(),
		plural: () => m.model_user_plural(),
		nameField: 'email',
		columns: [
			{ field: 'email', label: () => m.f_email(), sort: 'email' },
			{ field: 'first_name', label: () => m.f_first_name() },
			{ field: 'last_name', label: () => m.f_last_name(), sort: 'last_name' },
			{ field: 'is_active', label: () => m.f_is_active(), kind: 'bool' },
			{ field: 'user_groups', label: () => m.f_user_groups(), kind: 'm2m' }
		],
		detail: [
			{ field: 'email', label: () => m.f_email() },
			{ field: 'first_name', label: () => m.f_first_name() },
			{ field: 'last_name', label: () => m.f_last_name() },
			{ field: 'is_active', label: () => m.f_is_active(), kind: 'bool' },
			{ field: 'user_groups', label: () => m.f_user_groups(), kind: 'm2m' },
			{ field: 'last_login', label: () => m.f_last_login(), kind: 'date' }
		],
		fields: [
			{ name: 'email', label: () => m.f_email(), kind: 'email', required: true },
			{ name: 'first_name', label: () => m.f_first_name(), kind: 'text', maxLength: 150 },
			{ name: 'last_name', label: () => m.f_last_name(), kind: 'text', maxLength: 150 },
			{
				name: 'password',
				label: () => m.password(),
				kind: 'password',
				createOnly: true,
				hint: () => m.password_rules()
			}
		],
		filters: [{ field: 'is_active', label: () => m.f_is_active(), kind: 'bool' }],
		search: true,
		defaultOrdering: 'email',
		activation: true
	},
	'user-groups': {
		urlModel: 'user-groups',
		endpoint: 'user-groups',
		model: 'usergroup',
		singular: () => m.model_usergroup(),
		plural: () => m.model_usergroup_plural(),
		nameField: 'name',
		columns: [
			{ field: 'name', label: () => m.f_name(), sort: 'name' },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk' },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' }
		],
		detail: [
			{ field: 'name', label: () => m.f_name() },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk' },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' },
			created
		],
		fields: [
			{ name: 'name', label: () => m.f_name(), kind: 'text', required: true, maxLength: 200 },
			{ name: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders', required: true }
		],
		filters: [
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders' },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' }
		],
		search: true,
		defaultOrdering: 'name',
		builtinReadOnly: true,
		members: true
	},
	roles: {
		urlModel: 'roles',
		endpoint: 'roles',
		model: 'role',
		singular: () => m.model_role(),
		plural: () => m.model_role_plural(),
		nameField: 'name',
		columns: [
			{ field: 'name', label: () => m.f_name(), sort: 'name' },
			{ field: 'description', label: () => m.f_description() },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' }
		],
		detail: [
			{ field: 'name', label: () => m.f_name() },
			{ field: 'description', label: () => m.f_description() },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' },
			{ field: 'permissions', label: () => m.f_permissions(), kind: 'codenames' }
		],
		fields: [
			{ name: 'name', label: () => m.f_name(), kind: 'text', required: true, maxLength: 200 },
			{ name: 'description', label: () => m.f_description(), kind: 'textarea' },
			{ name: 'permissions', label: () => m.f_permissions(), kind: 'codenames' }
		],
		filters: [],
		search: true,
		defaultOrdering: 'name',
		builtinReadOnly: true
	},
	'role-assignments': {
		urlModel: 'role-assignments',
		endpoint: 'role-assignments',
		model: 'roleassignment',
		singular: () => m.model_roleassignment(),
		plural: () => m.model_roleassignment_plural(),
		nameField: 'role',
		columns: [
			{ field: 'role', label: () => m.f_role(), kind: 'fk' },
			{ field: 'user', label: () => m.f_user(), kind: 'fk' },
			{ field: 'user_group', label: () => m.f_user_group(), kind: 'fk' },
			{ field: 'perimeter_folders', label: () => m.f_perimeter_folders(), kind: 'm2m' },
			{ field: 'is_recursive', label: () => m.f_is_recursive(), kind: 'bool' }
		],
		detail: [
			{ field: 'role', label: () => m.f_role(), kind: 'fk' },
			{ field: 'user', label: () => m.f_user(), kind: 'fk' },
			{ field: 'user_group', label: () => m.f_user_group(), kind: 'fk' },
			{ field: 'perimeter_folders', label: () => m.f_perimeter_folders(), kind: 'm2m' },
			{ field: 'is_recursive', label: () => m.f_is_recursive(), kind: 'bool' },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk' },
			{ field: 'builtin', label: () => m.f_builtin(), kind: 'bool' },
			created
		],
		fields: [
			{ name: 'role', label: () => m.f_role(), kind: 'fk', target: 'roles', required: true },
			{ name: 'user', label: () => m.f_user(), kind: 'fk', target: 'users', nullable: true },
			{
				name: 'user_group',
				label: () => m.f_user_group(),
				kind: 'fk',
				target: 'user-groups',
				nullable: true
			},
			{
				name: 'perimeter_folders',
				label: () => m.f_perimeter_folders(),
				kind: 'm2m',
				target: 'folders',
				required: true
			},
			{ name: 'is_recursive', label: () => m.f_is_recursive(), kind: 'checkbox' },
			{ name: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders', required: true }
		],
		filters: [
			{ field: 'role', label: () => m.f_role(), kind: 'fk', target: 'roles' },
			{ field: 'folder', label: () => m.f_folder(), kind: 'fk', target: 'folders' }
		],
		search: false,
		builtinReadOnly: true
	},
	'filtering-labels': {
		urlModel: 'filtering-labels',
		endpoint: 'filtering-labels',
		model: 'filteringlabel',
		singular: () => m.model_filteringlabel(),
		plural: () => m.model_filteringlabel_plural(),
		nameField: 'label',
		columns: [{ field: 'label', label: () => m.f_label(), sort: 'label' }, created],
		detail: [{ field: 'label', label: () => m.f_label() }, created, updated],
		fields: [{ name: 'label', label: () => m.f_label(), kind: 'text', required: true, maxLength: 36 }],
		filters: [],
		search: true,
		defaultOrdering: 'label'
	}
};

export function isUrlModel(value: string): value is UrlModel {
	return Object.hasOwn(REGISTRY, value);
}

export function getModel(urlModel: string): ModelDef | null {
	return isUrlModel(urlModel) ? REGISTRY[urlModel] : null;
}

/** LG-23: does the user hold `<verb>_<model>` on any folder? */
export function holdsAnywhere(permissions: Record<string, string[]> | undefined, codename: string): boolean {
	return (permissions?.[codename]?.length ?? 0) > 0;
}

/** Fields a form shows: create hides editOnly, edit hides createOnly. */
export function formFields(def: ModelDef, mode: 'create' | 'edit'): FieldDef[] {
	return def.fields.filter((f) => (mode === 'create' ? !f.editOnly : !f.createOnly));
}

/** How an object is named in a list of options or a heading (the API's `__str__`). */
export function labelOf(def: ModelDef, obj: Record<string, unknown>): string {
	if (def.urlModel === 'users') {
		const full = `${String(obj.first_name ?? '')} ${String(obj.last_name ?? '')}`.trim();
		return full ? `${full} <${String(obj.email)}>` : String(obj.email ?? '');
	}
	const value = obj[def.nameField];
	if (value && typeof value === 'object' && 'str' in value) return String((value as { str: unknown }).str);
	return String(value ?? obj.id ?? '');
}

/**
 * A list row's rights from current-user.permissions (LG-23), mirroring the API: the row's IAM folder
 * is the folder itself for domains, else its `folder`. Rows without one (users, roles, labels) live on
 * the root, which holding the permission anywhere covers (ADR-0008 rule 1). Builtin rows are read-only.
 */
export function rowCan(
	def: ModelDef,
	row: Record<string, unknown>,
	verb: 'change' | 'delete',
	permissions: Record<string, string[]> | undefined
): boolean {
	if (def.builtinReadOnly && row.builtin) return false;
	const ids = permissions?.[`${verb}_${def.model}`];
	if (!ids?.length) return false;
	const folder = def.urlModel === 'folders' ? row.id : (row.folder as { id?: string } | undefined)?.id;
	return typeof folder === 'string' ? ids.includes(folder) : true;
}
