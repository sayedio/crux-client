import { expect, test } from '@playwright/test';
import { signIn } from './support';

test.describe('keyboard and command palette', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'admin');
  });

  test('"/" focuses the search box and "g" then a letter jumps between sections', async ({ page }) => {
    await page.goto('/doctors');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('/');
    await expect(page.getByRole('searchbox', { name: 'Search doctors' })).toBeFocused();

    await page.keyboard.press('Escape');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('g');
    await page.keyboard.press('p');
    await expect(page).toHaveURL(/\/patients/);
    await page.keyboard.press('g');
    await page.keyboard.press('h');
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('"n" opens the add sheet on a list page', async ({ page }) => {
    await page.goto('/patients');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('n');
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Add patient' })).toBeVisible();
  });

  test('Ctrl+K opens the palette, finds a doctor and opens them', async ({ page }) => {
    await page.goto('/dashboard');
    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog', { name: /search and commands/i });
    await expect(palette).toBeVisible();
    await palette.getByPlaceholder(/search doctors, patients/i).fill('Walker');
    const option = palette.getByRole('option').first();
    await expect(option).toBeVisible();
    await option.click();
    await expect(page).toHaveURL(/\/(doctors|patients)\/[^/]+$/);
  });

  test('"?" lists the shortcuts and Escape closes them', async ({ page }) => {
    await page.goto('/dashboard');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('?');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('does not hijack typing inside a field', async ({ page }) => {
    await page.goto('/patients');
    const search = page.getByRole('searchbox', { name: /search patients/i });
    await search.fill('');
    await search.type('gpn/?');
    await expect(search).toHaveValue('gpn/?');
    await expect(page).toHaveURL(/\/patients/);
  });
});

test('shows an offline notice and recovers', async ({ page, context }) => {
  await signIn(page, 'admin');
  await page.goto('/doctors');
  await context.setOffline(true);
  await expect(page.getByText(/you are offline|offline/i).first()).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/back online/i).first()).toBeVisible();
});
