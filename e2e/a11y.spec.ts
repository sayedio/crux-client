import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { setTheme, settle, signIn } from './support';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const PUBLIC_PAGES = [{ name: 'login', path: '/login' }];

const PORTAL_PAGES = [
  { name: 'dashboard', path: '/dashboard' },
  { name: 'doctors', path: '/doctors' },
  { name: 'patients', path: '/patients' },
  { name: 'settings profile', path: '/settings' },
  { name: 'settings users', path: '/settings/users' },
  { name: 'settings vocabularies', path: '/settings/vocabularies' },
  { name: 'settings activity', path: '/settings/activity' },
];

for (const theme of ['light', 'dark'] as const) {
  test.describe(`accessibility (${theme})`, () => {
    for (const { name, path } of PUBLIC_PAGES) {
      test(`${name} has no detectable violations`, async ({ page }) => {
        await setTheme(page, theme);
        await page.goto(path);
        await settle(page);
        const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(
          results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
        ).toEqual([]);
      });
    }

    test.describe('signed in', () => {
      test.beforeEach(async ({ page }) => {
        await setTheme(page, theme);
        await signIn(page, 'superAdmin');
      });

      for (const { name, path } of PORTAL_PAGES) {
        test(`${name} has no detectable violations`, async ({ page }) => {
          await page.goto(path);
          await settle(page);
          const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
          ).toEqual([]);
        });
      }

      test('a doctor and a patient page have no detectable violations', async ({ page }) => {
        await page.goto('/doctors');
        await page.getByRole('row').nth(1).getByRole('link').first().click();
        await page.waitForURL(/\/doctors\/[^/]+$/);
        await settle(page);
        let results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(results.violations.map((v) => v.id)).toEqual([]);

        await page.goto('/patients');
        await page.getByRole('row').nth(1).getByRole('link').first().click();
        await page.waitForURL(/\/patients\/[^/]+$/);
        await settle(page);
        results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(results.violations.map((v) => v.id)).toEqual([]);
      });

      test('the add-patient sheet and its error state have no detectable violations', async ({ page }) => {
        await page.goto('/patients?sheet=new');
        const sheet = page.getByRole('dialog');
        await expect(sheet).toBeVisible();
        await sheet.getByRole('button', { name: /^add patient$/i }).click();
        await expect(sheet.getByText(/fix \d+ things? to continue/i)).toBeVisible();
        const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(
          results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
        ).toEqual([]);
      });
    });
  });
}
