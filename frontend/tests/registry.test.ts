import { describe, expect, it } from 'vitest';
import { REGISTRY } from '../src/lib/utils/crud.ts';

/** Lists key their filters, columns and fields by name: a duplicate breaks the page at runtime. */
describe('registry keys', () => {
	for (const [key, def] of Object.entries(REGISTRY)) {
		it(`${key} has unique filters, columns, detail rows and fields`, () => {
			for (const names of [
				def.filters.map((f) => f.field),
				def.columns.map((c) => c.field),
				def.detail.map((c) => c.field),
				def.fields.map((f) => f.name)
			]) {
				expect(names.length).toBe(new Set(names).size);
			}
		});
	}
});
