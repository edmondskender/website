import { expect, test } from '@playwright/test';

const DETAIL = '/work/bmw-anomaly-detection';

test.describe('project detail page', () => {
  test('works as a direct deep link and on reload', async ({ page }) => {
    const res = await page.goto(DETAIL);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomaly Detection for Conveyor Systems');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anomaly Detection for Conveyor Systems');
  });

  test('shows meta, body sections, a way back and the contact line', async ({ page }) => {
    await page.goto(DETAIL);
    await expect(page.locator('[data-project-meta]')).toContainText('BMW Group, Regensburg plant');
    await expect(page.locator('[data-project-meta]')).toContainText('08/2024 – 03/2025');
    for (const h of ['Context', 'Problem', 'Approach', 'Outcome', 'Stack']) {
      await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: '← All work' })).toHaveAttribute('href', '/#work');
    await expect(page.locator('a[href="mailto:skender.edmond@gmail.com"]').last()).toBeVisible();
  });

  test('every featured card on the home page opens its detail page', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('li[data-filter] a[href^="/work/"]').evaluateAll((as) =>
      as.map((a) => a.getAttribute('href')!),
    );
    expect(hrefs.length).toBe(8);
    for (const href of hrefs) {
      const res = await page.goto(href);
      expect(res?.status(), href).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
  });
});

test.describe('404', () => {
  test('unknown paths show the custom 404 with a link home', async ({ page }) => {
    const res = await page.goto('/does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Page not found');
    await page.getByRole('link', { name: 'Back to the home page' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test('the Witt project has a page and is in the sitemap', async ({ page, request }) => {
  const res = await page.goto('/work/witt-email-topic-modeling');
  expect(res?.status()).toBe(200);
  const index = await (await request.get('/sitemap-index.xml')).text();
  const maps = [...index.matchAll(/<loc>[^<]*\/(sitemap-[^<]+\.xml)<\/loc>/g)].map((m) => m[1]);
  expect(maps.length).toBeGreaterThan(0);
  let all = '';
  for (const m of maps) all += await (await request.get(`/${m}`)).text();
  expect(all).toContain('/work/bmw-anomaly-detection/');
  expect(all).toContain('/work/witt-email-topic-modeling/');
});

test('card links are announced by their project title first', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('a.card');
  const titles = await page.locator('a.card .card__title').allTextContents();
  expect(titles.length).toBe(8);
  for (let i = 0; i < titles.length; i++) {
    // The accessible name of a link is its text content in DOM order.
    const name = (await cards.nth(i).textContent())?.trim() ?? '';
    expect(name.startsWith(titles[i].trim()), name).toBe(true);
  }
  // Visually the period still sits above the title.
  const top = await cards.first().locator('.card__top').boundingBox();
  const title = await cards.first().locator('.card__title').boundingBox();
  expect(top!.y).toBeLessThan(title!.y);
});

test('the footer shows the current year, not the build year', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2031-06-01T12:00:00Z'));
  await page.goto('/');
  await expect(page.locator('footer')).toContainText('© 2031');
});
