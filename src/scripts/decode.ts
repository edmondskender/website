import { DECODE, decodeFrame } from '../lib/decode';

const title = document.querySelector<HTMLElement>('[data-decode]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (title && !reduceMotion) {
  const letters = [...title.querySelectorAll<HTMLElement>('[data-glyph]')];
  const target = letters.map((l) => l.textContent ?? '').join('');
  const start = performance.now();
  let last = -Infinity;

  const step = (now: number) => {
    const elapsed = now - start;
    const done = elapsed >= DECODE.durationMs;
    if (done || now - last >= DECODE.frameMs) {
      last = now;
      const frame = decodeFrame(target, elapsed, Math.random);
      for (let i = 0; i < letters.length; i++) {
        const settled = frame[i] === target[i];
        letters[i].dataset.glyph = frame[i];
        letters[i].toggleAttribute('data-scrambling', !settled);
      }
    }
    if (done) {
      title.classList.replace('is-decoding', 'is-decoded');
    } else {
      requestAnimationFrame(step);
    }
  };

  title.classList.add('is-decoding');
  requestAnimationFrame(step);
}
