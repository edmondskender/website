/**
 * The bot's face. Every movement means something:
 *
 *   idle       nobody is near: one eye open, the other is the cursor of the "ES_" mark
 *   awake      the mouse is near or the window is open
 *   listening  the visitor is typing
 *   reading    the AI is working, replaces a spinner
 *   happy      here is the answer: it nods once
 *   unknown    the profile does not say: it shakes its head
 *   off        the chat is not available
 */
export type Face = 'idle' | 'awake' | 'listening' | 'reading' | 'happy' | 'unknown' | 'off';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// One sits in the button, one in the window's head. Only one is visible at a time, both show the same face.
const bots = [...document.querySelectorAll<SVGElement>('.bot')];
const inButton = document.querySelector<SVGElement>('.chat-open .bot');

export function showFace(face: Face) {
  for (const bot of bots) bot.dataset.face = face;
}

const looksAround = () => ['idle', 'awake'].includes(inButton?.dataset.face ?? '');

function lookTo(x: number, y: number) {
  inButton?.style.setProperty('--look-x', `${x.toFixed(1)}px`);
  inButton?.style.setProperty('--look-y', `${y.toFixed(1)}px`);
}

function blinkNowAndThen() {
  setTimeout(
    () => {
      if (!reducedMotion.matches && (looksAround() || inButton?.dataset.face === 'listening')) {
        bots.forEach((bot) => bot.classList.add('is-blinking'));
        setTimeout(() => bots.forEach((bot) => bot.classList.remove('is-blinking')), 130);
      }
      blinkNowAndThen();
    },
    3200 + Math.random() * 3500,
  );
}

/** Lets the bot blink and follow the mouse. It wakes up for a mouse nearby while `isResting`. */
export function startBot(isResting: () => boolean) {
  addEventListener('pointermove', (event) => {
    if (!inButton || event.pointerType !== 'mouse' || reducedMotion.matches || !looksAround()) return;
    const box = inButton.getBoundingClientRect();
    const dx = event.clientX - box.x - box.width / 2;
    const dy = event.clientY - box.y - box.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const share = Math.min(1, distance / 140);
    lookTo((dx / distance) * 6 * share, (dy / distance) * 4 * share);
    if (isResting()) showFace(distance < 130 ? 'awake' : 'idle');
  });
  document.documentElement.addEventListener('pointerleave', () => lookTo(0, 0));
  blinkNowAndThen();
}
