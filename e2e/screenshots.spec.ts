import path from 'node:path';
import { test, type Page } from '@playwright/test';
import { chooseOption, pickDate, setTheme, settle, signIn } from './support';

/**
 * Captures the README "Visual Evidence" set: seven views at desktop (1440x900) and mobile (390x844),
 * in light and dark, into docs/screenshots/{page}-{viewport}-{theme}.png.
 *
 *   pnpm screenshots
 */
const OUT = path.join(process.cwd(), 'docs', 'screenshots');

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
} as const;

type ViewportName = keyof typeof VIEWPORTS;
type Theme = 'light' | 'dark';

async function shot(page: Page, name: string, viewport: ViewportName, theme: Theme, fullPage = false) {
  await page.waitForTimeout(700);
  const file = path.join(OUT, `${name}-${viewport}-${theme}.png`);
  if (fullPage && viewport === 'desktop') {
    // The sidebar is pinned to the viewport, so stretch it to the page height for a full-page capture.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.addStyleTag({
      content: `aside[aria-label="Primary"] { height: ${height}px !important; bottom: auto !important; }`,
    });
    await page.screenshot({ path: file, fullPage: true });
    return;
  }
  await page.screenshot({ path: file, fullPage });
}

for (const viewport of Object.keys(VIEWPORTS) as ViewportName[]) {
  for (const theme of ['light', 'dark'] as const) {
    test.describe(`screenshots ${viewport} ${theme}`, () => {
      test.use({
        viewport: VIEWPORTS[viewport],
        colorScheme: theme,
        deviceScaleFactor: viewport === 'mobile' ? 2 : 1,
        isMobile: viewport === 'mobile',
        hasTouch: viewport === 'mobile',
        reducedMotion: 'reduce',
      });

      test.beforeEach(async ({ page }) => {
        await setTheme(page, theme);
      });

      test('login', async ({ page }) => {
        await page.goto('/login');
        await settle(page);
        await shot(page, 'login', viewport, theme);
      });

      test('portal views', async ({ page }) => {
        test.setTimeout(180_000);
        await signIn(page, 'admin');

        await page.goto('/dashboard');
        await settle(page);
        await page.waitForTimeout(1200);
        await shot(page, 'dashboard', viewport, theme, true);

        await page.goto('/doctors');
        await settle(page);
        await shot(page, 'doctors', viewport, theme);

        await page.goto('/doctors?sort=-activePatientCount&status=ACTIVE');
        await settle(page);
        await page.locator('a[href^="/doctors/"]:visible').first().click();
        await page.waitForURL(/\/doctors\/[^/]+$/);
        await settle(page);
        await shot(page, 'doctor-detail', viewport, theme, true);

        // Patients with the filters open.
        await page.goto('/patients?severity=HIGH,CRITICAL');
        await settle(page);
        if (viewport === 'desktop') {
          await page.getByRole('button', { name: /^Care status/ }).click();
        } else {
          await page.getByRole('button', { name: /^Filters/ }).click();
        }
        await shot(page, 'patients', viewport, theme);
        await page.keyboard.press('Escape');

        await page.goto('/patients?q=Imran+Chowdhury');
        await settle(page);
        await page.locator('a[href^="/patients/"]:visible').first().click();
        await page.waitForURL(/\/patients\/[^/]+$/);
        await settle(page);
        await shot(page, 'patient-detail', viewport, theme, true);

        // The add-patient sheet, part filled.
        await page.goto('/patients?sheet=new');
        const sheet = page.getByRole('dialog');
        await sheet.getByPlaceholder('Jane Doe').fill('Nadia Karim');
        await pickDate(page, /date of birth/i, { year: 1991, month: 6, day: 12 });
        await chooseOption(page, 'Sex', /female/i);
        await sheet.getByPlaceholder('+880 1712 345678').fill('+8801712345678');
        await chooseOption(page, 'Condition', /asthma/i);
        await sheet.getByRole('radiogroup', { name: 'Severity' }).getByText('Moderate', { exact: true }).click();
        await shot(page, 'add-patient', viewport, theme);
      });
    });
  }
}
