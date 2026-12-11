import { FILTER_EVENT, FILTER_REQUEST } from '../lib/events';
import {
  CLOUD,
  advanceClock,
  assemblyProgress,
  clusterCentres,
  generateClusters,
  clusterIndexFor,
  easeFactor,
  labelPosition,
  MAX_FRAME_MS,
  nearestCluster,
  mulberry32,
  repel,
  settleWeight,
  startPositions,
} from '../lib/cloud';

interface Topic {
  topic: string;
  count: number;
}

const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-cloud]');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
  const topics: Topic[] = JSON.parse(canvas.dataset.topics ?? '[]');
  const names = topics.map((t) => t.topic);
  const k = topics.length;
  const targets = generateClusters(CLOUD.seed, k, CLOUD.perCluster);
  const starts = startPositions(CLOUD.seed, targets.length);
  const centres = clusterCentres(targets, k);
  const n = targets.length;

  // Current drawn position and the eased mouse offset per point.
  const pos = targets.map((p, i) => ({ x: starts[i].x, y: starts[i].y }));
  const offset = targets.map(() => ({ x: 0, y: 0 }));
  const phase = targets.map((_, i) => i * 2.399);
  // Reused every frame for the live centroids (no per-frame allocation).
  const livePoints = targets.map((p) => ({ x: 0, y: 0, c: p.c }));
  // Resting label spots, the same as in the static SVG.
  const restingLabels = centres.map((c) => labelPosition(c));

  const styles = getComputedStyle(document.documentElement);
  const muted = styles.getPropertyValue('--muted').trim() || '#9aa1ab';
  const accent = styles.getPropertyValue('--accent').trim() || '#6cc4b6';
  const text = styles.getPropertyValue('--text').trim() || '#e8eaed';
  const mono = styles.getPropertyValue('--font-mono').trim() || 'monospace';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ASSEMBLY_MS = 2200;
  // Each point starts up to this late, so the cloud gathers organically
  // instead of moving as one block; all points still land together.
  const MAX_STAGGER_MS = 600;
  const delayRand = mulberry32(CLOUD.seed + 1);
  const delays = targets.map(() => delayRand() * MAX_STAGGER_MS);

  let width = 0;
  let height = 0;
  let frame = 0;
  let elapsed = 0;
  let lastNow = -1;
  let cursor: { x: number; y: number } | null = null;
  let hovered = -1;
  let active = -1;
  let visible = true;
  // Emphasis per cluster eased toward target: 1 highlighted, 0 neutral, -1 dimmed.
  const emphasis = new Array<number>(k).fill(0);

  const still = () => reduceMotion.matches;
  const focus = () => (hovered !== -1 ? hovered : active);
  const target = (c: number) => (focus() === -1 ? 0 : c === focus() ? 1 : -1);
  const toX = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * width;
  const toY = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * height;
  const fromX = (px: number) => (px / width - CLOUD.pad) / (1 - 2 * CLOUD.pad);
  const fromY = (py: number) => (py / height - CLOUD.pad) / (1 - 2 * CLOUD.pad);

  // Pixel radius that encloses ~90 % of each cluster's points (for label placement).
  let radiusPx = new Array<number>(k).fill(0);
  const measureRadii = () => {
    radiusPx = centres.map((centre, c) => {
      const d = targets
        .filter((p) => p.c === c)
        .map((p) => Math.hypot(toX(p.x) - toX(centre.x), toY(p.y) - toY(centre.y)))
        .sort((a, b) => a - b);
      return d[Math.floor(d.length * 0.9)] ?? 0;
    });
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureRadii();
  };

  const update = (now: number) => {
    const animate = !still();
    // Animation time runs only while frames are drawn, so a hidden tab does
    // not skip the assembly; a still frame shows the end state anyway.
    const dt = lastNow < 0 ? 1000 / 60 : Math.min(now - lastNow, MAX_FRAME_MS);
    elapsed = advanceClock(elapsed, lastNow, now);
    lastNow = now;
    const emphasisStep = easeFactor(0.1, dt);
    const offsetStep = easeFactor(0.12, dt);
    const progress = animate ? assemblyProgress(elapsed, ASSEMBLY_MS) : 1;
    const t = now / 1000;

    for (let c = 0; c < k; c++) {
      emphasis[c] = animate ? emphasis[c] + (target(c) - emphasis[c]) * emphasisStep : target(c);
    }

    for (let i = 0; i < n; i++) {
      const p = targets[i];
      const s = starts[i];
      const centre = centres[p.c];
      // Home: noise → cluster during assembly; afterwards the cluster breathes,
      // and a highlighted cluster pulls together a little.
      const pp = animate ? assemblyProgress(elapsed, ASSEMBLY_MS, delays[i]) : 1;
      let hx = s.x + (p.x - s.x) * pp;
      let hy = s.y + (p.y - s.y) * pp;
      if (animate) {
        // Idle motion fades in with the assembly, so nothing jumps when it settles.
        const w = settleWeight(pp);
        const breathe = 1 + Math.sin(t * 0.6 + p.c * 1.7) * 0.05 * w;
        const pull = 1 - Math.max(0, emphasis[p.c]) * 0.18;
        hx = centre.x + (hx - centre.x) * breathe * pull + Math.sin(t * 0.5 + phase[i]) * 0.008 * w;
        hy = centre.y + (hy - centre.y) * breathe * pull + Math.cos(t * 0.4 + phase[i]) * 0.008 * w;
      } else {
        const pull = 1 - Math.max(0, emphasis[p.c]) * 0.18;
        hx = centre.x + (hx - centre.x) * pull;
        hy = centre.y + (hy - centre.y) * pull;
      }
      const push = animate && cursor ? repel({ x: hx, y: hy }, cursor, 0.14, 0.06) : { x: 0, y: 0 };
      offset[i].x += (push.x - offset[i].x) * offsetStep;
      offset[i].y += (push.y - offset[i].y) * offsetStep;
      pos[i].x = livePoints[i].x = hx + offset[i].x;
      pos[i].y = livePoints[i].y = hy + offset[i].y;
    }
    return progress;
  };

  const draw = (progress: number) => {
    ctx.clearRect(0, 0, width, height);

    // Points.
    for (let i = 0; i < n; i++) {
      const e = emphasis[targets[i].c];
      ctx.globalAlpha = e >= 0 ? 0.6 + 0.4 * e : 0.6 + 0.42 * e;
      ctx.fillStyle = e > 0.5 ? accent : muted;
      ctx.beginPath();
      ctx.arc(toX(pos[i].x), toY(pos[i].y), 1.7 + Math.max(0, e) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centroids: computed from the drawn points, so they travel during assembly.
    const live = clusterCentres(livePoints, k);
    ctx.lineWidth = 1;
    for (let c = 0; c < k; c++) {
      const e = emphasis[c];
      const x = toX(live[c].x);
      const y = toY(live[c].y);
      // Crosses are bright while they travel and fade to their resting alpha.
      const rest = 0.35 + 0.65 * Math.max(0, e);
      ctx.globalAlpha = rest + (0.9 - rest) * (1 - settleWeight(progress));
      ctx.strokeStyle = e > 0.5 ? accent : text;
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }

    // A still frame keeps the resting topic labels of the static SVG, so the
    // picture does not lose them when the canvas takes over.
    ctx.font = `11px ${mono}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    if (still()) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = muted;
      for (let c = 0; c < k; c++) {
        if (emphasis[c] > 0.05) continue; // the highlight label below replaces it
        ctx.fillText(topics[c].topic, toX(restingLabels[c].x), toY(restingLabels[c].y));
      }
    }

    // Label above the highlighted cluster (below it near the top edge), so it
    // never sits on the points; a short leader line connects them.
    ctx.font = `12px ${mono}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (let c = 0; c < k; c++) {
      const e = emphasis[c];
      if (e <= 0.05) continue;
      const cx = toX(live[c].x);
      const cy = toY(live[c].y);
      const r = radiusPx[c];
      const label = `${topics[c].topic} · ${topics[c].count} project${topics[c].count === 1 ? '' : 's'}`;
      const w = ctx.measureText(label).width;
      const gap = 18;
      const above = cy - r - gap >= 10;
      const ly = above ? cy - r - gap : cy + r + gap;
      const lx = Math.min(width - w - 4, Math.max(4, cx - w / 2));
      ctx.globalAlpha = e;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx, above ? cy - r - 2 : cy + r + 2);
      ctx.lineTo(cx, above ? ly + 8 : ly - 8);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillText(label, lx, ly);
    }
    ctx.globalAlpha = 1;
  };

  const render = (now: number) => draw(update(now));

  const loop = (now: number) => {
    render(now);
    frame = requestAnimationFrame(loop);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (still()) {
      render(performance.now());
    } else if (visible && !document.hidden) {
      frame = requestAnimationFrame(loop);
    }
  };

  const setHover = (index: number) => {
    if (index === hovered) return;
    hovered = index;
    canvas.style.cursor = index === -1 ? '' : 'pointer';
    if (still()) render(performance.now());
  };

  const pointAt = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: fromX(event.clientX - rect.left), y: fromY(event.clientY - rect.top) };
  };

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    cursor = pointAt(event);
    setHover(nearestCluster(cursor, centres, 0.17));
  });
  canvas.addEventListener('pointerleave', () => {
    cursor = null;
    setHover(-1);
  });
  canvas.addEventListener('click', (event) => {
    const index = nearestCluster(pointAt(event as PointerEvent), centres, 0.17);
    if (index === -1) return;
    document.dispatchEvent(new CustomEvent(FILTER_REQUEST, { detail: { filter: names[index] } }));
  });

  resize();
  canvas.closest('.hero__visual')?.classList.add('is-live');
  start();

  new ResizeObserver(() => {
    resize();
    if (still()) render(performance.now());
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  reduceMotion.addEventListener('change', start);
  document.addEventListener(FILTER_EVENT, (event) => {
    active = clusterIndexFor(names, (event as CustomEvent<{ filter: string }>).detail.filter);
    if (still()) render(performance.now());
  });
}
