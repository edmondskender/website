export interface CloudPoint {
  x: number;
  y: number;
  c: number;
}

/** Small, fast seeded PRNG (mulberry32). Returns values in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Gaussian blobs whose centres sit on a ring around the middle, so clusters
 * stay visibly apart. Coordinates are normalised to [0, 1]; deterministic
 * for a given seed.
 */
export function generateClusters(seed: number, clusters: number, perCluster: number): CloudPoint[] {
  const rand = mulberry32(seed);
  const gauss = () => {
    // Box–Muller; 1 - rand() avoids log(0).
    const u = 1 - rand();
    const v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const rotation = rand() * 2 * Math.PI;
  const ring = 0.28;
  const spread = 0.075;
  const points: CloudPoint[] = [];

  for (let c = 0; c < clusters; c++) {
    const angle = rotation + (2 * Math.PI * c) / clusters + (rand() - 0.5) * 0.3;
    const r = clusters === 1 ? 0 : ring * (0.9 + rand() * 0.2);
    const cx = 0.5 + r * Math.cos(angle);
    const cy = 0.5 + r * Math.sin(angle);
    const sx = spread * (0.8 + rand() * 0.5);
    const sy = spread * (0.8 + rand() * 0.5);
    for (let i = 0; i < perCluster; i++) {
      points.push({ x: clamp01(cx + gauss() * sx), y: clamp01(cy + gauss() * sy), c });
    }
  }
  return points;
}

/** Cluster index that represents the active filter, or -1 for none/"all". */
export function clusterIndexFor(filters: readonly string[], active: string): number {
  return active === 'all' ? -1 : filters.indexOf(active);
}

/** Mean position of each cluster (used to place topic labels). */
export function clusterCentres(points: CloudPoint[], clusters: number): { x: number; y: number }[] {
  const sums = Array.from({ length: clusters }, () => ({ x: 0, y: 0, n: 0 }));
  for (const p of points) {
    const s = sums[p.c];
    s.x += p.x;
    s.y += p.y;
    s.n += 1;
  }
  return sums.map((s) => (s.n ? { x: s.x / s.n, y: s.y / s.n } : { x: 0.5, y: 0.5 }));
}

/** Shared settings so the static SVG fallback and the canvas draw the same cloud. */
export const CLOUD = { seed: 7, perCluster: 70, pad: 0.1, labelOffset: 0.21 } as const;

/** Where a topic label sits: pushed outward from the cloud's middle. */
export function labelPosition(centre: { x: number; y: number }): { x: number; y: number } {
  const dx = centre.x - 0.5;
  const dy = centre.y - 0.5;
  const len = Math.hypot(dx, dy) || 1;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // Labels are centred text, so keep a horizontal margin for their width.
  return {
    x: clamp(centre.x + (dx / len) * CLOUD.labelOffset, 0.12, 0.88),
    y: clamp(centre.y + (dy / len) * CLOUD.labelOffset, 0.03, 0.97),
  };
}

/** Seeded uniform noise: where points start before they cluster. */
export function startPositions(seed: number, n: number): { x: number; y: number }[] {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  return Array.from({ length: n }, () => ({ x: rand(), y: rand() }));
}

/**
 * Progress 0 → 1 of the load-time "clustering": one continuous ease-out
 * (cubic), so points fly in quickly and glide into place without stopping on
 * the way. `delay` staggers a point's start; every point still lands exactly
 * at `duration`.
 */
export function assemblyProgress(elapsed: number, duration: number, delay = 0): number {
  if (elapsed <= delay) return 0;
  if (elapsed >= duration) return 1;
  const s = (elapsed - delay) / (duration - delay);
  return 1 - (1 - s) ** 3;
}

/**
 * How much of the idle motion (breathing, drift) applies at a given assembly
 * progress. Rises continuously, so the cloud does not jump when it settles.
 */
export function settleWeight(progress: number): number {
  const p = clamp01(progress);
  return p * p * p;
}

/** Offset that pushes a point away from the cursor; zero outside `radius`. */
export function repel(
  point: { x: number; y: number },
  cursor: { x: number; y: number },
  radius: number,
  strength: number,
): { x: number; y: number } {
  const dx = point.x - cursor.x;
  const dy = point.y - cursor.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= radius) return { x: 0, y: 0 };
  const falloff = (1 - dist / radius) ** 2;
  if (dist < 1e-6) return { x: strength * falloff, y: 0 };
  return { x: (dx / dist) * strength * falloff, y: (dy / dist) * strength * falloff };
}

/** Index of the closest cluster centre within `reach`, or -1. */
export function nearestCluster(
  point: { x: number; y: number },
  centres: { x: number; y: number }[],
  reach: number,
): number {
  let best = -1;
  let bestDist = reach;
  centres.forEach((c, i) => {
    const d = Math.hypot(point.x - c.x, point.y - c.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

/**
 * Per-frame easing factor for a rate tuned at 60 fps, scaled to the actual
 * frame time, so motion covers the same distance per second at any refresh rate.
 */
export function easeFactor(ratePer60fps: number, dtMs: number): number {
  return 1 - (1 - ratePer60fps) ** (dtMs / (1000 / 60));
}

/** Longest frame step the animation clock accepts (ms). */
export const MAX_FRAME_MS = 50;

/**
 * Animation time that only runs while frames are drawn: the first frame
 * (`lastNow < 0`) starts at 0, and a long gap (hidden tab, stall) advances it by
 * at most `MAX_FRAME_MS`, so the assembly does not jump to its end.
 */
export function advanceClock(elapsed: number, lastNow: number, now: number): number {
  if (lastNow < 0) return elapsed;
  return elapsed + Math.min(Math.max(0, now - lastNow), MAX_FRAME_MS);
}
