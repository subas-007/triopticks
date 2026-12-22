import { expect, type Page } from '@playwright/test';
import { pick, type World } from './world.ts';

/** Create an audit through the generic Add dialog and open it; returns its URL. */
export async function createAudit(page: Page, w: World, name: string): Promise<string> {
	await page.goto('/compliance-assessments');
	await page
		.getByRole('button', { name: /^Add audit/i })
		.first()
		.click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill(name);
	await pick(dialog, 'Perimeter', w.perimeter.name, w.perimeter.name);
	await pick(dialog, 'Framework', w.framework.name.slice(0, 4), w.framework.name);
	await dialog.getByRole('button', { name: 'Save' }).click();
	await expect(dialog).toBeHidden();
	await page.getByRole('link', { name: `View ${name}`, exact: true }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
	return page.url();
}

/** Set a requirement's result on its page and save (the page's own Save). */
export async function answer(
	page: Page,
	href: string,
	result: string,
	observation = 'Checked'
): Promise<void> {
	await page.goto(href);
	await page.getByRole('radio', { name: result, exact: true }).check({ force: true });
	await page.getByLabel('Observation').fill(observation);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByText('Changes saved.')).toBeVisible();
}
