/** LG-23 — the sidebar shows what the API would allow, in the docs/12 order. */
import { describe, expect, it } from 'vitest';
import { NAV, isAuditeeOnly, isCurrent, visibleFooter, visibleNav } from '../src/lib/utils/navData.ts';

const user = (roles: string[], codenames: string[]) => ({
	roles,
	permissions: Object.fromEntries(codenames.map((c) => [c, ['f1']]))
});

const hrefs = (u: ReturnType<typeof user>) =>
	visibleNav(u).flatMap((g) =>
		g.items.flatMap((i) => (i.children ? i.children.map((c) => c.href) : [i.href]))
	);

describe('navData', () => {
	it('keeps the binding group order', () => {
		expect(NAV.map((g) => g.id)).toEqual([
			'workspace',
			'compliance',
			'risk',
			'controls',
			'catalog',
			'administration'
		]);
		expect(NAV.at(-1)?.pinned).toBe(true);
	});

	it('administrator sees every Phase 1 item', () => {
		const admin = user(
			['Administrator'],
			['view_folder', 'view_perimeter', 'view_user', 'view_usergroup', 'view_roleassignment', 'view_role']
		);
		expect(hrefs(admin)).toEqual([
			'/analytics',
			'/my-assignments',
			'/folders',
			'/perimeters',
			'/users',
			'/user-groups',
			'/role-assignments',
			'/roles'
		]);
	});

	it('analyst sees only what it may view (exit gate)', () => {
		const analyst = user(['Analyst'], ['view_folder', 'view_perimeter']);
		expect(hrefs(analyst)).toEqual(['/analytics', '/my-assignments', '/folders', '/perimeters']);
	});

	it('a parent appears only with a visible child and links to it', () => {
		const groupsOnly = user(['Reader'], ['view_usergroup']);
		const admin = visibleNav(groupsOnly).find((g) => g.id === 'administration');
		expect(admin?.items).toHaveLength(1);
		expect(admin?.items[0]?.href).toBe('/user-groups');
	});

	it('lists the catalog in the docs/12 order for everyone who can view it', () => {
		const reader = user(
			['Reader'],
			['view_storedlibrary', 'view_framework', 'view_referencecontrol', 'view_threat', 'view_riskmatrix']
		);
		const catalog = visibleNav(reader).find((g) => g.id === 'catalog');
		expect(catalog?.items.map((i) => i.href)).toEqual([
			'/libraries',
			'/frameworks',
			'/reference-controls',
			'/threats',
			'/risk-matrices'
		]);
	});

	it('lists Audits under Compliance for those who can view audits', () => {
		const analyst = user(['Analyst'], ['view_complianceassessment']);
		const compliance = visibleNav(analyst).find((g) => g.id === 'compliance');
		expect(compliance?.items.map((i) => i.href)).toEqual(['/compliance-assessments']);
		expect(hrefs(user(['Reader'], ['view_perimeter']))).not.toContain('/compliance-assessments');
	});

	it('an auditee sees only My assignments and the footer', () => {
		const auditee = user(['Auditee'], ['view_perimeter']);
		expect(isAuditeeOnly(auditee)).toBe(true);
		expect(hrefs(auditee)).toEqual(['/my-assignments']);
		expect(visibleFooter(auditee).map((i) => i.href)).toEqual(['/settings', '/help']);
	});

	it('a permission with no folder does not count', () => {
		expect(hrefs({ roles: ['Reader'], permissions: { view_perimeter: [] } })).toEqual([
			'/analytics',
			'/my-assignments'
		]);
	});

	it('marks the current page and the pages under it', () => {
		expect(isCurrent('/perimeters', '/perimeters')).toBe(true);
		expect(isCurrent('/perimeters', '/perimeters/1/edit')).toBe(true);
		expect(isCurrent('/users', '/user-groups')).toBe(false);
	});
});

/** FR-PLT-04 / UAT-PLT-05: a module switched off disappears from the sidebar; the rest stays. */
describe('feature flags', () => {
	const all = Object.fromEntries(
		[
			'complianceassessment',
			'requirementassignment',
			'evidence',
			'riskassessment',
			'riskscenario',
			'vulnerability',
			'appliedcontrol',
			'asset'
		].map((m) => [`view_${m}`, ['f1']])
	);
	const analyst = { roles: ['Analyst'], permissions: all };
	const shown = (flags: Record<string, boolean>) =>
		visibleNav(analyst, flags).flatMap((g) => g.items.map((i) => i.href));

	it('hides only the switched-off module', () => {
		expect(shown({})).toEqual(expect.arrayContaining(['/risk-assessments', '/risk-scenarios', '/assets']));
		const noRisk = shown({ risk: false });
		expect(noRisk).not.toContain('/risk-assessments');
		expect(noRisk).not.toContain('/risk-scenarios');
		expect(noRisk).toEqual(
			expect.arrayContaining(['/vulnerabilities', '/applied-controls', '/compliance-assessments'])
		);
		const noCompliance = shown({ compliance: false });
		expect(noCompliance).not.toContain('/compliance-assessments');
		expect(noCompliance).not.toContain('/my-assignments');
		expect(noCompliance).not.toContain('/requirement-assignments');
	});
});

/** UAT-UI-01: the user directory permission (pickers) alone does not open user administration. */
describe('users item', () => {
	it('needs view_usergroup as well as view_user', () => {
		const reader = {
			roles: ['Reader'],
			permissions: { view_user: ['f1'], view_role: ['f1'], view_folder: ['f1'] }
		};
		const analyst = { roles: ['Analyst'], permissions: { view_user: ['f1'], view_usergroup: ['f1'] } };
		const links = (u: typeof reader | typeof analyst) =>
			visibleNav(u).flatMap((g) =>
				g.items.flatMap((i) => (i.children ? i.children.map((c) => c.href) : [i.href]))
			);
		expect(links(reader)).not.toContain('/users');
		expect(links(reader)).not.toContain('/user-groups');
		expect(links(analyst)).toEqual(expect.arrayContaining(['/users', '/user-groups']));
	});
});
