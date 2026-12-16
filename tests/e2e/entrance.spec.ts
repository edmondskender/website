import { devices, expect, test, type Page } from '@playwright/test';
import { canvasMiddle, clusterCentresOnPage } from './helpers';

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

  // A page prerendered from the address bar (or opened in a background tab)
  // runs its script long before the first frame is drawn. The decode must
  // still play in full once it is seen, not jump to the end.
  test('plays in full when the first frame comes late', async ({ page }) => {
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      const held: FrameRequestCallback[] = [];
      let open = false;
      window.requestAnimationFrame = (cb) => (open ? raf(cb) : (held.push(cb), 0));
      setTimeout(() => {
        open = true;
        (window as unknown as { shownAt: number }).shownAt = performance.now();
        held.splice(0).forEach((cb) => raf(cb));
      }, 1500);
    });
    await page.goto('/');
    await page.waitForFunction(() => (window as unknown as { shownAt?: number }).shownAt !== undefined);
    await page.waitForTimeout(200);
    await expect(page.locator('#hero-title [data-scrambling]').first()).toBeAttached();
    await expect(page.locator('#hero-title')).toHaveClass(/is-decoded/);
    expect(await glyphs(page)).toBe(NAME);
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

const opacityOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).opacity);

test.describe('section reveal', () => {
  test('below-the-fold section reveals on scroll, also after a reload', async ({ page }) => {
    await page.goto('/');
    for (const load of ['first', 'reload']) {
      if (load === 'reload') await page.reload();
      const section = page.locator('#experience');
      await expect(section, load).toHaveAttribute('data-reveal', 'pending');
      expect(await opacityOf(page, '#experience > .section__head')).toBe('0');
      await section.scrollIntoViewIfNeeded();
      await expect(section).toHaveAttribute('data-reveal', 'shown');
      await expect.poll(() => opacityOf(page, '#experience > .section__head')).toBe('1');
    }
  });

  test('reveals again each time the section scrolls back into view', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('#experience');
    const headOpacity = () => opacityOf(page, '#experience > .section__head');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveAttribute('data-reveal', 'shown');
    await expect.poll(headOpacity).toBe('1');
    // Fully off screen it is hidden again, ready for the next time.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(section).toHaveAttribute('data-reveal', 'pending');
    expect(await headOpacity()).toBe('0');
    await section.scrollIntoViewIfNeeded();
    await expect(section).toHaveAttribute('data-reveal', 'shown');
    await expect.poll(headOpacity).toBe('1');
  });

  test('a nav jump shows the target at once', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#contact')).toHaveAttribute('data-reveal', 'pending');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'contact' }).click();
    await expect(page.locator('#contact')).toHaveAttribute('data-reveal', 'instant');
    expect(await opacityOf(page, '#contact > h2')).toBe('1');
    expect(await opacityOf(page, '#experience > .section__head')).toBe('1');
  });

  test('View work shows the work at once', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'View work' }).click();
    await expect
      .poll(() => page.evaluate(() => document.getElementById('work')!.getBoundingClientRect().top))
      .toBeLessThan(120);
    expect(await page.locator('#work').getAttribute('data-reveal')).not.toBe('pending');
    expect(await opacityOf(page, '#work .cards > li')).toBe('1');
  });

  test('arrival at #work from a project page shows it at once', async ({ page }) => {
    await page.goto('/work/bmw-anomaly-detection/');
    await page.getByRole('link', { name: '← All work' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.locator('#work .cards > li').first().waitFor();
    expect(await opacityOf(page, '#work .cards > li')).toBe('1');
    expect(await opacityOf(page, '#work > .section__head')).toBe('1');
  });

  test('filtered cards stay visible', async ({ page }) => {
    await page.goto('/');
    await page.locator('#work').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const chips = page.locator('[data-filter-value]');
    await chips.nth(1).click();
    await chips.first().click();
    const opacities = await page
      .locator('#work .cards > li:not([hidden])')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(opacities.length).toBeGreaterThan(0);
    for (const o of opacities) expect(o).toBe('1');
  });

  test('no reveal under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-reveal]')).toHaveCount(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('everything is visible', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-reveal]')).toHaveCount(0);
    expect(await opacityOf(page, '#contact > h2')).toBe('1');
    await expect.poll(() => opacityOf(page, '.hero__actions')).toBe('1');
    await expect(page.locator('#hero-title .hero__letters')).toHaveText('Edmond Skender');
  });
});

test.describe('review fixes', () => {
  // Short enough that #work is clearly below the fold at load.
  test.use({ viewport: { width: 1280, height: 600 } });

  test('a click on a cloud cluster shows the work at once', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#work')).toHaveAttribute('data-reveal', 'pending');
    await page.waitForTimeout(2600);
    const middle = await canvasMiddle(page);
    await page.mouse.move(middle.x, middle.y);
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'computer vision')!;
    await page.mouse.click(target.x, target.y);
    await expect(page.locator('#work')).toHaveAttribute('data-reveal', 'instant');
    expect(await opacityOf(page, '#work .cards > li:not([hidden])')).toBe('1');
  });

  test('cards are hidden once, not twice, and rise 14px', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#work')).toHaveAttribute('data-reveal', 'pending');
    expect(await opacityOf(page, '#work > .cards')).toBe('1');
    const card = await page
      .locator('#work .cards > li')
      .first()
      .evaluate((el) => ({ opacity: getComputedStyle(el).opacity, transform: getComputedStyle(el).transform }));
    expect(card).toEqual({ opacity: '0', transform: 'matrix(1, 0, 0, 1, 0, 14)' });
  });

  test('pending sections print', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#contact')).toHaveAttribute('data-reveal', 'pending');
    await page.emulateMedia({ media: 'print' });
    expect(await opacityOf(page, '#contact > h2')).toBe('1');
    expect(await opacityOf(page, '#work .cards > li')).toBe('1');
  });
});

/** The focus ring a section shows, if any: focus moves there on a jump, but no ring should appear. */
const sectionRing = (page: Page, id: string) =>
  page.evaluate((id) => {
    const el = document.getElementById(id)!;
    return { focused: document.activeElement === el, outline: getComputedStyle(el).outlineStyle };
  }, id);

test.describe('section focus after a jump', () => {
  test('a click on a cloud cluster focuses the work without a ring', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2600);
    const middle = await canvasMiddle(page);
    await page.mouse.move(middle.x, middle.y);
    const target = (await clusterCentresOnPage(page)).find((c) => c.topic === 'computer vision')!;
    await page.mouse.click(target.x, target.y);
    await expect.poll(() => sectionRing(page, 'work')).toEqual({ focused: true, outline: 'none' });
  });

  test('back from a project page focuses the work without a ring', async ({ page }) => {
    await page.goto('/work/bmw-anomaly-detection/');
    await page.getByRole('link', { name: '← All work' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => sectionRing(page, 'work')).toEqual({ focused: true, outline: 'none' });
  });

  test('a nav link focuses its section without a ring', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'contact' }).click();
    await expect.poll(() => sectionRing(page, 'contact')).toEqual({ focused: true, outline: 'none' });
  });
});
