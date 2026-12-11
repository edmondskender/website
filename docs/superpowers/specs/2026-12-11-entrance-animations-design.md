# Entrance animations — design

Small change. Status: draft, waiting for approval.

## Intent

When the home page opens, the name should appear in a memorable way that fits the
site's "technical & dark" look and the point cloud that assembles from noise. The
rest of the hero and the sections further down should appear smoothly instead of
just being there. It should feel deliberate and calm, not flashy.

## Goals

- **Name: decode effect** (chosen by Edmond). Each letter of "Edmond Skender"
  cycles through random characters and locks onto the right one, left to right,
  in about 0.8 s. Starts right away, so it finishes while the cloud (2.2 s) is
  still assembling.
- **Rest of the hero:** role, location, status and buttons fade in and rise
  slightly, one after the other (about 80 ms apart), starting as the name settles.
  The status dot pulses once.
- **Sections:** each section fades in and rises 12–16 px once when it enters the
  viewport: heading first, then content. Project cards come in slightly staggered.
  Nothing replays when scrolling back up.

## Non-goals / anti-goals

- No animation library (no Motion, no GSAP): CSS plus a little plain JS.
- No content that stays hidden: without JS, or if the script fails, everything is
  visible as it is today.
- With "reduce motion" turned on, nothing animates (same rule as the cloud and the
  nav cursor).
- A jump to a section ("View work", "All work" from a project page) must show the
  content at once, never a blank area fading in. The existing e2e tests in
  `tests/e2e/landing.spec.ts` must keep passing.
- The name must not shift the layout while it decodes, and screen readers and
  search engines must read "Edmond Skender", never scrambled letters.
- Project pages (`/work/...`) are not touched.

## Approaches

1. **CSS + IntersectionObserver (chosen).** Hidden start states apply only under
   `.js` and `prefers-reduced-motion: no-preference`; a small script adds a class
   when a section enters the viewport. Works in every current browser.
2. CSS scroll-driven animations (`animation-timeline: view()`). No JS for the
   sections, but not supported in every browser yet and harder to make "play once".
3. Motion library. Nice API, but extra JavaScript on a site that has none of it
   and doesn't need it.

Approach 1 was my call: it matches what the site already does (`.js` class,
reduced-motion guards, plain scripts in `src/scripts/`).

## Decided details

- The real name stays in the `<h1>` for assistive tech and SEO; the animated
  letters sit in an `aria-hidden` layer on top. The final text reserves the space,
  so nothing moves.
- Scramble characters come from the same font, so the effect stays inside the
  name's footprint.
- Animate only `opacity` and `transform`.

## Left to the builder

- Exact timings and easing, within the numbers above.
- Which elements inside each section count as "content" for the stagger.
- How sections already above or inside the viewport on load are shown (they
  should simply be visible, without waiting for a scroll).
