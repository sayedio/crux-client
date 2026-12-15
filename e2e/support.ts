import { expect, type Locator, type Page } from '@playwright/test';

export type Role = 'admin' | 'viewer' | 'superAdmin';

/** Demo accounts from the seeded API. Override them with the E2E_* variables for another database. */
const ACCOUNTS: Record<Role, { email: string; password: string }> = {
  admin: {
    email: process.env['E2E_ADMIN_EMAIL'] ?? 'admin@example.com',
    password: process.env['E2E_ADMIN_PASSWORD'] ?? 'Crux-Demo-Pass-2026-A',
  },
  viewer: {
    email: process.env['E2E_VIEWER_EMAIL'] ?? 'viewer@example.com',
    password: process.env['E2E_VIEWER_PASSWORD'] ?? 'Crux-Demo-Pass-2026-V',
  },
  superAdmin: {
    email: process.env['E2E_SUPER_ADMIN_EMAIL'] ?? 'superadmin@example.com',
    password: process.env['E2E_SUPER_ADMIN_PASSWORD'] ?? 'Local-Super-Admin-1',
  },
};

export const account = (role: Role) => ACCOUNTS[role];

export async function signIn(page: Page, role: Role = 'admin'): Promise<void> {
  const { email, password } = ACCOUNTS[role];
  await page.goto('/login');
  // Wait for hydration, so the click runs the React handler rather than a native form submit.
  await settle(page);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });
}

export async function setTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
}

/** Waits until the page stops fetching so screenshots and scans see settled content. */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

/** Picks a value in a Radix select by its field label. */
export async function chooseOption(page: Page, label: string | RegExp, option: string | RegExp) {
  await page.getByRole('combobox', { name: label }).click();
  await page.getByRole('option', { name: option }).first().click();
}

/** Picks a calendar date through the caption dropdowns, by field label. */
export async function pickDate(
  page: Page,
  label: string | RegExp,
  date: { year: number; month: number; day: number },
) {
  await page.getByRole('button', { name: label }).click();
  await page.getByRole('combobox', { name: /year/i }).selectOption(String(date.year));
  await page.getByRole('combobox', { name: /month/i }).selectOption(String(date.month - 1));
  const monthName = new Date(date.year, date.month - 1, 1).toLocaleString('en-US', { month: 'long' });
  const dayLabel = new RegExp(`${monthName} ${date.day}(st|nd|rd|th), ${date.year}`);
  await page.getByRole('button', { name: dayLabel }).click();
}

/** A name that is unique per run, so repeated runs against one database never collide. */
export const unique = (prefix: string): string => `${prefix} ${Date.now().toString(36).toUpperCase()}`;

export async function expectToast(page: Page | Locator, text: string | RegExp) {
  await expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();
}
