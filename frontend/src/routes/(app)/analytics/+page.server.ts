import { m } from '#lib/paraglide/messages.js';
import type { PageServerLoad } from './$types';

/** The dashboard. Its analytics arrive with WBS 2.x/3.x; Phase 1 shows the next step only. */
export const load: PageServerLoad = ({ url }) => ({
	title: m.nav_dashboard(),
	welcome: url.searchParams.has('welcome')
});
