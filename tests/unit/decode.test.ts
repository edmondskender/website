import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../src/lib/cloud';
import { DECODE, decodeFrame, settleTime } from '../../src/lib/decode';

const NAME = 'Edmond Skender';
const LETTERS = 13; // non-space characters in NAME

describe('settleTime', () => {
  it('settles the first letter at settleStartMs and the last at durationMs', () => {
    expect(settleTime(0, LETTERS)).toBe(DECODE.settleStartMs);
    expect(settleTime(LETTERS - 1, LETTERS)).toBe(DECODE.durationMs);
  });

  it('settles strictly left to right', () => {
    for (let i = 1; i < LETTERS; i++) {
      expect(settleTime(i, LETTERS)).toBeGreaterThan(settleTime(i - 1, LETTERS));
    }
  });
});

describe('decodeFrame', () => {
  it('scrambles every letter at the start but keeps the space', () => {
    const frame = decodeFrame(NAME, 0, mulberry32(1));
    expect(frame).toHaveLength(NAME.length);
    expect(frame[6]).toBe(' ');
    frame.forEach((g, i) => {
      if (NAME[i] === ' ') return;
      expect(g).not.toBe(NAME[i]);
      expect(DECODE.glyphs).toContain(g);
    });
  });

  it('shows the real name once the duration has passed', () => {
    expect(decodeFrame(NAME, DECODE.durationMs, mulberry32(2)).join('')).toBe(NAME);
  });

  it('has settled exactly the letters whose time has come', () => {
    // Letter index 4 among letters is "n" (string index 4); string index 7 is "S" (letter index 6).
    const frame = decodeFrame(NAME, settleTime(4, LETTERS), mulberry32(3));
    expect(frame.slice(0, 5).join('')).toBe('Edmon');
    for (let i = 5; i < NAME.length; i++) {
      if (NAME[i] === ' ') continue;
      expect(frame[i]).not.toBe(NAME[i]);
    }
  });
});
