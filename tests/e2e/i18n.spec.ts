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

test('German filters keep stable IDs and localize live status and skills captions', async ({ page }) => {
  await page.goto('/de/');
  const timeSeries = page.getByRole('button', { name: 'Zeitreihen', exact: true });
  await timeSeries.click();
  await expect(timeSeries).toHaveAttribute('data-filter-value', 'time series');
  await expect(page.locator('li[data-filter]:visible')).toHaveCount(1);
  await expect(page.locator('[data-filter-status]')).toHaveText('1 von 8 Projekten: Zeitreihen');
  await page.getByRole('button', { name: 'alle', exact: true }).click();
  await expect(page.locator('li[data-filter]:visible')).toHaveCount(8);

  const topics = await page.locator('canvas[data-cloud]').evaluate((canvas) =>
    JSON.parse((canvas as HTMLCanvasElement).dataset.topics ?? '[]'),
  );
  expect(topics.find((topic: { topic: string }) => topic.topic === 'time series')).toMatchObject({
    topic: 'time series',
    label: 'Zeitreihen',
  });

  await page.locator('[data-node="PostgreSQL"]').focus();
  await expect(page.locator('[data-pipe-caption]')).toContainText('noch kein öffentliches Projekt');
});

test('English filters and skills captions keep their original behavior', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'time series', exact: true }).click();
  await expect(page.locator('li[data-filter]:visible')).toHaveCount(1);
  await expect(page.locator('[data-filter-status]')).toHaveText('Showing 1 of 8 projects: time series');
  await page.getByRole('button', { name: 'all', exact: true }).click();
  await expect(page.locator('li[data-filter]:visible')).toHaveCount(8);
  await page.locator('[data-node="PostgreSQL"]').focus();
  await expect(page.locator('[data-pipe-caption]')).toContainText('no public project yet');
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

test('German 404 is noindex and does not hide real projects', async ({ page }) => {
  // Astro preview does not emulate Netlify's /de/* redirect rule; the rule itself
  // is covered in deploy-config.test.ts, so exercise the generated page directly.
  const response = await page.goto('/de/404/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Seite nicht gefunden');
  await expect(page.getByRole('link', { name: 'Zurück zur Startseite' })).toHaveAttribute('href', '/de/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);

  const project = await page.goto('/de/work/bmw-anomaly-detection/');
  expect(project?.status()).toBe(200);
});

test('English unknown paths keep their noindex English 404', async ({ page }) => {
  const response = await page.goto('/does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
});

for (const width of [320, 390]) {
  test.describe(`German navigation at ${width}px`, () => {
    test.use({ viewport: { width, height: 760 }, hasTouch: true, isMobile: true });

    test('keeps pages overflow-free and every navigation choice visible', async ({ page }) => {
      for (const path of ['/de/', '/de/work/bmw-anomaly-detection/', '/de/404/']) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `horizontal overflow on ${path} at ${width}px`).toBeLessThanOrEqual(0);
      }

      await page.goto('/de/');
      const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
      for (const label of ['projekte', 'erfahrung', 'kontakt']) {
        await expect(nav.getByRole('link', { name: label })).toBeVisible();
      }
      const languages = page.getByRole('group', { name: 'Sprache wählen' });
      await expect(languages.getByRole('link', { name: 'Zu Englisch wechseln' })).toBeVisible();
      await expect(languages.locator('[aria-current="page"]')).toHaveCount(1);
      await expect(languages.locator('[aria-current="page"]')).toHaveText('DE');
    });

    test('switches by keyboard with a visible focus indicator', async ({ page }) => {
      await page.goto('/de/');
      const english = page.getByRole('link', { name: 'Zu Englisch wechseln' });
      for (let presses = 0; presses < 12 && !(await english.evaluate((link) => link === document.activeElement)); presses++) {
        await page.keyboard.press('Tab');
      }
      await expect(english).toBeFocused();
      expect(await english.evaluate((link) => getComputedStyle(link).outlineWidth)).not.toBe('0px');
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
  });
}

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
