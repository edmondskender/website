# Entrance Animations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Decode the name on load, stagger the rest of the hero in, and reveal home-page sections once as they scroll into view — without a library.

**Architecture:** A pure, unit-tested `src/lib/decode.ts` computes which glyph each letter shows at a given time; `src/scripts/decode.ts` drives it with `requestAnimationFrame`. The hero stagger is pure CSS (`@keyframes` + `animation-delay`). `src/scripts/reveal.ts` marks below-the-fold sections as pending and reveals them with an `IntersectionObserver`; `anchors.ts` tells it about section jumps so jump targets appear instantly.

**Tech Stack:** Astro 7, TypeScript, plain CSS, Vitest (unit), Playwright (e2e against `astro build` + preview).

**Spec:** `docs/superpowers/specs/2026-12-11-entrance-animations-design.md`

## Global Constraints

- No animation library; no new dependencies.
- Animate only `opacity` and `transform` (the decode swaps glyph text, nothing else).
- With `prefers-reduced-motion: reduce`, nothing animates and nothing starts hidden.
- Without JS (or if a script fails), all content is visible as today.
- Name decode ≈ 0.8 s total, starts immediately, left to right.
- Hero items: about 80 ms apart, rise 12 px, start as the name settles (~400 ms).
- Sections: rise 12–16 px and fade in once; heading first, then content; cards staggered; no replay on scroll up.
- Section jumps ("View work", nav links, "← All work" arrival) show the target at once.
- The name never shifts layout; assistive tech reads "Edmond Skender".
- Project pages (`/work/...`) unchanged.
- Existing unit and e2e tests keep passing.

## Review Focus

1. Script loads late (slow network): the name must already read "Edmond Skender", never blank or scrambled-and-stuck — Task 2 e2e "name is readable when the script is delayed".
2. Arriving from a project page via "← All work" lands mid-page: sections above and at the target are visible — Task 4 e2e "arrival at #work shows it at once".
3. The project filter hides/shows cards after reveal: revealed cards stay visible — Task 4 e2e "filtered cards stay visible".
4. Narrow mobile viewport (Pixel 7): the decoding name stays inside its line and does not wrap differently — Task 2 e2e "name box is stable while decoding" runs on desktop and Pixel 7.
5. Reloading while scrolled down starts at the top (existing behaviour): sections below the fold are pending again, not stuck visible-without-animation or hidden — covered by Task 4 e2e "below-the-fold section reveals on scroll" after a reload.

---

### Task 1: Decode timing (pure logic)

**Files:**
- Create: `src/lib/decode.ts`
- Test: `tests/unit/decode.test.ts`

**Interfaces:**
- Produces:
  - `export const DECODE = { durationMs: 800, settleStartMs: 250, glyphs: string, frameMs: 45 }` — letters settle evenly between `settleStartMs` and `durationMs`, left to right; `glyphs` = upper- and lower-case Latin letters (same font, similar widths).
  - `export function settleTime(index: number, count: number): number` — ms at which letter `index` of `count` non-space letters settles.
  - `export function decodeFrame(target: string, elapsedMs: number, rand: () => number): string[]` — one glyph per character of `target`; spaces stay `' '`; settled letters are the real char; unsettled ones a random glyph from `DECODE.glyphs` (never equal to the real char).

- [ ] **Step 1: Write the failing tests** in `tests/unit/decode.test.ts`:
  - `settleTime`: first letter `=== DECODE.settleStartMs`, last `=== DECODE.durationMs`, strictly increasing.
  - `decodeFrame('Edmond Skender', 0, rand)`: length 14, index 6 is `' '`, every other entry differs from the real char.
  - `decodeFrame(name, DECODE.durationMs, rand).join('') === 'Edmond Skender'`.
  - Mid-way (`elapsed = settleTime(4, 13)`): letters 0–4 settled, letters 5+ (non-space) not.
  - Uses `mulberry32` from `src/lib/cloud.ts` as `rand` for determinism.
- [ ] **Step 2: Run** `npx vitest run tests/unit/decode.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement** `src/lib/decode.ts` per Interfaces. Index letters by non-space position so the space does not consume a settle slot.
- [ ] **Step 4: Run** `npm test` — expect all PASS.
- [ ] **Step 5: Commit** `feat(hero): decode timing for the name`.

### Task 2: Name decode in the hero

**Files:**
- Create: `src/scripts/decode.ts`
- Modify: `src/components/Hero.astro` (h1 markup, styles, script import)
- Test: `tests/e2e/entrance.spec.ts` (new)

**Interfaces:**
- Consumes: `DECODE`, `decodeFrame` from Task 1.
- Produces: markup contract used by tests:
  ```html
  <h1 id="hero-title" class="hero__name" data-decode>
    <span class="visually-hidden">Edmond Skender</span>
    <span class="hero__letters" aria-hidden="true">
      <span data-glyph="E">E</span>…<span> </span>…
    </span>
  </h1>
  ```
  The h1 gets class `is-decoded` when finished.

**Approach:** Each letter span holds its real char as text (this reserves its width, so nothing moves) and the visible glyph comes from `::after { content: attr(data-glyph) }`, absolutely centred over it. Under `.js` and `prefers-reduced-motion: no-preference` the span text is `color: transparent`; glyphs use `var(--text)` by default and `var(--accent)` while the script marks a letter `data-scrambling` (removed when it settles), so a letter the script never touched looks final. Because `data-glyph` is server-rendered as the real char, a missing or late script still shows the correct name. The script runs only when reduced motion is off, updates glyphs at most every `DECODE.frameMs`, and stops itself at `DECODE.durationMs`.

- [ ] **Step 1: Write failing e2e tests** in `tests/e2e/entrance.spec.ts` (`describe('name decode')`):
  - "keeps an accessible name": `getByRole('heading', { level: 1 })` has name `'Edmond Skender'`.
  - "scrambles, then settles": `addInitScript` installs a MutationObserver counting `data-glyph` changes; after 1500 ms count > 0, glyphs joined === `'Edmond Skender'`, h1 has class `is-decoded`.
  - "name box is stable while decoding": h1 `boundingBox()` at ~100 ms equals the one at 1500 ms (±0.5 px); run for desktop and `devices['Pixel 7']`.
  - "name is readable when the script is delayed": route `**/_astro/*.js` with 1500 ms delay; at 300 ms glyphs joined === `'Edmond Skender'`.
  - "does nothing under reduced motion": `emulateMedia({ reducedMotion: 'reduce' })` → mutation count stays 0 over 1000 ms.
- [ ] **Step 2: Run** `npm run test:e2e -- entrance` — expect FAIL.
- [ ] **Step 3: Implement** markup + styles in `Hero.astro` and `src/scripts/decode.ts`; import it from the hero's existing `<script>`.
- [ ] **Step 4: Run** `npm run test:e2e` — all PASS (incl. existing cloud and landing tests).
- [ ] **Step 5: Commit** `feat(hero): decode the name on load`.

### Task 3: Hero stagger

**Files:**
- Modify: `src/components/Hero.astro`
- Test: `tests/e2e/entrance.spec.ts`

**Approach:** Pure CSS inside `@media (prefers-reduced-motion: no-preference)`: `.hero__role`, `.hero__location`, `.hero__status`, `.hero__actions` get `style="--i:0..3"` and `animation: hero-in 500ms cubic-bezier(0.2, 0.7, 0.2, 1) both; animation-delay: calc(400ms + var(--i) * 80ms)`; `hero-in` goes from `opacity: 0; transform: translateY(12px)` to none. `.hero__dot` pulses once via a `::after` ring animating `transform: scale()` and `opacity`, delayed to start with `.hero__status`. No JS involved, so no failure mode.

- [ ] **Step 1: Write failing e2e tests:**
  - "hero items fade in after the name": at ~50 ms `.hero__actions` computed opacity < 1; at 1500 ms all four items opacity === '1' and transform === 'none'.
  - "hero items are static under reduced motion": at 50 ms all four have opacity '1'.
- [ ] **Step 2: Run** — expect FAIL on the first test.
- [ ] **Step 3: Implement** the CSS.
- [ ] **Step 4: Run** `npm run test:e2e` — all PASS.
- [ ] **Step 5: Commit** `feat(hero): stagger the hero in after the name`.

### Task 4: Section reveal on scroll

**Files:**
- Create: `src/scripts/reveal.ts`
- Modify: `src/pages/index.astro` (import the script), `src/scripts/anchors.ts` (`goToSection` dispatches the jump event), `src/styles/global.css` (reveal styles)
- Test: `tests/e2e/entrance.spec.ts`

**Interfaces:**
- `anchors.ts` `goToSection(target, smooth)` dispatches `document.dispatchEvent(new CustomEvent('section-jump', { detail: target }))` before scrolling.
- `reveal.ts` states on `main > .section`: attribute `data-reveal="pending" | "shown" | "instant"`.

**Approach:** On init, only if reduced motion is off: every `main > .section` whose top is below the viewport bottom gets `data-reveal="pending"`; sections at or above the viewport are left alone. The script sets `--reveal-i` on each direct child (heading block = 0, then 1, 2…) and on each `.cards > li` (`1 + index * 0.6`, capped at 6). An `IntersectionObserver` (`rootMargin: '0px 0px -10% 0px'`) sets `shown` and unobserves. On `section-jump`: the target and every pending section above it become `instant`. CSS in `global.css` (under `prefers-reduced-motion: no-preference`): `[data-reveal='pending'] > *, [data-reveal='pending'] .cards > li { opacity: 0; transform: translateY(14px) }`; `shown` transitions both over 550 ms with `transition-delay: calc(var(--reveal-i, 0) * 80ms)`; `instant` has no transition. Since only JS ever adds `pending`, no-JS and failed-JS pages show everything.

- [ ] **Step 1: Write failing e2e tests:**
  - "below-the-fold section reveals on scroll": after load (and again after `page.reload()`), `#experience` has `data-reveal="pending"`; scroll it into view; within 1500 ms its heading has opacity '1' and attribute `shown`.
  - "reveals once": scroll down past `#experience`, back to top, down again → attribute stays `shown`.
  - "View work shows the work at once": click "View work"; poll `workTop < 120`; immediately `#work` `data-reveal` is `instant` or absent and first card opacity '1'.
  - "arrival at #work shows it at once": from `/work/bmw-anomaly-detection/` click "← All work"; `#work` first card opacity '1' within 200 ms of arrival.
  - "filtered cards stay visible": after reveal, click a filter chip and then "all"; every visible card has opacity '1'.
  - "everything visible without JS": `test.use({ javaScriptEnabled: false })` — no `[data-reveal]` attributes; `#contact` heading opacity '1'.
  - "no reveal under reduced motion": no `[data-reveal]` attributes.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** `reveal.ts`, the anchors event, the CSS, and the import in `index.astro`.
- [ ] **Step 4: Run** `npm test && npm run test:e2e` — all PASS.
- [ ] **Step 5: Commit** `feat(sections): reveal sections once as they scroll into view`.

### Task 5: Verify in the browser

- [ ] **Step 1:** `npx astro check` — 0 errors.
- [ ] **Step 2:** Open the dev server preview; watch a fresh load (name, hero, cloud together), scroll through all sections, click nav links, toggle reduced motion. Screenshot the hero mid-decode and a section mid-reveal.
- [ ] **Step 3:** Fix any timing that feels off within the Global Constraints numbers; re-run `npm run test:e2e`.
