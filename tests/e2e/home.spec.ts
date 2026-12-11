import { expect, test } from '@playwright/test';
import { canvasMiddle, canvasSnapshot, cloudView, clusterCentresOnPage, inkAtLabels } from './helpers';

test.describe('hero cloud motion', () => {
  test('animates without a reduced-motion preference', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(3000); // after the load-time clustering
    const a = await canvasSnapshot(page);
    await page.waitForTimeout(700);
    expect(await canvasSnapshot(page)).not.toBe(a);
  });

  test('never flashes the finished fallback before the assembly when the script loads late', async ({ page }) => {
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 1200));
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    const fallback = page.locator('[data-cloud-fallback]');
    await fallback.waitFor({ state: 'attached' });
    for (let i = 0; i < 6; i++) {
      expect(await fallback.isVisible()).toBe(false);
      await page.waitForTimeout(150);
    }
  });

  test('renders one static frame with prefers-reduced-motion: reduce', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(300);
    const a = await canvasSnapshot(page);
    await page.waitForTimeout(1500);
    expect(await canvasSnapshot(page)).toBe(a);
    // ...and it is not blank: a blank canvas would also be "static".
    const blank = await page
      .locator('canvas[data-cloud]')
      .evaluate((c: HTMLCanvasElement) => {
        const copy = document.createElement('canvas');
        copy.width = c.width;
        copy.height = c.height;
        return c.toDataURL() === copy.toDataURL();
      });
    expect(blank).toBe(false);
  });

  test('keeps the topic labels of the static picture under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.hero__visual.is-live')).toBeAttached();
    const ink = await inkAtLabels(page);
    expect(ink.length).toBeGreaterThan(0);
    for (const n of ink) expect(n).toBeGreaterThan(60);
  });
});

test.describe('hero cloud interaction', () => {
  test('hovering a cluster makes it clickable; clicking filters the work and scrolls there', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2600);
    // Resting the pointer on the cloud pauses its spin, so the clusters hold still.
    const middle = await canvasMiddle(page);
    await page.mouse.move(middle.x, middle.y);
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'computer vision')!;
    await page.mouse.move(target.x, target.y);
    await expect(page.locator('canvas[data-cloud]')).toHaveCSS('cursor', 'pointer');
    await page.mouse.click(target.x, target.y);

    await expect(page.locator('[data-filter-value="computer vision"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(2);
    await expect(page.locator('#work')).toBeInViewport();
  });

  test('pauses the spin while the pointer rests on the cloud', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2600);
    const middle = await canvasMiddle(page);
    await page.mouse.move(middle.x, middle.y);
    await page.waitForTimeout(800);
    const a = await cloudView(page);
    await page.waitForTimeout(500);
    expect(await cloudView(page)).toEqual(a);
  });

  test('filter chips hide non-matching cards and "all" restores them', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('li[data-filter]');
    const total = await cards.count();
    await page.getByRole('button', { name: 'time series' }).click();
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(1);
    await page.getByRole('button', { name: 'all' }).click();
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(total);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows all featured projects, hides the chips and keeps a static cloud', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(4);
    await expect(page.locator('[data-filter-bar]')).toBeHidden();
    const fallback = page.locator('[data-cloud-fallback]');
    await expect(fallback).toBeVisible();
    expect(await fallback.locator('circle').count()).toBeGreaterThan(100);
  });
});

test.describe('narrow phone (360 px, touch)', () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test('has no horizontal scroll and hides the cloud', async ({ page }) => {
    for (const path of ['/', '/work/bmw-anomaly-detection', '/does-not-exist']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
    }
    await expect(page.locator('.hero__visual')).toBeHidden();
  });
});

test.describe('small tablet (600 px, touch)', () => {
  test.use({ viewport: { width: 600, height: 900 }, hasTouch: true, isMobile: true });

  test('tapping a cluster filters the work', async ({ page }) => {
    // Touch has no hover to pause the spin; a still cloud keeps the tap target put.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(2600);
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'time series')!;
    await page.touchscreen.tap(target.x, target.y);
    await expect(page.locator('[data-filter-value="time series"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(1);
  });
});

test('the draft project leaks nowhere on the home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href*="witt"]')).toHaveCount(0);
  expect(await page.content()).not.toContain('Topic Modeling of Customer E-Mails');
});
