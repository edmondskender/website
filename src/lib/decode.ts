/**
 * Timing of the hero name's decode effect: every letter cycles through random
 * glyphs and settles on its real character, left to right.
 */
export const DECODE = {
  /** The last letter settles here; the effect is over. */
  durationMs: 800,
  /** The first letter settles here. */
  settleStartMs: 250,
  /** Same font, similar widths, so the scramble stays inside each letter's box. */
  glyphs: 'ABCDEFGHKMNOPRSUVXYZabcdeghknopqrsuvxyz',
  /** Glyphs change at most this often, so the scramble is readable as letters. */
  frameMs: 45,
} as const;

/** Milliseconds at which letter `index` of `count` letters settles. */
export function settleTime(index: number, count: number): number {
  if (count <= 1) return DECODE.durationMs;
  return DECODE.settleStartMs + ((DECODE.durationMs - DECODE.settleStartMs) * index) / (count - 1);
}

/** One glyph per character of `target` at `elapsedMs`; spaces stay spaces. */
export function decodeFrame(target: string, elapsedMs: number, rand: () => number): string[] {
  const chars = [...target];
  const count = chars.filter((c) => c !== ' ').length;
  let letter = 0;
  return chars.map((c) => {
    if (c === ' ') return c;
    const settled = elapsedMs >= settleTime(letter++, count);
    if (settled) return c;
    let g = c;
    while (g === c) g = DECODE.glyphs[Math.floor(rand() * DECODE.glyphs.length)];
    return g;
  });
}
