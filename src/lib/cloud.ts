export interface CloudPoint {
  x: number;
  y: number;
  z: number;
  c: number;
}

/** Viewing direction: turn around the vertical axis, then tilt (radians). */
export interface View {
  yaw: number;
  pitch: number;
}

/** First view: turned and tilted a little, so the depth shows at once. */
export const INITIAL_VIEW: View = { yaw: 0.6, pitch: -0.35 };
/** Tilt limit (±60°), so the clusters never stack into an unreadable column. */
export const MAX_PITCH = Math.PI / 3;
/** Pointer travel (px) below which a press counts as a click, not a drag. */
export const DRAG_THRESHOLD_PX = 5;
/** The same for a finger, which rolls a little on every tap. */
export const TOUCH_DRAG_THRESHOLD_PX = 10;
/** Camera distance from the middle, in cloud units: smaller = stronger perspective. */
export const CAMERA_DISTANCE = 4;
/** Share of the spin velocity left after one second of coasting. */
const FRICTION = 0.04;
/** Largest distance of any point from the middle, so every view fits the canvas. */
const MAX_RADIUS = 0.5;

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
 * Gaussian blobs whose centres sit on a steep spiral around the vertical axis:
 * each cluster at its own height, so turning the cloud around that axis (its
 * own slow spin) never hides one cluster behind another. Coordinates are normalised to
 * [0, 1] and every point lies within MAX_RADIUS of the middle; deterministic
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

  // A random turn around the vertical axis, so the seed shapes the layout.
  const turn = rand() * 2 * Math.PI;
  const ring = 0.3;
  // Spiral shape: height stretch, horizontal radius and turn between clusters.
  const tall = 1.3;
  const wide = 0.8;
  const step = 2;
  const spread = 0.07;
  const points: CloudPoint[] = [];

  for (let c = 0; c < clusters; c++) {
    const fy = clusters === 1 ? 0 : 1 - (2 * (c + 0.5)) / clusters;
    const fa = turn + c * step;
    const r = clusters === 1 ? 0 : ring * (0.9 + rand() * 0.2);
    const dir = { x: wide * Math.cos(fa), y: tall * fy, z: wide * Math.sin(fa) };
    const cx = 0.5 + r * dir.x;
    const cy = 0.5 + r * dir.y;
    const cz = 0.5 + r * dir.z;
    const sx = spread * (0.8 + rand() * 0.5);
    const sy = spread * (0.8 + rand() * 0.5);
    const sz = spread * (0.8 + rand() * 0.5);
    for (let i = 0; i < perCluster; i++) {
      points.push({ ...clampToBall(cx + gauss() * sx, cy + gauss() * sy, cz + gauss() * sz), c });
    }
  }
  return points;
}

/** Pulls a point back inside the ball of MAX_RADIUS around the middle. */
function clampToBall(x: number, y: number, z: number): { x: number; y: number; z: number } {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const dz = z - 0.5;
  const d = Math.hypot(dx, dy, dz);
  const k = d > MAX_RADIUS ? MAX_RADIUS / d : 1;
  return { x: 0.5 + dx * k, y: 0.5 + dy * k, z: 0.5 + dz * k };
}

/** Turns a vector around the vertical axis (yaw), then the horizontal one (pitch). */
function rotate(v: { x: number; y: number; z: number }, view: View): { x: number; y: number; z: number } {
  const cy = Math.cos(view.yaw);
  const sy = Math.sin(view.yaw);
  const x1 = v.x * cy + v.z * sy;
  const z1 = -v.x * sy + v.z * cy;
  const cp = Math.cos(view.pitch);
  const sp = Math.sin(view.pitch);
  return { x: x1, y: v.y * cp - z1 * sp, z: v.y * sp + z1 * cp };
}

/**
 * Where a cloud point lands on the flat canvas for a view: x and y in the same
 * normalised space as before, `depth` towards the viewer (positive = nearer)
 * and `scale` for the perspective size (1 at the middle).
 */
export function project(
  p: { x: number; y: number; z: number },
  view: View,
): { x: number; y: number; depth: number; scale: number } {
  const r = rotate({ x: p.x - 0.5, y: p.y - 0.5, z: p.z - 0.5 }, view);
  const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE - r.z);
  return { x: 0.5 + r.x * scale, y: 0.5 + r.y * scale, depth: r.z, scale };
}

/** Projected (on-canvas) centre of each cluster for a view. */
export function projectedCentres(points: CloudPoint[], clusters: number, view: View): { x: number; y: number }[] {
  return clusterCentres(points, clusters).map((c) => {
    const q = project(c, view);
    return { x: q.x, y: q.y };
  });
}

/** Keeps the tilt within ±MAX_PITCH. */
export function clampPitch(pitch: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
}

/**
 * Whether a pointer moved far enough since the press to count as a drag. A
 * finger turns the cloud only on a mostly sideways swipe; vertical ones belong
 * to the page's scrolling.
 */
export function isDrag(dx: number, dy: number, touch = false): boolean {
  if (!touch) return Math.hypot(dx, dy) > DRAG_THRESHOLD_PX;
  return Math.hypot(dx, dy) > TOUCH_DRAG_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy);
}

/**
 * Eases a tilt back towards the starting tilt (frame-rate independent). The
 * clusters are laid out to stay apart while the cloud spins at that tilt.
 */
export function relaxPitch(pitch: number, dtMs: number): number {
  return pitch + (INITIAL_VIEW.pitch - pitch) * easeFactor(0.03, dtMs);
}

/** Spin velocity after coasting for `dtMs`; independent of the frame rate. */
export function decayVelocity(v: number, dtMs: number): number {
  return v * FRICTION ** (dtMs / 1000);
}

/** Cluster index that represents the active filter, or -1 for none/"all". */
export function clusterIndexFor(filters: readonly string[], active: string): number {
  return active === 'all' ? -1 : filters.indexOf(active);
}

/** Mean position of each cluster (used to place topic labels and crosses). */
export function clusterCentres(
  points: { x: number; y: number; z?: number; c: number }[],
  clusters: number,
): { x: number; y: number; z: number }[] {
  const sums = Array.from({ length: clusters }, () => ({ x: 0, y: 0, z: 0, n: 0 }));
  for (const p of points) {
    const s = sums[p.c];
    s.x += p.x;
    s.y += p.y;
    s.z += p.z ?? 0.5;
    s.n += 1;
  }
  return sums.map((s) => (s.n ? { x: s.x / s.n, y: s.y / s.n, z: s.z / s.n } : { x: 0.5, y: 0.5, z: 0.5 }));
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
export function startPositions(seed: number, n: number): { x: number; y: number; z: number }[] {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  return Array.from({ length: n }, () => ({ x: rand(), y: rand(), z: rand() }));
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
