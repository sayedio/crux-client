import { expect, test, type Page } from '@playwright/test';
import { chooseOption, expectToast, pickDate, signIn, unique } from './support';

/** Fills the add-patient sheet that is already open. */
async function fillPatient(page: Page, name: string, severity = 'High') {
  const sheet = page.getByRole('dialog');
  await sheet.getByPlaceholder('Jane Doe').fill(name);
  await pickDate(page, /date of birth/i, { year: 1988, month: 3, day: 14 });
  await chooseOption(page, 'Sex', /female/i);
  await sheet.getByPlaceholder('+880 1712 345678').fill('+8801712345678');
  await chooseOption(page, 'Condition', /asthma/i);
  await sheet.getByRole('radiogroup', { name: 'Severity' }).getByText(severity, { exact: true }).click();
}

async function createPatient(page: Page, name: string) {
  await page
    .getByRole('button', { name: /^add patient$/i })
    .first()
    .click();
  await fillPatient(page, name);
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^add patient$/i })
    .click();
  await expectToast(page, 'Patient added');
}

async function openRowMenu(page: Page, rowText: string) {
  await page
    .getByRole('row')
    .filter({ hasText: rowText })
    .getByRole('button', { name: /actions for/i })
    .click();
}

async function deletePatient(page: Page, name: string) {
  await page.goto(`/patients?q=${encodeURIComponent(name)}`);
  await openRowMenu(page, name);
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete patient' }).click();
  await expectToast(page, 'Patient deleted');
}

test.describe('patients', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'admin');
  });

  test('creates, edits and deletes a patient', async ({ page }) => {
    const name = unique('Zed Patient');
    await page.goto('/patients');
    await createPatient(page, name);

    await page.goto(`/patients?q=${encodeURIComponent(name)}`);
    const row = page.getByRole('row').filter({ hasText: name });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Asthma');

    await openRowMenu(page, name);
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet.getByRole('heading', { name: 'Edit patient' })).toBeVisible();
    await sheet.getByRole('radiogroup', { name: 'Severity' }).getByText('Critical', { exact: true }).click();
    await sheet.getByRole('button', { name: /save changes/i }).click();
    await expectToast(page, 'Changes saved');
    await expect(page.getByRole('row').filter({ hasText: name })).toContainText('Critical');

    await deletePatient(page, name);
    await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(0);
  });

  test('blocks a patient with no condition and lists every problem', async ({ page }) => {
    await page.goto('/patients');
    await page
      .getByRole('button', { name: /^add patient$/i })
      .first()
      .click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('button', { name: /^add patient$/i }).click();
    await expect(sheet.getByText(/fix \d+ things? to continue/i)).toBeVisible();
    await sheet.getByRole('link', { name: /^Name:/ }).click();
    await expect(sheet.getByPlaceholder('Jane Doe')).toBeFocused();
  });

  test('keeps filters in the URL, restores them on reload and clears them in one click', async ({ page }) => {
    await page.goto('/patients');
    await page.getByRole('button', { name: /^Severity/ }).click();
    await page.getByRole('checkbox', { name: /critical/i }).click();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/severity=CRITICAL/);
    const rows = page.getByRole('row');
    await expect(rows.nth(1)).toContainText('Critical');

    await page.reload();
    await expect(page).toHaveURL(/severity=CRITICAL/);
    await expect(page.getByRole('row').nth(1)).toContainText('Critical');

    await page.getByRole('button', { name: 'Clear all' }).first().click();
    await expect(page).not.toHaveURL(/severity=/);
  });

  test('pages through results and sorts by a column', async ({ page }) => {
    await page.goto('/patients');
    await page.getByRole('button', { name: 'Next page' }).first().click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByRole('button', { name: /^Patient/ }).click();
    await expect(page).toHaveURL(/sort=/);
    await expect(page).not.toHaveURL(/page=2/);
  });

  test('adds a patient to a doctor, removes them with Undo, then adds them back as an existing patient', async ({
    page,
  }) => {
    const doctor = unique('Zed Roster');
    const patient = unique('Zed Linked');

    // A fresh doctor with an empty list.
    await page.goto('/doctors');
    await page
      .getByRole('button', { name: /^add doctor$/i })
      .first()
      .click();
    const sheet = page.getByRole('dialog');
    await sheet.getByPlaceholder('Arif Rahman').fill(doctor);
    await chooseOption(page, 'Specialization', /cardiology/i);
    await sheet.getByRole('combobox', { name: 'Hospital' }).click();
    await page.getByPlaceholder('Search or type a new name').fill('E2E General Hospital');
    await page.keyboard.press('Enter');
    await sheet.getByPlaceholder('+880 1712 345678').fill('+8801712345678');
    await sheet
      .getByPlaceholder('name@hospital.org')
      .fill(`${doctor.toLowerCase().replace(/\W+/g, '.')}@e2e.example.org`);
    await sheet.getByRole('button', { name: /^add doctor$/i }).click();
    await expectToast(page, 'Doctor added');

    await page.goto(`/doctors?q=${encodeURIComponent(doctor)}`);
    await page.getByRole('row').filter({ hasText: doctor }).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/doctors\/[^/]+$/);

    // New patient straight onto this doctor's list.
    await page.getByRole('button', { name: /^add patient/i }).click();
    await page.getByRole('menuitem', { name: 'New patient' }).click();
    await fillPatient(page, patient);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /^add patient$/i })
      .click();
    await expectToast(page, 'Patient added');
    const roster = page.getByRole('table', { name: /patients/i });
    await expect(roster.getByRole('row').filter({ hasText: patient })).toBeVisible();

    // Remove, then Undo.
    await openRowMenu(page, patient);
    await page.getByRole('menuitem', { name: 'Remove from list' }).click();
    await expect(roster.getByRole('row').filter({ hasText: patient })).toHaveCount(0);
    await page.locator('[data-sonner-toast]').getByRole('button', { name: 'Undo' }).click();
    await expect(roster.getByRole('row').filter({ hasText: patient })).toBeVisible();

    // Remove for good, then add back through "Existing patient".
    await openRowMenu(page, patient);
    await page.getByRole('menuitem', { name: 'Remove from list' }).click();
    await expect(roster.getByRole('row').filter({ hasText: patient })).toHaveCount(0);
    await page.getByRole('button', { name: /^add patient/i }).click();
    await page.getByRole('menuitem', { name: 'Existing patient' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: 'Patient' }).click();
    await page.getByPlaceholder(/type a name or a code/i).fill(patient);
    await page.getByRole('option', { name: new RegExp(patient) }).click();
    await dialog.getByRole('button', { name: /^add/i }).last().click();
    await expectToast(page, /added to dr\./i);
    await expect(roster.getByRole('row').filter({ hasText: patient })).toBeVisible();

    // Clean up: the patient first, then the doctor.
    await deletePatient(page, patient);
    await page.goto(`/doctors?q=${encodeURIComponent(doctor)}`);
    await openRowMenu(page, doctor);
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete doctor' }).click();
    await expectToast(page, 'Doctor deleted');
  });

  test('shows a patient with their care, doctors and history', async ({ page }) => {
    await page.goto('/patients');
    await page.getByRole('row').nth(1).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/patients\/[^/]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Care' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Doctors' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  });
});
