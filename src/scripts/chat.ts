/**
 * The chat window: opening, conversation, limits and input. Requests are in
 * lib/chat-api.ts, links in lib/chat-links.ts, the bot's face in chat-bot.ts.
 * Nothing contacts the API before a visitor opens the window.
 */
import { site } from '../data/site';
import { getMessages } from '../i18n/messages';
import { askChat, ChatError, wakeChat, type ChatTurn } from '../lib/chat-api';
import { completePart, splitLinks, type ChatLink, type LinkNames } from '../lib/chat-links';
import { SCROLL_TARGET_KEY } from './anchors';
import { showFace, startBot } from './chat-bot';

const MAX_CHARACTERS = 500;
const MAX_HISTORY = 3;

const locale = document.documentElement.lang === 'de' ? 'de' : 'en';
const text = getMessages(locale).chat;

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const opener = byId<HTMLButtonElement>('chat-open');
const dialog = byId<HTMLDialogElement>('chat');
const title = byId('chat-title');
const log = byId('chat-log');
const form = byId<HTMLFormElement>('chat-form');
const input = byId<HTMLTextAreaElement>('chat-input');
const send = byId<HTMLButtonElement>('chat-send');
const count = byId('chat-count');
const status = byId('chat-status');

const api = dialog.dataset.api!;
const linkNames: LinkNames = JSON.parse(dialog.dataset.linkNames!);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = matchMedia('(max-width: 520px), (max-height: 480px)'); // same condition as in chat.css
const touch = matchMedia('(pointer: coarse)');

let working = false; // a question is on its way
let failed = false; // the last try went wrong, the bot stays grey
let locked = false; // a limit is reached
let returnFocus = true;
const asked = new Set<string>();
const turns: ChatTurn[] = [];

function showRestingFace() {
  showFace(failed ? 'off' : !dialog.open ? 'idle' : input.value ? 'listening' : 'awake');
}

// ---------- Opening and closing ----------

// On a large screen the page beside the window stays usable. On a phone it is covered and blocked.
function showDialog() {
  if (smallScreen.matches) dialog.showModal();
  else dialog.show();
  fitInput();
}

function open() {
  wakeChat(api);
  if (!log.children.length) {
    addRow('p', '', text.intro);
    showSuggestions();
  }
  fitVisibleArea();
  showDialog();
  opener.setAttribute('aria-expanded', 'true');
  if (!working) showRestingFace();
  // Not into the field on a touchscreen: the keyboard would cover the suggestions.
  (touch.matches ? title : input).focus({ preventScroll: true });
}

opener.addEventListener('click', () => (dialog.open ? dialog.close() : open()));
byId('chat-close').addEventListener('click', () => dialog.close());
for (const element of [opener, dialog] as HTMLElement[]) {
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !dialog.open || event.isComposing) return;
    event.preventDefault();
    dialog.close();
  });
}
dialog.addEventListener('close', () => {
  if (dialog.open) return; // only switched between phone and desktop view
  opener.setAttribute('aria-expanded', 'false');
  if (returnFocus) opener.focus({ preventScroll: true });
  returnFocus = true;
  if (!working) showRestingFace();
});
smallScreen.addEventListener('change', () => {
  if (!dialog.open) return;
  const focused = document.activeElement as HTMLElement | null;
  dialog.close();
  showDialog();
  focused?.focus({ preventScroll: true });
});

// A phone keyboard shrinks only the visible area, not the page.
function fitVisibleArea() {
  const area = window.visualViewport;
  if (!area || area.scale > 1.01) return; // zoomed in: keep the size
  dialog.style.setProperty('--visible-height', `${area.height}px`);
  dialog.style.setProperty('--visible-top', `${area.offsetTop}px`);
}
window.visualViewport?.addEventListener('resize', fitVisibleArea);
window.visualViewport?.addEventListener('scroll', fitVisibleArea);

const shrinkOpener = () => opener.classList.toggle('is-compact', scrollY > 120);
addEventListener('scroll', shrinkOpener, { passive: true });
shrinkOpener();

// ---------- Conversation ----------

function addRow(tag: 'p' | 'div', className: string, content = '', speaker = '') {
  const row = document.createElement(tag);
  row.className = className;
  if (speaker) {
    const name = document.createElement('span');
    name.className = 'visually-hidden';
    name.textContent = `${speaker}: `;
    row.append(name);
  }
  row.append(content);
  log.append(row);
  return row;
}

// Scrolls along, but only until the question is at the top, so the start of the answer stays readable.
// Once the visitor scrolls, the position is theirs.
let followed: HTMLElement | null = null;
let lastPosition = 0;
function follow(row?: HTMLElement) {
  if (row) followed = row;
  else if (Math.abs(log.scrollTop - lastPosition) > 2) return;
  if (!followed) return;
  log.scrollTop = followed.offsetTop - 12;
  lastPosition = log.scrollTop;
}

// Screen readers hear the finished answer once, not every word.
function announce(message: string) {
  status.textContent = '';
  setTimeout(() => {
    status.textContent = message;
  }, 50);
}

function button(label: string, onClick: () => void) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', onClick);
  return element;
}

let suggestions: HTMLElement | null = null;
function showSuggestions() {
  const questions = text.suggestions.filter((question) => !asked.has(question)).slice(0, asked.size ? 2 : 3);
  if (!questions.length) return;
  suggestions = addRow('div', 'chat__suggestions');
  suggestions.setAttribute('role', 'group');
  suggestions.setAttribute('aria-label', text.suggestionsAria);
  suggestions.append(...questions.map((question) => button(question, () => ask(question))));
}

function anchor({ text: content, href, label }: ChatLink) {
  const link = document.createElement('a');
  link.textContent = content;
  link.href = href;
  if (label) link.setAttribute('aria-label', label);
  if (href.startsWith('mailto:')) return link;

  if (link.origin === location.origin && link.hash) {
    if (link.pathname === location.pathname) {
      // anchors.ts scrolls to the section. On a phone the window would cover it.
      link.addEventListener('click', () => {
        if (!smallScreen.matches) return;
        returnFocus = false;
        dialog.close();
      });
      return link;
    }
    // The site opens at the top unless a section is remembered (see anchors.ts). A tab opened
    // by script starts with a copy of this tab's sessionStorage, so it finds the section there.
    link.addEventListener('click', (event) => {
      sessionStorage.setItem(SCROLL_TARGET_KEY, link.hash);
      event.preventDefault();
      window.open(link.href, '_blank');
      sessionStorage.removeItem(SCROLL_TARGET_KEY);
    });
  }
  link.target = '_blank'; // in this tab the conversation would be lost
  link.rel = 'noopener';
  return link;
}

const withLinks = (content: string) =>
  splitLinks(content, linkNames, locale).map((part) => (typeof part === 'string' ? part : anchor(part)));

// ---------- Questions ----------

function ask(question: string) {
  if (working || locked) return;
  asked.add(question);
  log.querySelectorAll('.chat__notice button').forEach((old) => old.remove());
  const row = addRow('p', 'chat__question', question, text.you);
  row.tabIndex = -1; // takes the focus on a touchscreen, see fetchAnswer()
  fetchAnswer(question, row);
}

async function fetchAnswer(question: string, questionRow: HTMLElement) {
  working = true;
  failed = false;
  suggestions?.remove();
  checkInput();
  const row = addRow('p', 'chat__waiting');
  if (reducedMotion.matches) row.textContent = text.reading;
  follow(questionRow);
  showFace('reading');
  announce(text.searching);
  // The clicked button is gone, the focus needs a new place.
  if (dialog.open) (touch.matches ? questionRow : input).focus({ preventScroll: true });

  const slow = setTimeout(() => {
    row.textContent = text.starting;
    announce(text.starting);
    follow();
  }, 4000);

  let answer = '';
  let shown = 0;
  const show = (part: string) => {
    if (!part) return;
    if (!shown) {
      row.className = 'chat__answer';
      row.textContent = '';
    }
    row.append(...withLinks(part));
    shown += part.length;
    follow();
  };

  let error: ChatError | null = null;
  try {
    for await (const part of askChat(api, { question, lang: locale, history: turns.slice(-MAX_HISTORY) })) {
      clearTimeout(slow);
      if (typeof part === 'boolean') {
        showFace(part ? 'happy' : 'unknown');
        continue;
      }
      answer += part;
      if (!reducedMotion.matches) show(completePart(answer.slice(shown)));
    }
  } catch (caught) {
    error = caught instanceof ChatError ? caught : new ChatError('unavailable');
  }
  clearTimeout(slow);
  show(answer.slice(shown));

  if (error) {
    if (!shown) row.remove();
    showFailure(error, () => {
      row.remove();
      fetchAnswer(question, questionRow);
    });
  } else {
    turns.push({ question, answer });
    announce(row.textContent ?? '');
    await new Promise((done) => setTimeout(done, 900)); // time to nod or shake the head
    showSuggestions();
  }
  follow();
  working = false;
  checkInput();
  showRestingFace();
}

// ---------- Failures ----------

function showFailure({ kind, until }: ChatError, retry: () => void) {
  // Only the shown time is rounded up to the full minute, so it is never too early.
  const time = new Date(Math.ceil(until / 60_000) * 60_000).toLocaleTimeString(locale === 'de' ? 'de-DE' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const [message, placeholder] = {
    aborted: [text.aborted],
    unavailable: [text.unavailable],
    visitorLimit: [text.visitorLimit(time), text.availableFrom(time)],
    dailyLimit: [text.dailyLimit, text.availableTomorrow],
  }[kind];

  failed = true;
  const notice = addRow('div', 'chat__notice');
  notice.append(...withLinks(`${message} ${text.writeInstead} ${site.email}`));
  announce(notice.textContent ?? '');
  const offerRetry = () =>
    notice.append(
      button(text.retry, () => {
        notice.remove();
        retry();
      }),
    );

  if (!placeholder) {
    offerRetry();
    return;
  }
  lock(placeholder);
  // Looks at the clock every second: one long timer would be late if the computer sleeps in between.
  const clock = setInterval(() => {
    if (Date.now() < until) return;
    clearInterval(clock);
    lock(null);
    notice.replaceChildren(text.availableAgain);
    announce(text.availableAgain);
    offerRetry();
  }, 1000);
}

function lock(placeholder: string | null) {
  locked = failed = placeholder !== null;
  input.readOnly = locked;
  input.placeholder = placeholder ?? text.placeholder;
  checkInput();
  if (!working) showRestingFace();
}

// ---------- Input ----------

function checkInput() {
  const length = input.value.trim().length;
  const left = MAX_CHARACTERS - length;
  send.disabled = working || locked || !length || left < 0;
  count.hidden = left > 100;
  count.classList.toggle('is-too-long', left < 0);
  count.textContent = left < 0 ? text.tooLong(-left) : text.charactersLeft(left);
  fitInput();
}

function fitInput() {
  if (!dialog.open) return; // an invisible field has no height to measure
  input.style.height = 'auto';
  input.style.height = `${input.scrollHeight}px`;
}
addEventListener('resize', fitInput);

input.addEventListener('input', () => {
  checkInput();
  if (!working) showRestingFace();
});
input.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  form.requestSubmit();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (send.disabled) return;
  const question = input.value.trim();
  input.value = '';
  ask(question);
});

startBot(() => !working && !dialog.open);
opener.hidden = false;
