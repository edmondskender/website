# Performance log

Every attempt, kept or reverted, so a dead idea is not tried twice.
Measure before and after the same way; neutral changes are reverted.

## Baseline (2026-12-13)

Headless Chrome, 1440×900, no GPU. Live site with simulated 4G (150 ms latency).

| Metric | Value |
|---|---|
| LCP (first visit / reload) | 1648 ms / ~1400 ms (`.hero__status`, held back by the entrance animation) |
| CLS | 0.001 |
| Transfer | ~170 KB, of which ~124 KB fonts |
| Frame rate | steady 60 fps, also at 4× CPU throttling; only the first frame 67–124 ms |
| Cloud loop (main thread) | ~5 % at 1× CPU, ~17 % at 4× CPU while in view |
| Reload | 12 × `304` (every asset revalidated, `max-age=0`), load 483 ms |

## Attempts

| Idea | Baseline → Result | Verdict | Why |
|---|---|---|---|
| `Cache-Control: immutable` for `/_astro/*` (netlify.toml) | Reload: 12 × 304, FCP 344 ms, load 483 ms, LCP ~1400 ms → 0 round trips (served from cache), FCP ~188 ms, load ~177 ms, LCP ~1260 ms (3 runs × 2 reloads, spread < 10 ms) | kept | Hashed file names never change content, so revalidating them is wasted round trips. |

Ideas not tried yet: preload the two most used font files; lighter start
(fewer overlapping entrance animations); check `backdrop-filter` on the nav over
the animated canvas with a GPU trace.
