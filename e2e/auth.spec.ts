import { expect, test } from '@playwright/test';
import { account, signIn } from './support';

test.describe('authentication', () => {
  test('sends a signed-out visitor to the sign-in page and back after signing in', async ({ page }) => {
    await page.goto('/patients?severity=CRITICAL');
    await expect(page).toHaveURL(/\/login\?next=/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    const { email, password } = account('admin');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/patients\?severity=CRITICAL/);
    await expect(page.getByRole('heading', { name: 'Patients' })).toBeVisible();
  });

  test('explains a wrong password without saying which half was wrong', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(account('admin').email);
    await page.getByLabel('Password', { exact: true }).fill('not-the-password-1');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('alert').filter({ hasText: /incorrect|invalid|check/i })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('validates the form before calling the server', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Enter your password')).toBeVisible();
  });

  test('reveals and hides the password', async ({ page }) => {
    await page.goto('/login');
    const password = page.getByLabel('Password', { exact: true });
    await password.fill('Something-1');
    await expect(password).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password).toHaveAttribute('type', 'text');
  });

  test('signs out and protects the portal afterwards', async ({ page }) => {
    await signIn(page, 'admin');
    await page
      .getByRole('button', { name: /account menu/i })
      .first()
      .click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/doctors');
    await expect(page).toHaveURL(/\/login/);
  });

  test('keeps the theme choice across a reload', async ({ page }) => {
    await signIn(page, 'admin');
    await page.getByRole('button', { name: 'Switch to dark theme' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});

test.describe('viewer role', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'viewer');
  });

  test('can read everything and sees no write controls', async ({ page }) => {
    await page.goto('/doctors');
    await expect(page.getByRole('heading', { name: 'Doctors' })).toBeVisible();
    await expect(page.getByRole('button', { name: /add doctor/i })).toHaveCount(0);
    await page.goto('/patients');
    await expect(page.getByRole('button', { name: /add patient/i })).toHaveCount(0);
  });

  test('gets a clear 403 panel on admin routes instead of a broken page', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.getByText(/don.t have access|not allowed|permission/i).first()).toBeVisible();
  });
});
