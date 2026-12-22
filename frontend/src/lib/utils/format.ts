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

/** A date-only value (`YYYY-MM-DD`, Spec §7.12) in the locale, without shifting it by time zone. */
export function formatDay(value: unknown): string {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return m.none();
	const date = new Date(`${value}T00:00:00Z`);
	if (Number.isNaN(date.getTime())) return m.none();
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

/** A whole percentage (0–100) in the locale; null shows as none ("—"). */
export function formatPercent(value: unknown): string {
	if (typeof value !== 'number') return m.none();
	return new Intl.NumberFormat(getLocale(), { style: 'percent', maximumFractionDigits: 0 }).format(
		value / 100
	);
}

/** A score with one decimal (§7.4); null shows as none. */
export function formatScore(value: unknown): string {
	if (typeof value !== 'number') return m.none();
	return new Intl.NumberFormat(getLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
		value
	);
}

function formatAmount(value: unknown): string {
	return typeof value === 'number' ? new Intl.NumberFormat(getLocale()).format(value) : '0';
}

export function formatValue(col: ColumnDef, value: unknown, choices: Record<string, Choice[]> = {}): string {
	switch (col.kind) {
		case 'cost': {
			if (!value || typeof value !== 'object') return m.none();
			const cost = value as { build?: unknown; run?: unknown };
			return m.cost_value({ build: formatAmount(cost.build), run: formatAmount(cost.run) });
		}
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
		case 'day':
			return formatDay(value);
		case 'percent':
			return formatPercent(value);
		case 'choice': {
			const found = choices[col.choices ?? '']?.find((c) => String(c.value) === String(value));
			return found?.label ?? (value ? String(value) : m.none());
		}
		default:
			return value === null || value === undefined || value === '' ? m.none() : String(value);
	}
}

/** A file size in the locale: bytes, kB or MB (powers of 1024, one decimal above bytes). */
export function formatBytes(value: unknown): string {
	if (typeof value !== 'number' || value < 0) return m.none();
	const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
	let size = value;
	let unit = 0;
	while (size >= 1024 && unit < units.length - 1) {
		size /= 1024;
		unit += 1;
	}
	return new Intl.NumberFormat(getLocale(), {
		style: 'unit',
		unit: units[unit],
		unitDisplay: 'short',
		maximumFractionDigits: unit === 0 ? 0 : 1
	}).format(size);
}
