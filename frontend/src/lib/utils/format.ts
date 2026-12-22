/** Display of a value by column kind: FKs by `str`, choices by label, dates in the locale (§11.2). */
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import type { Choice, Ref } from '#lib/types.ts';
import type { ColumnDef } from './crud.ts';

function refStr(value: unknown): string {
	return value && typeof value === 'object' && 'str' in value ? String((value as Ref).str) : '';
}

export function formatDate(value: unknown): string {
	if (typeof value !== 'string' || !value) return m.none();
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return m.none();
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function formatValue(col: ColumnDef, value: unknown, choices: Record<string, Choice[]> = {}): string {
	switch (col.kind) {
		case 'fk':
			return refStr(value) || m.none();
		case 'm2m':
			return Array.isArray(value) && value.length ? value.map(refStr).join(', ') : m.none();
		case 'codenames':
			return Array.isArray(value) && value.length ? value.join(', ') : m.none();
		case 'bool':
			return value ? m.yes() : m.no();
		case 'date':
			return formatDate(value);
		case 'choice': {
			const found = choices[col.choices ?? '']?.find((c) => c.value === value);
			return found?.label ?? (value ? String(value) : m.none());
		}
		default:
			return value === null || value === undefined || value === '' ? m.none() : String(value);
	}
}
