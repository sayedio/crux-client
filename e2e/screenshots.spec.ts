import path from 'node:path';
import { test, type Page } from '@playwright/test';
import { chooseOption, pickDate, setTheme, settle, signIn } from './support';

/**
 * Captures the README "Visual Evidence" set into docs/screenshots/{view}-{viewport}-{theme}.png.
 * A curated set rather than every view in every mode: each image shows something the others do not.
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
type View =
  'landing' | 'login' | 'dashboard' | 'doctor-detail' | 'patients' | 'patient-detail' | 'add-patient';

/** Which views to capture in each viewport and theme. */
const PLAN: { viewport: ViewportName; theme: Theme; views: View[] }[] = [
  {
    viewport: 'desktop',
    theme: 'light',
    views: ['landing', 'login', 'dashboard', 'doctor-detail', 'patient-detail', 'add-patient'],
  },
  { viewport: 'desktop', theme: 'dark', views: ['dashboard', 'patients'] },
  { viewport: 'mobile', theme: 'light', views: ['landing', 'dashboard', 'patients'] },
  { viewport: 'mobile', theme: 'dark', views: ['doctor-detail'] },
];

const FULL_PAGE: ReadonlySet<View> = new Set(['dashboard', 'doctor-detail', 'patient-detail']);
const PUBLIC: ReadonlySet<View> = new Set(['landing', 'login']);

async function shot(page: Page, name: View, viewport: ViewportName, theme: Theme) {
  await page.waitForTimeout(700);
  const file = path.join(OUT, `${name}-${viewport}-${theme}.png`);
  // Mobile shows one screen, as a phone would; desktop detail views capture the whole page.
  if (viewport === 'mobile' || !FULL_PAGE.has(name)) {
    await page.screenshot({ path: file });
    return;
  }
  // Grow the viewport to the page height and let the layout settle before capturing. A plain
  // fullPage capture resizes mid-shot and catches the responsive charts before they re-measure.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: VIEWPORTS[viewport].width, height });
  await page.waitForTimeout(800);
  await page.screenshot({ path: file });
  await page.setViewportSize(VIEWPORTS[viewport]);
}

async function open(page: Page, view: View, viewport: ViewportName) {
  switch (view) {
    case 'landing':
      await page.goto('/');
      break;
    case 'login':
      await page.goto('/login');
      break;
    case 'dashboard':
      await page.goto('/dashboard');
      await settle(page);
      await page.waitForTimeout(1200);
      return;
    case 'doctor-detail':
      await page.goto('/doctors?sort=-activePatientCount&status=ACTIVE');
      await settle(page);
      await page.locator('a[href^="/doctors/"]:visible').first().click();
      await page.waitForURL(/\/doctors\/[^/]+$/);
      break;
    case 'patients':
      await page.goto('/patients?severity=HIGH,CRITICAL');
      await settle(page);
      await page.getByRole('button', { name: viewport === 'desktop' ? /^Care status/ : /^Filters/ }).click();
      return;
    case 'patient-detail':
      await page.goto('/patients?sort=-intakeDate');
      await settle(page);
      await page.locator('a[href^="/patients/"]:visible').first().click();
      await page.waitForURL(/\/patients\/[^/]+$/);
      break;
    case 'add-patient': {
      await page.goto('/patients?sheet=new');
      const sheet = page.getByRole('dialog');
      await sheet.getByPlaceholder('Jane Doe').fill('Nadia Karim');
      await pickDate(page, /date of birth/i, { year: 1991, month: 6, day: 12 });
      await chooseOption(page, 'Sex', /female/i);
      await sheet.getByPlaceholder('+880 1712 345678').fill('+8801712345678');
      await chooseOption(page, 'Condition', /asthma/i);
      await sheet
        .getByRole('radiogroup', { name: 'Severity' })
        .getByText('Moderate', { exact: true })
        .click();
      return;
    }
  }
  await settle(page);
}

for (const { viewport, theme, views } of PLAN) {
  test.describe(`screenshots ${viewport} ${theme}`, () => {
    test.use({
      viewport: VIEWPORTS[viewport],
      colorScheme: theme,
      deviceScaleFactor: viewport === 'mobile' ? 2 : 1,
      isMobile: viewport === 'mobile',
      hasTouch: viewport === 'mobile',
      reducedMotion: 'reduce',
    });

    test('views', async ({ page }) => {
      test.setTimeout(180_000);
      await setTheme(page, theme);
      let signedIn = false;
      for (const view of views) {
        if (!PUBLIC.has(view) && !signedIn) {
          await signIn(page, 'admin');
          signedIn = true;
        }
        await open(page, view, viewport);
        await shot(page, view, viewport, theme);
        await page.keyboard.press('Escape');
      }
    });
  });
}
