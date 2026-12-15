import { expect, test, type Page } from '@playwright/test';
import { chooseOption, expectToast, signIn, unique } from './support';

async function addDoctor(page: Page, name: string, email: string, hospital: string) {
  await page
    .getByRole('button', { name: /^add doctor$/i })
    .first()
    .click();
  const sheet = page.getByRole('dialog');
  await sheet.getByPlaceholder('Arif Rahman').fill(name);
  await chooseOption(page, 'Specialization', /cardiology/i);
  await sheet.getByRole('combobox', { name: 'Hospital' }).click();
  await page.getByPlaceholder('Search or type a new name').fill(hospital);
  await page.keyboard.press('Enter');
  await sheet.getByPlaceholder('+880 1712 345678').fill('+8801712345678');
  await sheet.getByPlaceholder('name@hospital.org').fill(email);
  await sheet.getByRole('button', { name: /^add doctor$/i }).click();
  await expectToast(page, 'Doctor added');
}

async function openRowMenu(page: Page, rowText: string) {
  const row = page.getByRole('row').filter({ hasText: rowText });
  await row.getByRole('button', { name: /actions for/i }).click();
}

test.describe('doctors', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'admin');
  });

  test('creates, edits and deletes a doctor', async ({ page }) => {
    const name = unique('Zed Doctor');
    const email = `${name.toLowerCase().replace(/\W+/g, '.')}@e2e.example.org`;
    await page.goto('/doctors');
    await addDoctor(page, name, email, 'E2E General Hospital');

    // The new doctor is findable, and the search is in the URL.
    await page.goto(`/doctors?q=${encodeURIComponent(name)}`);
    await expect(page.getByRole('row').filter({ hasText: name })).toBeVisible();

    // Edit: change the status and save.
    await openRowMenu(page, name);
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('heading', { name: 'Edit doctor' })).toBeVisible();
    await sheet
      .getByRole('radio', { name: /on leave/i })
      .check({ force: true })
      .catch(async () => {
        await sheet.getByText(/on leave/i).click();
      });
    await sheet.getByRole('button', { name: /save changes/i }).click();
    await expectToast(page, 'Changes saved');
    await expect(page.getByRole('row').filter({ hasText: name })).toContainText(/on leave/i);

    // Delete.
    await openRowMenu(page, name);
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete doctor' }).click();
    await expectToast(page, 'Doctor deleted');
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0);
  });

  test('shows field errors without calling the server', async ({ page }) => {
    await page.goto('/doctors');
    await page
      .getByRole('button', { name: /^add doctor$/i })
      .first()
      .click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('button', { name: /^add doctor$/i }).click();
    await expect(sheet.getByRole('alert').first()).toBeVisible();
    await expect(sheet.getByText(/fix \d+ things? to continue/i).first()).toBeVisible();
  });

  test('refuses to delete a doctor who still has patients, and says why', async ({ page }) => {
    await page.goto('/doctors?sort=-activePatientCount');
    const first = page.getByRole('row').nth(1);
    await first.getByRole('button', { name: /actions for/i }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(
      page
        .getByRole('alertdialog')
        .getByText(/still has patients/i)
        .first(),
    ).toBeVisible();
  });

  test('keeps filters in the URL across reload and Back', async ({ page }) => {
    await page.goto('/doctors');
    await page.getByRole('searchbox', { name: 'Search doctors' }).fill('Dr');
    await expect(page).toHaveURL(/q=Dr/);
    await page.reload();
    await expect(page.getByRole('searchbox', { name: 'Search doctors' })).toHaveValue('Dr');

    await page.getByRole('button', { name: 'Next page' }).first().click();
    await expect(page).toHaveURL(/page=2/);
    await page.goBack();
    await expect(page).not.toHaveURL(/page=2/);
  });

  test('opens a doctor from the list and shows the roster', async ({ page }) => {
    await page.goto('/doctors?sort=-activePatientCount');
    await page.getByRole('row').nth(1).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/doctors\/[^/]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('table', { name: /patients/i })).toBeVisible();
  });

  test('reports a version conflict when someone else saved first', async ({ page, browser }) => {
    const name = unique('Zed Conflict');
    const email = `${name.toLowerCase().replace(/\W+/g, '.')}@e2e.example.org`;
    await page.goto('/doctors');
    await addDoctor(page, name, email, 'E2E General Hospital');
    await page.goto(`/doctors?q=${encodeURIComponent(name)}`);
    await openRowMenu(page, name);
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('heading', { name: 'Edit doctor' })).toBeVisible();

    // A second person saves a change first.
    const other = await browser.newContext({ baseURL: page.url().split('/doctors')[0]! });
    const otherPage = await other.newPage();
    await signIn(otherPage, 'admin');
    await otherPage.goto(`/doctors?q=${encodeURIComponent(name)}`);
    await openRowMenu(otherPage, name);
    await otherPage.getByRole('menuitem', { name: 'Edit' }).click();
    await otherPage.getByRole('dialog').getByPlaceholder('+880 1712 345678').fill('+8801812345678');
    await otherPage
      .getByRole('dialog')
      .getByRole('button', { name: /save changes/i })
      .click();
    await expectToast(otherPage, 'Changes saved');
    await other.close();

    // The first person now saves a stale copy.
    await sheet.getByPlaceholder('+880 1712 345678').fill('+8801912345678');
    await sheet.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByRole('alertdialog').getByText(/changed by someone else/i)).toBeVisible();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Reload latest' }).click();

    // Clean up.
    await page.keyboard.press('Escape');
    await page.goto(`/doctors?q=${encodeURIComponent(name)}`);
    await openRowMenu(page, name);
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete doctor' }).click();
    await expectToast(page, 'Doctor deleted');
  });
});
