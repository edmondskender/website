import type { Page } from '@playwright/test';
import { getMessages } from '../../src/i18n/messages';
import { ANSWER, expect, test } from './chat-api';

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const de = getMessages('de').chat;

const opener = (page: Page) => page.locator('#chat-open');
const dialog = (page: Page) => page.locator('#chat');
const input = (page: Page) => page.locator('#chat-input');
const send = (page: Page) => page.locator('#chat-send');
const answers = (page: Page) => page.locator('.chat__answer');
const notice = (page: Page) => page.locator('.chat__notice');
const suggestions = (page: Page) => page.locator('.chat__suggestions button');
const face = (page: Page) => page.locator('#chat-open .bot');
const isModal = (page: Page) => dialog(page).evaluate((el) => el.matches(':modal'));
const workTop = (page: Page) => page.evaluate(() => document.getElementById('work')!.getBoundingClientRect().top);

async function ask(page: Page, question: string) {
  await input(page).fill(question);
  await input(page).press('Enter');
}
/** The answer is complete once new suggestions or a notice appear and the bot rests. */
async function settled(page: Page) {
  await expect(face(page)).toHaveAttribute('data-face', /^(idle|awake|listening|off)$/);
  await expect(page.locator('.chat__waiting')).toHaveCount(0);
}

test.describe('before it is opened', () => {
  test('the chat stays closed and contacts no other server', async ({ page, chat }) => {
    const foreign: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('http://localhost:4321/')) foreign.push(r.url());
    });
    await page.goto('/');
    await expect(opener(page)).toBeVisible();
    await expect(dialog(page)).toBeHidden();
    await page.waitForLoadState('networkidle');
    expect(foreign).toEqual([]);

    await opener(page).click();
    await expect.poll(() => chat.requests).toEqual(['GET /health']);
  });

  test('every page has it', async ({ page }) => {
    for (const path of ['/', '/de/', '/work/bmw-anomaly-detection/', '/de/404/']) {
      await page.goto(path);
      await expect(opener(page), path).toBeVisible();
    }
  });

  test('the mouse wakes the bot, and scrolling hides the bubble', async ({ page }) => {
    await page.goto('/');
    await expect(face(page)).toHaveAttribute('data-face', 'idle');
    await expect(page.locator('.chat-open__bubble')).toBeVisible();
    const box = (await opener(page).boundingBox())!;
    await page.mouse.move(box.x + box.width - 20, box.y - 30);
    await expect(face(page)).toHaveAttribute('data-face', 'awake');
    await page.mouse.move(200, 200);
    await expect(face(page)).toHaveAttribute('data-face', 'idle');
    await page.mouse.wheel(0, 600);
    await expect(page.locator('.chat-open__bubble')).toBeHidden();
    await expect(opener(page)).toBeVisible();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('there is no button that does nothing', async ({ page }) => {
    await page.goto('/');
    await expect(opener(page)).toBeHidden();
  });
});

const LANGUAGES = [
  {
    locale: 'en',
    path: '/',
    answer:
      'Yes, he does. See its project page: https://edmondskender.de/work/dictation-cleanup or all of them at https://edmondskender.de/#work.',
    links: [
      ['project page', '/work/dictation-cleanup/', 'project page Dictation Cleanup – a Fine-tuned Local LLM'],
      ['the project overview', '/#work', null],
    ],
  },
  {
    locale: 'de',
    path: '/de/',
    answer: ANSWER,
    links: [
      ['Projektseite', '/de/work/dictation-cleanup/', 'Projektseite Diktat-Bereinigung – ein lokal feinabgestimmtes LLM'],
      ['Projektübersicht', '/de/#work', null],
      ['skender.edmond@gmail.com', 'mailto:skender.edmond@gmail.com', null],
    ],
  },
] as const;

for (const { locale, path, answer, links } of LANGUAGES) {
  const text = getMessages(locale).chat;

  test(`works by keyboard alone (${locale})`, async ({ page, chat }) => {
    chat.replies = [{ text: answer }];
    await page.goto(path);
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: text.title }).focus();
    await page.keyboard.press('Enter');

    const window = page.getByRole('dialog', { name: text.title });
    await expect(window).toBeVisible();
    expect(await isModal(page)).toBe(false); // the page beside it stays usable
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('textbox', { name: text.placeholder })).toBeFocused();
    await expect(face(page)).toHaveAttribute('data-face', 'awake');
    await expect(window).toContainText(text.intro);
    await expect(window).toContainText(text.privacy);
    await expect(suggestions(page)).toHaveText(text.suggestions.slice(0, 3));

    await page.evaluate(() => {
      const status = document.getElementById('chat-status')!;
      const heard: string[] = ((globalThis as Record<string, unknown>).heard = []) as string[];
      new MutationObserver(() => status.textContent && heard.push(status.textContent)).observe(status, { childList: true });
    });
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
    await expect(suggestions(page).first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(face(page)).toHaveAttribute('data-face', 'reading');
    await expect(input(page)).toBeFocused();
    await expect(face(page)).toHaveAttribute('data-face', 'happy');
    await expect(face(page)).toHaveAttribute('data-face', 'awake');

    expect(chat.questions).toEqual([{ question: text.suggestions[0], lang: locale, history: [] }]);
    await expect(answers(page)).not.toContainText('https://');
    expect(
      await answers(page)
        .locator('a')
        .evaluateAll((as) => as.map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-label')])),
    ).toEqual(links);
    // Once while searching and once for the whole answer, not for every word.
    const heard = await page.evaluate(() => (globalThis as unknown as { heard: string[] }).heard);
    expect(heard).toEqual([text.searching, await answers(page).textContent()]);
    await expect(suggestions(page)).toHaveText(text.suggestions.slice(1, 3));

    await page.keyboard.press('Escape');
    await expect(window).toBeHidden();
    await expect(opener(page)).toBeFocused();
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(face(page)).toHaveAttribute('data-face', 'idle');
    await page.keyboard.press('Enter');
    await expect(answers(page)).toHaveCount(1); // the conversation is still there
  });

  test(`explains a limit and lifts it in time (${locale})`, async ({ page, chat }) => {
    chat.replies = [{ error: { status: 429, code: 'visitor_limit', retryAfter: 480 } }];
    await page.clock.install({ time: '2026-12-25T12:00:10' });
    await page.goto(path);
    await opener(page).click();
    await ask(page, 'x');
    // Rounded up to the full minute, so the time is never too early.
    await expect(notice(page)).toContainText(text.visitorLimit('12:09'));
    await expect(notice(page).getByRole('link', { name: 'skender.edmond@gmail.com' })).toBeVisible();
    await expect(face(page)).toHaveAttribute('data-face', 'off');
    await expect(input(page)).toHaveAttribute('readonly', '');
    await expect(input(page)).toHaveAttribute('placeholder', text.availableFrom('12:09'));
    await expect(send(page)).toBeDisabled();

    await page.clock.fastForward('08:01');
    await expect(notice(page)).toContainText(text.availableAgain);
    await expect(input(page)).not.toHaveAttribute('readonly', '');
    await expect(input(page)).toHaveAttribute('placeholder', text.placeholder);
    await expect(face(page)).toHaveAttribute('data-face', 'awake');
    await notice(page).getByRole('button', { name: text.retry }).click();
    await expect(answers(page)).toHaveCount(1);
    await expect(notice(page)).toHaveCount(0);
  });
}

test.describe('conversation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/de/');
    await opener(page).click();
  });

  test('shakes its head when the profile has no answer', async ({ page, chat }) => {
    chat.replies = [{ text: 'Das steht nicht im Profil.', inProfile: false }];
    await input(page).pressSequentially('Tel?');
    await expect(face(page)).toHaveAttribute('data-face', 'listening');
    await input(page).press('Enter');
    await expect(face(page)).toHaveAttribute('data-face', 'unknown');
    await expect(answers(page)).toHaveText('Das steht nicht im Profil.');
  });

  test('sends the last three finished turns along', async ({ page, chat }) => {
    chat.replies = [{ text: 'A1' }, { text: 'halbe Antwort hier', breakAfter: 2 }, { text: 'A3' }, { text: 'A4' }, { text: 'A5' }];
    for (const question of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6']) {
      await ask(page, question);
      await expect.poll(() => chat.questions.length).toBe(Number(question[1]));
      await settled(page);
    }
    expect(chat.questions[2].history).toEqual([{ question: 'F1', answer: 'A1' }]);
    expect(chat.questions[5].history).toEqual([
      { question: 'F3', answer: 'A3' },
      { question: 'F4', answer: 'A4' },
      { question: 'F5', answer: 'A5' },
    ]);
  });

  test('shows questions and answers as text, never as HTML', async ({ page, chat }) => {
    const html = '<img src=x onerror=alert(1)>';
    chat.replies = [{ text: html }];
    await ask(page, html);
    await expect(answers(page)).toHaveText(html);
    await expect(page.locator('.chat__question')).toContainText(html);
    await expect(page.locator('.chat__log img')).toHaveCount(0);
  });

  test('counts the characters and refuses more than 500', async ({ page, chat }) => {
    await expect(send(page)).toBeDisabled();
    await input(page).fill('x'.repeat(450));
    await expect(page.locator('#chat-count')).toHaveText('Noch 50 Zeichen');
    await input(page).fill('x'.repeat(503));
    await expect(page.locator('#chat-count')).toHaveText('3 Zeichen zu viel');
    await expect(send(page)).toBeDisabled();
    await input(page).press('Enter');
    await expect(page.locator('.chat__question')).toHaveCount(0);
    await input(page).fill('x'.repeat(500));
    await send(page).click();
    await expect.poll(() => chat.questions.length).toBe(1);
  });

  test('finishes the answer while the window is closed and keeps the draft readable', async ({ page }) => {
    await ask(page, 'x');
    await input(page).fill('eins\nzwei\ndrei');
    await page.keyboard.press('Escape');
    await expect(face(page)).toHaveAttribute('data-face', 'idle');
    await opener(page).click();
    await expect(answers(page)).toHaveCount(1);
    const [visible, needed] = await input(page).evaluate((el) => [el.clientHeight, el.scrollHeight]);
    expect(visible).toBeGreaterThan(60);
    expect(visible).toBeGreaterThanOrEqual(needed);
  });
});

for (const [device, options] of [['desktop', {}], ['phone', PHONE]] as const) {
  test.describe(`failures on a ${device}`, () => {
    test.use(options);

    for (const [name, reply, message] of [
      ['is not available', { error: { status: 503, code: 'unavailable', retryAfter: null } }, de.unavailable],
      ['stops in the middle', { breakAfter: 5 }, de.aborted],
    ] as const) {
      test(`when the chat ${name}, a second try works`, async ({ page, chat }) => {
        chat.replies = [reply];
        await page.goto('/de/');
        await opener(page).click();
        await suggestions(page).first().click();
        await expect(notice(page)).toContainText(message);
        await expect(notice(page).getByRole('link', { name: 'skender.edmond@gmail.com' })).toBeVisible();
        await expect(face(page)).toHaveAttribute('data-face', 'off');
        await notice(page).getByRole('button', { name: de.retry }).click();
        await expect(face(page)).toHaveAttribute('data-face', 'awake');
        await expect(notice(page)).toHaveCount(0);
        await expect(answers(page)).toHaveCount(1);
        await expect(page.locator('.chat__question')).toHaveCount(1);
      });
    }
  });
}

test('the daily limit ends at midnight', async ({ page, chat }) => {
  chat.replies = [{ error: { status: 429, code: 'daily_limit', retryAfter: 180 } }];
  await page.clock.install({ time: '2026-12-25T23:57:00' });
  await page.goto('/de/');
  await opener(page).click();
  await ask(page, 'x');
  await expect(notice(page)).toContainText(de.dailyLimit);
  await expect(input(page)).toHaveAttribute('placeholder', de.availableTomorrow);
  await page.clock.fastForward('03:01');
  await expect(notice(page)).toContainText(de.availableAgain);
});

test('explains a slow start and gives up on a silent server', async ({ page, chat }) => {
  chat.replies = [{ silent: true }];
  await page.clock.install();
  await page.goto('/de/');
  await opener(page).click();
  await ask(page, 'x');
  await expect.poll(() => chat.questions.length).toBe(1);
  await page.clock.fastForward(4100);
  await expect(page.locator('.chat__waiting')).toHaveText(de.starting);
  await page.clock.fastForward(27_000);
  await expect(notice(page)).toContainText(de.unavailable);
  await expect(face(page)).toHaveAttribute('data-face', 'off');
});

test('uses text instead of motion with prefers-reduced-motion', async ({ page, chat }) => {
  chat.replies = [{ silent: true }];
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/de/work/bmw-anomaly-detection/');
  await opener(page).click();
  await ask(page, 'x');
  await expect(page.locator('.chat__waiting')).toHaveText(de.reading);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
});

test.describe('section links in an answer', () => {
  const overview = { text: 'Übersicht: https://edmondskender.de/de/#work.' };

  test('scroll on the home page and leave the chat open', async ({ page, chat }) => {
    chat.replies = [overview];
    await page.goto('/de/');
    await opener(page).click();
    await ask(page, 'x');
    await answers(page).getByRole('link').click();
    await expect.poll(() => workTop(page)).toBeLessThan(120);
    await expect(dialog(page)).toBeVisible();
    expect(page.context().pages()).toHaveLength(1);
  });

  test('open the projects in a new tab from any other page', async ({ page, chat }) => {
    chat.replies = [overview];
    await page.goto('/de/work/bmw-anomaly-detection/');
    await opener(page).click();
    await ask(page, 'x');
    const [tab] = await Promise.all([page.waitForEvent('popup'), answers(page).getByRole('link').click()]);
    await expect(tab).toHaveURL(/\/de\/$/);
    await expect.poll(() => workTop(tab)).toBeLessThan(120);
    await expect(answers(page)).toHaveCount(1); // the conversation is not lost
    // The remembered section must not leak into this tab's next page.
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  });

  test.describe('on a phone', () => {
    test.use(PHONE);
    test('close the window, so the projects are visible', async ({ page, chat }) => {
      chat.replies = [overview];
      await page.goto('/de/');
      await opener(page).tap();
      await ask(page, 'x');
      await answers(page).getByRole('link').tap();
      await expect(dialog(page)).toBeHidden();
      await expect.poll(() => workTop(page)).toBeLessThan(120);
      await expect(page.locator('#work')).toBeFocused();
    });
  });
});

test('project links open a new tab, so the conversation stays', async ({ page }) => {
  await page.goto('/de/');
  await opener(page).click();
  await ask(page, 'x');
  const [tab] = await Promise.all([page.waitForEvent('popup'), answers(page).getByRole('link').first().click()]);
  await expect(tab).toHaveURL(/\/de\/work\/dictation-cleanup\/$/);
  await expect(answers(page)).toHaveCount(1);
});

test.describe('on a phone', () => {
  test.use(PHONE);

  test('the window fills the screen and keeps the keyboard away until it is needed', async ({ page }) => {
    await page.goto('/de/');
    await opener(page).tap();
    expect(await isModal(page)).toBe(true);
    await expect(page.locator('#chat-title')).toBeFocused(); // focus in the field would open the keyboard
    await expect(page.locator('.chat__head .bot')).toBeVisible();
    await expect
      .poll(() => dialog(page).evaluate((el) => (({ x, y, width, height }) => [x, y, width, height])(el.getBoundingClientRect())))
      .toEqual([0, 10, 390, 834]);
    const sizes = await page
      .locator('.chat button:visible')
      .evaluateAll((all) => all.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);

    await suggestions(page).first().tap();
    await expect(page.locator('.chat__question')).toBeFocused();
    await settled(page);

    await page.setViewportSize({ width: 844, height: 390 });
    await expect.poll(() => isModal(page)).toBe(true);
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect.poll(() => isModal(page)).toBe(false);
    await expect(dialog(page)).toBeVisible();
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'true');
  });
});

for (const width of [320, 360]) {
  test.describe(`at ${width}px`, () => {
    test.use({ ...PHONE, viewport: { width, height: 640 } });
    test('nothing scrolls sideways', async ({ page }) => {
      await page.goto('/de/');
      await opener(page).tap();
      await suggestions(page).first().tap();
      await settled(page);
      await expect(answers(page)).toHaveCount(1);
      const [site, log] = await page.evaluate(() =>
        [document.documentElement, document.getElementById('chat-log')!].map((el) => el.scrollWidth - el.clientWidth),
      );
      expect(site).toBeLessThanOrEqual(0);
      expect(log).toBeLessThanOrEqual(0);
    });
  });
}

for (const [width, height] of [[390, 190], [390, 235], [568, 190], [320, 300], [844, 190]]) {
  test.describe(`above an open keyboard, ${width}×${height}`, () => {
    test.use({ ...PHONE, viewport: { width, height } });
    test('everything needed is visible', async ({ page }) => {
      await page.goto('/de/');
      await opener(page).tap();
      await input(page).fill('a\nb\nc\nd\ne');
      await page.waitForTimeout(300); // opening animation
      const [sendEnd, privacyEnd, log] = await page.evaluate(() => [
        document.getElementById('chat-send')!.getBoundingClientRect().bottom,
        document.getElementById('chat-privacy')!.getBoundingClientRect().bottom,
        document.getElementById('chat-log')!.clientHeight,
      ]);
      expect(sendEnd).toBeLessThanOrEqual(height);
      expect(privacyEnd).toBeLessThanOrEqual(height);
      expect(log).toBeGreaterThanOrEqual(24);
    });
  });
}
