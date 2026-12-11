import { devices, expect, test, type Page } from '@playwright/test';

const NAME = 'Edmond Skender';

const glyphs = (page: Page) =>
  page.locator('#hero-title [data-glyph], #hero-title .hero__letters > span').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-glyph') ?? ' ').join(''),
  );

/** Counts every change of a letter's glyph from the very first paint on. */
const countGlyphChanges = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { glyphChanges: number }).glyphChanges = 0;
    new MutationObserver((records) => {
      for (const r of records) if (r.attributeName === 'data-glyph') (window as unknown as { glyphChanges: number }).glyphChanges++;
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-glyph'] });
  });

const glyphChanges = (page: Page) => page.evaluate(() => (window as unknown as { glyphChanges: number }).glyphChanges);

test.describe('name decode', () => {
  test('keeps an accessible name', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(NAME);
  });

  test('scrambles, then settles on the name', async ({ page }) => {
    await countGlyphChanges(page);
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await glyphChanges(page)).toBeGreaterThan(0);
    expect(await glyphs(page)).toBe(NAME);
    await expect(page.locator('#hero-title')).toHaveClass(/is-decoded/);
  });

  test('is readable when the script is delayed', async ({ page }) => {
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    await page.locator('#hero-title').waitFor();
    await page.waitForTimeout(300);
    expect(await glyphs(page)).toBe(NAME);
  });

  test('does nothing under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await countGlyphChanges(page);
    await page.goto('/');
    await page.waitForTimeout(1000);
    expect(await glyphChanges(page)).toBe(0);
    expect(await glyphs(page)).toBe(NAME);
  });

  for (const [label, device] of [
    ['desktop', devices['Desktop Chrome']],
    ['phone', devices['Pixel 7']],
  ] as const) {
    test.describe(label, () => {
      const { defaultBrowserType: _, ...emulation } = device;
      test.use(emulation);
      test('name box is stable while decoding', async ({ page }) => {
        await page.goto('/', { waitUntil: 'commit' });
        const title = page.locator('#hero-title');
        await title.waitFor();
        await expect(title).toHaveClass(/is-decoding/);
        const during = await title.boundingBox();
        await expect(title).toHaveClass(/is-decoded/);
        const after = await title.boundingBox();
        expect(during).not.toBeNull();
        for (const k of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(during![k] - after![k])).toBeLessThan(0.5);
        }
      });
    });
  }
});

const HERO_ITEMS = ['.hero__role', '.hero__location', '.hero__status', '.hero__actions'];
const heroStyles = (page: Page) =>
  page.evaluate(
    (sels) =>
      sels.map((s) => {
        const cs = getComputedStyle(document.querySelector(s)!);
        return { opacity: cs.opacity, transform: cs.transform };
      }),
    HERO_ITEMS,
  );

test.describe('hero stagger', () => {
  test('hero items fade in after the name', async ({ page }) => {
    await page.goto('/', { waitUntil: 'commit' });
    await page.locator('.hero__actions').waitFor({ state: 'attached' });
    const early = await heroStyles(page);
    expect(Number(early[3].opacity)).toBeLessThan(1);
    await page.waitForTimeout(1500);
    for (const s of await heroStyles(page)) expect(s).toEqual({ opacity: '1', transform: 'none' });
  });

  test('hero items are static under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'commit' });
    await page.locator('.hero__actions').waitFor({ state: 'attached' });
    for (const s of await heroStyles(page)) expect(s.opacity).toBe('1');
  });
});
