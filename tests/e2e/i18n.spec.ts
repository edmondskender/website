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
  await expect(page.locator('#work-title')).toHaveText('Selected work');
  await expect(page.locator('.hero__status')).toContainText('open to working student roles');
});

test('German home localizes every section and keeps project links in German', async ({ page }) => {
  await page.goto('/de/');
  await expect(page.locator('#work-title')).toHaveText('Ausgewählte Projekte');
  await expect(page.locator('#more-title')).toHaveText('Weitere Projekte');
  await expect(page.locator('#experience-title')).toHaveText('Erfahrung');
  await expect(page.locator('#skills-title')).toContainText('Skills');
  await expect(page.locator('#skills-title')).toContainText('→ Projekte');
  await expect(page.locator('#quotes-title')).toHaveText('Was andere sagen');
  await expect(page.locator('#contact-title')).toHaveText('Kontakt');

  await expect(page.locator('.hero__status')).toContainText('offen für Werkstudentenstellen');
  await expect(page.getByRole('link', { name: 'Projekte ansehen' })).toHaveAttribute('href', '#work');
  await expect(page.locator('.entry__role').filter({ hasText: 'Werkstudent Data Science' }).first()).toBeVisible();
  await expect(page.locator('blockquote').first()).toContainText('Herr Skender verfügt');
  await expect(page.locator('.spoken')).toContainText('Deutsch');
  await expect(page.locator('.spoken')).toContainText('Muttersprache');
  await expect(page.getByRole('link', { name: 'CV (PDF, Englisch)' })).toHaveAttribute(
    'href',
    '/cv-edmond-skender.pdf',
  );

  const cardLinks = page.locator('a.card');
  await expect(cardLinks).toHaveCount(8);
  for (const href of await cardLinks.evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
    expect(href).toMatch(/^\/de\/work\//);
  }
  const skillProjectLinks = page.locator('.pipe__node--work[href*="/work/"]');
  expect(await skillProjectLinks.count()).toBeGreaterThan(0);
  for (const href of await skillProjectLinks.evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
    expect(href).toMatch(/^\/de\/work\//);
  }
});

test('German project pages work as deep links and switch to the same English project', async ({ page }) => {
  const path = '/de/work/bmw-anomaly-detection/';
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomalieerkennung für Fördersysteme');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomalieerkennung für Fördersysteme');
  for (const heading of ['Kontext', 'Problem', 'Vorgehen', 'Ergebnis', 'Technologien']) {
    await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: '← Alle Projekte' })).toHaveAttribute('href', '/de/#work');
  await expect(page.locator('.project__cta')).toContainText('Interesse?');

  await page.getByRole('link', { name: 'Zu Englisch wechseln' }).click();
  await expect(page).toHaveURL(/\/work\/bmw-anomaly-detection\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomaly Detection for Conveyor Systems');
  await page.getByRole('link', { name: 'Switch to German' }).click();
  await expect(page).toHaveURL(/\/de\/work\/bmw-anomaly-detection\/$/);
});

test('every German featured card opens a German project page', async ({ page }) => {
  await page.goto('/de/');
  const hrefs = await page.locator('a.card').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(hrefs).toHaveLength(8);
  for (const href of hrefs) {
    const response = await page.goto(href);
    expect(response?.status(), href).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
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
