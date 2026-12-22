/** E2E-3 without the dashboard part (Gate G2): a gap becomes a linked to-do control. */
import { expect, test } from '@playwright/test';
import { createAudit } from './helpers.ts';
import { login, world } from './world.ts';

test('create a control from a gap', async ({ page }) => {
	const w = world();
	await login(page, w.users.analyst);
	await createAudit(page, w, `Gap audit ${w.run}`);
	await page.locator('a[href^="/requirement-assessments/"]').first().click();
	await page.getByRole('radio', { name: 'Non compliant', exact: true }).check({ force: true });
	await page.getByRole('button', { name: 'Create control from gap' }).click();
	const dialog = page.getByRole('dialog');
	const control = `Remediate ${w.run}`;
	await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill(control);
	await dialog.getByLabel('ETA').fill('2020-01-31');
	await dialog.getByRole('button', { name: 'Create and link' }).click();
	await expect(dialog).toBeHidden();
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByText('Changes saved.')).toBeVisible();
	await page.getByRole('link', { name: control }).click();
	await expect(page.getByText('To do', { exact: true })).toBeVisible();
	await expect(page.getByText('(overdue)')).toBeVisible();
	await expect(page.getByRole('table')).toContainText('Non compliant');
});
