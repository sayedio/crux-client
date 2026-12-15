// Dev helper: node scripts/shot.mjs <path> <out.png> [light|dark] [desktop|mobile] [--auth] [--full]
import { chromium } from '@playwright/test';

const [, , path = '/login', out = 'shot.png', theme = 'light', size = 'desktop', ...flags] = process.argv;
const base = process.env.BASE_URL ?? 'http://localhost:3100';
const viewport = size === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport,
  deviceScaleFactor: size === 'mobile' ? 2 : 1,
  colorScheme: theme,
  isMobile: size === 'mobile',
});
await context.addInitScript((t) => localStorage.setItem('theme', t), theme);
const page = await context.newPage();

if (flags.includes('--auth')) {
  await page.goto(`${base}/login`);
  await page.getByLabel('Email', { exact: true }).fill(process.env.SHOT_EMAIL ?? 'admin@example.com');
  await page.getByLabel('Password', { exact: true }).fill(process.env.SHOT_PASSWORD ?? '');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 });
}

await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: out, fullPage: flags.includes('--full') });
await browser.close();
console.log('saved', out);
