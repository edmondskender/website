import { expect, test } from '@playwright/test';
import { canvasMiddle, canvasSnapshot, cloudView, clusterCentresOnPage, inkAtLabels, touch } from './helpers';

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
    // A short label such as "nlp" leaves about 60 inked pixels, an empty spot 0.
    for (const n of ink) expect(n).toBeGreaterThan(40);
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
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(4);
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

test.describe('hero cloud rotation', () => {
  const settle = async (page: import('@playwright/test').Page) => {
    await page.goto('/');
    await page.waitForTimeout(2600);
    const middle = await canvasMiddle(page);
    await page.mouse.move(middle.x, middle.y);
    return middle;
  };

  test('dragging turns the cloud', async ({ page }) => {
    const middle = await settle(page);
    const before = await cloudView(page);
    await page.mouse.down();
    await page.mouse.move(middle.x + 120, middle.y, { steps: 10 });
    await page.mouse.up();
    // The new view is published once the coast after the throw has stopped.
    await expect.poll(async () => (await cloudView(page)).yaw, { timeout: 5000 }).not.toBeCloseTo(before.yaw, 2);
  });

  test('a drag that ends on a cluster does not filter', async ({ page }) => {
    await settle(page);
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'computer vision')!;
    await page.mouse.move(target.x, target.y);
    await page.mouse.down();
    await page.mouse.move(target.x + 120, target.y, { steps: 10 });
    await page.mouse.move(target.x, target.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    await expect(page.locator('[data-filter-value="all"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-filter-value="computer vision"]')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the tilt stops at 60°', async ({ page }) => {
    const middle = await settle(page);
    const before = await cloudView(page);
    await page.mouse.move(middle.x, middle.y + 200);
    await page.mouse.down();
    await page.mouse.move(middle.x, middle.y - 200, { steps: 20 });
    await page.mouse.up();
    await expect.poll(async () => (await cloudView(page)).pitch, { timeout: 5000 }).not.toBeCloseTo(before.pitch, 2);
    expect(Math.abs((await cloudView(page)).pitch)).toBeLessThanOrEqual(Math.PI / 3 + 1e-3);
  });

  test('releasing outside the canvas ends the drag', async ({ page }) => {
    const middle = await settle(page);
    const box = (await page.locator('canvas[data-cloud]').boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 60, middle.y, { steps: 10 });
    await page.mouse.up();
    await page.mouse.move(middle.x, middle.y, { steps: 10 });
    // Long enough for the fastest throw (3 rad/s) to coast to a stop.
    await page.waitForTimeout(2500);
    const a = await cloudView(page);
    await page.mouse.move(middle.x - 80, middle.y + 40, { steps: 10 });
    await page.waitForTimeout(300);
    expect(await cloudView(page)).toEqual(a);
  });

  test('turns by hand under reduced motion and then holds still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.hero__visual.is-live')).toBeAttached();
    const middle = await canvasMiddle(page);
    const before = await canvasSnapshot(page);
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x + 120, middle.y, { steps: 10 });
    await page.mouse.up();
    const after = await canvasSnapshot(page);
    expect(after).not.toBe(before);
    await page.waitForTimeout(1000);
    expect(await canvasSnapshot(page)).toBe(after);
  });

  test('the spin brings a tilted cloud back to its starting tilt', async ({ page }) => {
    const middle = await settle(page);
    const before = await cloudView(page);
    await page.mouse.move(middle.x, middle.y + 150);
    await page.mouse.down();
    await page.mouse.move(middle.x, middle.y - 50, { steps: 10 });
    await page.mouse.up();
    await expect.poll(async () => (await cloudView(page)).pitch, { timeout: 5000 }).not.toBeCloseTo(before.pitch, 1);
    // Off the cloud, it spins again and eases its tilt back.
    await page.mouse.move(5, 5);
    await page.waitForTimeout(4000);
    await page.mouse.move(middle.x, middle.y);
    await expect.poll(async () => (await cloudView(page)).pitch, { timeout: 3000 }).toBeCloseTo(before.pitch, 1);
  });

  test('losing the pointer mid-drag ends the drag', async ({ page }) => {
    const middle = await settle(page);
    await page.evaluate(() => {
      document
        .querySelector('canvas[data-cloud]')!
        .addEventListener('pointerdown', (e) => ((window as unknown as { pid: number }).pid = (e as PointerEvent).pointerId));
    });
    await page.mouse.down();
    await page.mouse.move(middle.x + 40, middle.y, { steps: 5 });
    // What a window switch mid-drag does: the canvas loses the pointer without a pointerup.
    await page.evaluate(() => {
      const c = document.querySelector('canvas[data-cloud]') as HTMLCanvasElement;
      c.releasePointerCapture((window as unknown as { pid: number }).pid);
    });
    // The browser reports the loss with the next pointer event.
    await page.mouse.move(middle.x + 41, middle.y);
    await expect(page.locator('canvas[data-cloud]')).not.toHaveCSS('cursor', 'grabbing');
    await page.waitForTimeout(2500);
    const a = await cloudView(page);
    await page.mouse.move(middle.x - 60, middle.y, { steps: 10 });
    await page.waitForTimeout(300);
    expect(await cloudView(page)).toEqual(a);
    await page.mouse.up();
  });

  test('leaves vertical swipes to the page, so it still scrolls on touch', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('canvas[data-cloud]')).toHaveCSS('touch-action', 'pan-y pinch-zoom');
  });

  test('shows a grab cursor on the cloud away from the clusters', async ({ page }) => {
    await settle(page);
    const box = (await page.locator('canvas[data-cloud]').boundingBox())!;
    await page.mouse.move(box.x + 4, box.y + 4);
    await expect(page.locator('canvas[data-cloud]')).toHaveCSS('cursor', 'grab');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows all featured projects, hides the chips and keeps a static cloud', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('li[data-filter]:visible')).toHaveCount(7);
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

  test('a tap with a little finger roll still filters', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'time series')!;
    const finger = await touch(page);
    await finger.start({ x: target.x, y: target.y });
    await finger.move({ x: target.x + 4, y: target.y + 2 });
    await finger.move({ x: target.x + 8, y: target.y + 3 });
    await finger.end();
    await expect(page.locator('[data-filter-value="time series"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('a vertical swipe on the cloud scrolls without turning it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const before = await cloudView(page);
    const middle = await canvasMiddle(page);
    const finger = await touch(page);
    await finger.start(middle);
    for (let i = 1; i <= 10; i++) await finger.move({ x: middle.x + i, y: middle.y - i * 15 });
    await finger.end();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    expect(await cloudView(page)).toEqual(before);
  });

  test('a sideways swipe turns the cloud', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const before = await cloudView(page);
    const middle = await canvasMiddle(page);
    const finger = await touch(page);
    await finger.start(middle);
    for (let i = 1; i <= 10; i++) await finger.move({ x: middle.x + i * 10, y: middle.y + i });
    await finger.end();
    await expect.poll(async () => (await cloudView(page)).yaw).not.toBeCloseTo(before.yaw, 2);
  });

  test('a second finger does not make the cloud jump', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const before = await cloudView(page);
    const middle = await canvasMiddle(page);
    const finger = await touch(page);
    const a = { x: middle.x - 60, y: middle.y, id: 0 };
    await finger.start(a);
    await finger.start(a, { x: middle.x + 40, y: middle.y, id: 1 });
    for (let i = 1; i <= 10; i++) await finger.move(a, { x: middle.x + 40 + i * 12, y: middle.y, id: 1 });
    await finger.end();
    await page.waitForTimeout(300);
    expect(await cloudView(page)).toEqual(before);
  });
});

test('the Witt project is linked from the home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a.card[href*="witt-email-topic-modeling"]')).toHaveCount(1);
});
