import { CLOUD, clusterCentres, clusterIndexFor, generateClusters, labelPosition } from '../lib/cloud';

const FILTER_EVENT = 'portfolio:filter';

const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-cloud]');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
  const topics: string[] = JSON.parse(canvas.dataset.topics ?? '[]');
  const points = generateClusters(CLOUD.seed, topics.length, CLOUD.perCluster);
  const labels = clusterCentres(points, topics.length).map(labelPosition);
  // Per-point drift parameters, derived from the index so they stay stable.
  const drift = points.map((_, i) => ({ phase: i * 2.399, speed: 0.15 + (i % 7) * 0.03 }));

  const styles = getComputedStyle(document.documentElement);
  const muted = styles.getPropertyValue('--muted').trim() || '#9aa1ab';
  const accent = styles.getPropertyValue('--accent').trim() || '#6cc4b6';
  const mono = styles.getPropertyValue('--font-mono').trim() || 'monospace';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = -1;
  // Emphasis per cluster, eased toward its target: 1 = highlighted, 0 = neutral, -1 = dimmed.
  const emphasis = topics.map(() => 0);
  let width = 0;
  let height = 0;
  let frame = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const target = (c: number) => (active === -1 ? 0 : c === active ? 1 : -1);
  const toX = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * width;
  const toY = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * height;

  const draw = (time: number, animate: boolean) => {
    for (let c = 0; c < emphasis.length; c++) {
      emphasis[c] = animate ? emphasis[c] + (target(c) - emphasis[c]) * 0.08 : target(c);
    }
    ctx.clearRect(0, 0, width, height);
    const t = time / 1000;
    const amp = animate ? 0.006 : 0;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const e = emphasis[p.c];
      const d = drift[i];
      const x = toX(p.x + Math.sin(t * d.speed + d.phase) * amp);
      const y = toY(p.y + Math.cos(t * d.speed * 0.8 + d.phase) * amp);
      ctx.globalAlpha = e >= 0 ? 0.55 + 0.45 * e : 0.55 + 0.4 * e;
      ctx.fillStyle = e > 0.5 ? accent : muted;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + e * 0.8 * (e > 0 ? 1 : 0), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = `11px ${mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < labels.length; c++) {
      const e = emphasis[c];
      ctx.globalAlpha = e >= 0 ? 0.85 + 0.15 * e : 0.85 + 0.6 * e;
      ctx.fillStyle = e > 0.5 ? accent : muted;
      // Small canvases: keep the whole label inside the canvas.
      const half = ctx.measureText(topics[c]).width / 2 + 2;
      const x = Math.min(width - half, Math.max(half, toX(labels[c].x)));
      ctx.fillText(topics[c], x, toY(labels[c].y));
    }
    ctx.globalAlpha = 1;
  };

  const loop = (time: number) => {
    draw(time, true);
    frame = requestAnimationFrame(loop);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (reduceMotion.matches || document.hidden) {
      draw(0, false);
    } else {
      frame = requestAnimationFrame(loop);
    }
  };

  resize();
  canvas.closest('.hero__visual')?.classList.add('is-live');
  start();

  new ResizeObserver(() => {
    resize();
    if (reduceMotion.matches || document.hidden) draw(0, false);
  }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  reduceMotion.addEventListener('change', start);
  document.addEventListener(FILTER_EVENT, (event) => {
    active = clusterIndexFor(topics, (event as CustomEvent<{ filter: string }>).detail.filter);
    if (reduceMotion.matches || document.hidden) draw(0, false);
  });
}
