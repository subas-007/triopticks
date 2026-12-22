/** zod schemas built from the registry, one per model and mode (Spec §11.2 ModelForm). */
import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';
import type { ApiObject, Ref } from '#lib/types.ts';
import { formFields, type FieldDef, type ModelDef } from './crud.ts';

const cache = new Map<string, z.ZodObject>();

function fieldSchema(field: FieldDef, mode: 'create' | 'edit'): z.ZodType {
	const required = field.required ?? false;
	switch (field.kind) {
		case 'checkbox':
			return z.boolean().default(false);
		case 'number':
			return required ? z.number({ error: () => m.required() }) : z.number().optional();
		case 'm2m':
		case 'codenames': {
			const arr = z.array(z.string());
			return (required ? arr.min(1, { error: () => m.required() }) : arr).default([]);
		}
		case 'date': {
			const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: () => m.invalid_date() });
			return required ? day : z.union([z.literal(''), day]).default('');
		}
		case 'email': {
			const email = z.email({ error: () => m.invalid_email() });
			return required ? email : z.union([z.literal(''), email]).default('');
		}
		case 'password':
			// Optional on create: a user without one signs in only after an administrator sets it.
			return mode === 'create' && !required
				? z.union([z.literal(''), z.string().min(12, { error: () => m.password_too_short() })]).default('')
				: z.string().min(12, { error: () => m.password_too_short() });
		default: {
			let s = z.string();
			if (field.maxLength)
				s = s.max(field.maxLength, { error: () => m.too_long({ max: field.maxLength ?? 0 }) });
			return required ? s.trim().min(1, { error: () => m.required() }) : s.default('');
		}
	}
}

export function schemaFor(def: ModelDef, mode: 'create' | 'edit'): z.ZodObject {
	const key = `${def.urlModel}:${mode}`;
	const hit = cache.get(key);
	if (hit) return hit;
	const shape: Record<string, z.ZodType> = {};
	for (const field of formFields(def, mode)) shape[field.name] = fieldSchema(field, mode);
	const schema = z.object(shape);
	cache.set(key, schema);
	return schema;
}

function isRef(value: unknown): value is Ref {
	return typeof value === 'object' && value !== null && 'id' in value;
}

/** API object → form values: refs become ids. Also returns the labels of those refs. */
export function toFormValues(
	def: ModelDef,
	obj: ApiObject
): { values: Record<string, unknown>; refs: Record<string, string> } {
	const values: Record<string, unknown> = {};
	const refs: Record<string, string> = {};
	for (const field of formFields(def, 'edit')) {
		const raw = field.path ? nested(obj, field.path) : obj[field.name];
		if (field.kind === 'fk') {
			values[field.name] = isRef(raw) ? raw.id : '';
			if (isRef(raw)) refs[raw.id] = raw.str;
		} else if (field.kind === 'm2m') {
			const list = Array.isArray(raw) ? raw.filter(isRef) : [];
			values[field.name] = list.map((r) => r.id);
			for (const r of list) refs[r.id] = r.str;
		} else if (field.kind === 'codenames') {
			values[field.name] = Array.isArray(raw) ? raw.map(String) : [];
		} else if (field.kind === 'checkbox') {
			values[field.name] = Boolean(raw);
		} else if (field.kind === 'select') {
			// Choice values may be integers (priority); the form holds them as text, like the options.
			values[field.name] = raw === null || raw === undefined ? '' : String(raw);
		} else {
			values[field.name] = raw ?? '';
		}
	}
	return { values, refs };
}

/** Form values → API payload: empty optional values are left out, or null for an optional FK on edit. */
export function toPayload(
	def: ModelDef,
	mode: 'create' | 'edit',
	data: Record<string, unknown>
): Record<string, unknown> {
	const payload: Record<string, unknown> = {};
	const groups: Record<string, Record<string, unknown>> = {};
	for (const field of formFields(def, mode)) {
		const value = data[field.name];
		if (field.path) {
			// Members of a JSON field travel together: {cost: {build, run}}; all empty clears it on edit.
			const [key, member] = field.path;
			groups[key] ??= {};
			if (value !== '' && value !== undefined && value !== null) groups[key][member] = value;
			continue;
		}
		if (value === '' || value === undefined) {
			// Clearing a text on edit is a change; an optional nullable FK is sent as null.
			if (mode === 'edit' && (field.kind === 'text' || field.kind === 'textarea')) payload[field.name] = '';
			else if (field.kind === 'fk' && field.nullable) payload[field.name] = null;
			else if (mode === 'edit' && field.kind === 'select' && field.nullable) payload[field.name] = null;
			else if (mode === 'edit' && field.kind === 'select' && field.blank) payload[field.name] = '';
			else if (mode === 'edit' && field.kind === 'date') payload[field.name] = null;
			continue;
		}
		payload[field.name] = value;
	}
	for (const [key, members] of Object.entries(groups)) {
		if (Object.keys(members).length) payload[key] = members;
		else if (mode === 'edit') payload[key] = null;
	}
	return payload;
}

function nested(obj: ApiObject, [key, member]: [string, string]): unknown {
	const holder = obj[key];
	return holder && typeof holder === 'object' ? (holder as Record<string, unknown>)[member] : undefined;
}
