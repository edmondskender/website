import type { Page } from '@playwright/test';
import { expect, test } from './chat-api';

const PAGES = [
  { path: '/privacy/', home: '/', title: 'Privacy', link: 'Privacy', chat: 'Chat', switchTo: 'Switch to German', other: '/de/privacy/' },
  { path: '/de/privacy/', home: '/de/', title: 'Datenschutz', link: 'Datenschutz', chat: 'Chat', switchTo: 'Zu Englisch wechseln', other: '/privacy/' },
];

const footerLink = (page: Page, name: string) => page.locator('footer').getByRole('link', { name });

for (const { path, home, title, link, chat, switchTo, other } of PAGES) {
  test.describe(path, () => {
    test('is linked in the footer of every page and leads to the other language', async ({ page }) => {
      for (const from of [home, `${home}work/bmw-anomaly-detection/`, path]) {
        await page.goto(from);
        await expect(footerLink(page, link), from).toHaveAttribute('href', path);
      }
      await page.goto(home);
      await footerLink(page, link).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await page.getByRole('link', { name: switchTo }).click();
      await expect(page).toHaveURL(other);
    });

    test('names the services involved, and the chat because this build has one', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 2, name: chat, exact: true })).toBeVisible();
      for (const name of ['Netlify, Inc.', 'Google Cloud EMEA Limited', 'Ollama Inc.', 'BayLDA']) {
        await expect(page.locator('main'), name).toContainText(name);
      }
      await expect(page.locator('main a[href="mailto:skender.edmond@gmail.com"]').first()).toBeVisible();
    });

    test('has a space between sentences and in front of every link', async ({ page }) => {
      await page.goto(path); // Astro drops a line break in front of a tag or an expression
      const glued = await page.locator('main p').evaluateAll((paragraphs) =>
        paragraphs.flatMap((p) => [
          ...(p.textContent!.match(/[a-zäöüß]{2}\.[A-ZÄÖÜ]\S*/g) ?? []),
          ...[...p.querySelectorAll('a')]
            .filter((a) => /[^\s(]$/.test(a.previousSibling?.textContent ?? ''))
            .map((a) => a.textContent),
        ]),
      );
      expect(glued).toEqual([]);
    });

    test('opens from the chat in a new tab, so the conversation stays', async ({ page, context }) => {
      await page.goto(home);
      await page.locator('#chat-open').click();
      const opened = context.waitForEvent('page');
      await page.locator('#chat').getByRole('link', { name: link }).click();
      await expect(await opened).toHaveURL(path);
      await expect(page.locator('#chat')).toBeVisible();
    });
  });
}

test('the privacy page fits a small phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/de/privacy/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
