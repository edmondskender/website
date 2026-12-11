import { devices, expect, test } from '@playwright/test';

// Opening the site (fresh, from a saved link or by reload) always starts at
// the hero; only a click on an in-page link moves the page.
test.use({ ...devices['Pixel 7'] });

const scrollY = (page: import('@playwright/test').Page) => page.evaluate(() => window.scrollY);
const workTop = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.getElementById('work')!.getBoundingClientRect().top);

test('a saved link with #work opens at the hero, not at the section', async ({ page }) => {
  await page.goto('/#work');
  await page.waitForTimeout(800);
  expect(await scrollY(page)).toBe(0);
  expect(new URL(page.url()).hash).toBe('');
});

test('"View work" scrolls to the work without leaving #work in the address', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View work' }).click();
  await expect.poll(() => workTop(page)).toBeLessThan(120);
  expect(new URL(page.url()).hash).toBe('');
});

test('"All work" on a project page lands at the work section', async ({ page }) => {
  await page.goto('/work/bmw-anomaly-detection/');
  await page.getByRole('link', { name: '← All work' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => workTop(page)).toBeLessThan(120);
  expect(await scrollY(page)).toBeGreaterThan(0);
});

test('reloading the home page starts at the hero again', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.reload();
  await page.waitForTimeout(800);
  expect(await scrollY(page)).toBe(0);
});

test('the skip link still moves keyboard focus to the main content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  expect(new URL(page.url()).hash).toBe('');
});
