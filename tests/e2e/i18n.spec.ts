import { expect, test } from '@playwright/test';

const SITE = 'https://edmondskender.de';

test('German home has localized navigation, language metadata and a direct English link', async ({ page }) => {
  const response = await page.goto('/de/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('link', { name: 'Zum Inhalt springen' })).toHaveAttribute('href', '#main');

  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await expect(nav.getByRole('link', { name: 'projekte' })).toHaveAttribute('href', '/de/#work');
  await expect(nav.getByRole('link', { name: 'erfahrung' })).toHaveAttribute('href', '/de/#experience');
  await expect(nav.getByRole('link', { name: 'kontakt' })).toHaveAttribute('href', '/de/#contact');

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/de/`);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', `${SITE}/`);
  await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveAttribute('href', `${SITE}/de/`);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', `${SITE}/`);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'de_DE');

  const languages = page.getByRole('group', { name: 'Sprache wählen' });
  await expect(languages.locator('[aria-current="page"]')).toHaveText('DE');
  await expect(languages.getByRole('link', { name: 'Zu Englisch wechseln' })).toHaveAttribute('href', '/');
});

test('English home keeps its URLs, navigation and metadata', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'work' })).toHaveAttribute(
    'href',
    '/#work',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/`);
  await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveAttribute('href', `${SITE}/de/`);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'en_US');
  await expect(page.getByRole('link', { name: 'Switch to German' })).toHaveAttribute('href', '/de/');
});

test.describe('language switching without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('real links switch from English to German and back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Switch to German' }).click();
    await expect(page).toHaveURL(/\/de\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await page.getByRole('link', { name: 'Zu Englisch wechseln' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
