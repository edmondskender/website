import { FILTER_EVENT, FILTER_REQUEST } from '../lib/events';
import {
  CLOUD,
  INITIAL_VIEW,
  advanceClock,
  assemblyProgress,
  clampPitch,
  decayVelocity,
  isDrag,
  relaxPitch,
  clusterCentres,
  generateClusters,
  clusterIndexFor,
  easeFactor,
  labelPosition,
  MAX_FRAME_MS,
  nearestCluster,
  mulberry32,
  project,
  projectedCentres,
  repel,
  settleWeight,
  startPositions,
} from '../lib/cloud';
import { getMessages } from '../i18n/messages';

interface Topic {
  topic: string;
  label: string;
  count: number;
}

const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-cloud]');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
  const topics: Topic[] = JSON.parse(canvas.dataset.topics ?? '[]');
  const messages = getMessages(document.documentElement.lang === 'de' ? 'de' : 'en');
  const names = topics.map((t) => t.topic);
  const k = topics.length;
  const targets = generateClusters(CLOUD.seed, k, CLOUD.perCluster);
  const starts = startPositions(CLOUD.seed, targets.length);
  const centres = clusterCentres(targets, k);
  const n = targets.length;

  // Current drawn (projected) position, depth and size, and the eased mouse offset per point.
  const pos = targets.map((p, i) => ({ x: starts[i].x, y: starts[i].y }));
  const depth = new Float64Array(n);
  const scale = new Float64Array(n).fill(1);
  // Drawing order, back to front; re-sorted every frame.
  const order = targets.map((_, i) => i);
  const offset = targets.map(() => ({ x: 0, y: 0 }));
  const phase = targets.map((_, i) => i * 2.399);
  // Reused every frame for the live centroids (no per-frame allocation).
  const livePoints = targets.map((p) => ({ x: 0, y: 0, c: p.c }));
  // Projected cluster centres of the last frame (hit-testing, crosses, labels).
  let live = clusterCentres(livePoints, k);

  const styles = getComputedStyle(document.documentElement);
  const muted = styles.getPropertyValue('--muted').trim() || '#9aa1ab';
  const accent = styles.getPropertyValue('--accent').trim() || '#6cc4b6';
  const text = styles.getPropertyValue('--text').trim() || '#e8eaed';
  const mono = styles.getPropertyValue('--font-mono').trim() || 'monospace';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ASSEMBLY_MS = 2200;
  // Slow turn on its own (rad/s), so the depth is visible at once.
  const AUTO_SPIN = 0.18;
  // Turn per dragged pixel (rad/px).
  const DRAG_SPEED = 0.008;
  // Coasting below this speed (rad/s) stops.
  const MIN_SPIN = 0.01;
  // Fastest throw (rad/s), so a flick never sends the cloud spinning wildly.
  const MAX_SPIN = 3;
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
  // Viewing direction; turns on its own unless the pointer rests on the cloud.
  const view = { ...INITIAL_VIEW };
  let hovering = false;
  let publishedView = '';
  // Dragging: the press, whether it became a drag, and the spin it leaves behind.
  let press: {
    id: number;
    touch: boolean;
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    lastT: number;
    view: { yaw: number; pitch: number };
  } | null = null;
  let dragging = false;
  let swallowClick = false;
  const velocity = { yaw: 0, pitch: 0 };
  // Emphasis per cluster eased toward target: 1 highlighted, 0 neutral, -1 dimmed.
  const emphasis = new Array<number>(k).fill(0);

  const still = () => reduceMotion.matches;
  const focus = () => (hovered !== -1 ? hovered : active);
  const target = (c: number) => (focus() === -1 ? 0 : c === focus() ? 1 : -1);
  const toX = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * width;
  const toY = (v: number) => (CLOUD.pad + v * (1 - 2 * CLOUD.pad)) * height;
  const fromX = (px: number) => (px / width - CLOUD.pad) / (1 - 2 * CLOUD.pad);
  const fromY = (py: number) => (py / height - CLOUD.pad) / (1 - 2 * CLOUD.pad);

  // Pixel radius that encloses ~90 % of a cluster's drawn points (for label placement).
  const members = Array.from({ length: k }, (_, c) => targets.flatMap((p, i) => (p.c === c ? [i] : [])));
  const radiusPx = (c: number) => {
    const cx = toX(live[c].x);
    const cy = toY(live[c].y);
    const d = members[c].map((i) => Math.hypot(toX(pos[i].x) - cx, toY(pos[i].y) - cy)).sort((a, b) => a - b);
    return d[Math.floor(d.length * 0.9)] ?? 0;
  };

  // The view is published on the canvas while it rests, so tests can find the clusters.
  const publishView = () => {
    const value = `${view.yaw.toFixed(4)} ${view.pitch.toFixed(4)}`;
    if (value === publishedView) return;
    publishedView = value;
    canvas.dataset.view = value;
  };
  const coasting = () => velocity.yaw !== 0 || velocity.pitch !== 0;
  const resting = () => (still() || hovering) && !dragging && !coasting();

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

    if (animate && !dragging) {
      // After a drag the cloud coasts and slows down.
      if (coasting()) {
        view.yaw += velocity.yaw * (dt / 1000);
        view.pitch = clampPitch(view.pitch + velocity.pitch * (dt / 1000));
        velocity.yaw = decayVelocity(velocity.yaw, dt);
        velocity.pitch = decayVelocity(velocity.pitch, dt);
        if (Math.hypot(velocity.yaw, velocity.pitch) < MIN_SPIN) velocity.yaw = velocity.pitch = 0;
      }
      // The spin fades in with the assembly, so the cloud does not tumble while it gathers.
      if (!hovering) view.yaw += AUTO_SPIN * (dt / 1000) * settleWeight(progress);
      // Spinning on its own, a tilted cloud eases back to the tilt where the
      // clusters never hide one another.
      if (!hovering && !coasting()) view.pitch = relaxPitch(view.pitch, dt);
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
      let hz = s.z + (p.z - s.z) * pp;
      const pull = 1 - Math.max(0, emphasis[p.c]) * 0.18;
      if (animate) {
        // Idle motion fades in with the assembly, so nothing jumps when it settles.
        const w = settleWeight(pp);
        const breathe = (1 + Math.sin(t * 0.6 + p.c * 1.7) * 0.05 * w) * pull;
        hx = centre.x + (hx - centre.x) * breathe + Math.sin(t * 0.5 + phase[i]) * 0.008 * w;
        hy = centre.y + (hy - centre.y) * breathe + Math.cos(t * 0.4 + phase[i]) * 0.008 * w;
        hz = centre.z + (hz - centre.z) * breathe + Math.sin(t * 0.45 + phase[i] * 1.3) * 0.008 * w;
      } else {
        hx = centre.x + (hx - centre.x) * pull;
        hy = centre.y + (hy - centre.y) * pull;
        hz = centre.z + (hz - centre.z) * pull;
      }
      // Into the view; the cursor then pushes the flat, drawn position.
      const q = project({ x: hx, y: hy, z: hz }, view);
      depth[i] = q.depth;
      scale[i] = q.scale;
      const push = animate && cursor ? repel(q, cursor, 0.14, 0.06) : { x: 0, y: 0 };
      offset[i].x += (push.x - offset[i].x) * offsetStep;
      offset[i].y += (push.y - offset[i].y) * offsetStep;
      pos[i].x = livePoints[i].x = q.x + offset[i].x;
      pos[i].y = livePoints[i].y = q.y + offset[i].y;
    }
    live = clusterCentres(livePoints, k);
    order.sort((a, b) => depth[a] - depth[b]);
    if (resting()) publishView();
    return progress;
  };

  const draw = (progress: number) => {
    ctx.clearRect(0, 0, width, height);

    // Points, back to front: far ones smaller and fainter, so the depth reads.
    for (const i of order) {
      const e = emphasis[targets[i].c];
      const near = Math.min(1, Math.max(0.35, 0.45 + 0.55 * (depth[i] + 0.5)));
      ctx.globalAlpha = (e >= 0 ? 0.6 + 0.4 * e : 0.6 + 0.42 * e) * near;
      ctx.fillStyle = e > 0.5 ? accent : muted;
      ctx.beginPath();
      ctx.arc(toX(pos[i].x), toY(pos[i].y), (1.7 + Math.max(0, e) * 0.7) * scale[i], 0, Math.PI * 2);
      ctx.fill();
    }

    // Centroids: computed from the drawn points, so they travel during assembly.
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
      const restingLabels = projectedCentres(targets, k, view).map((c) => labelPosition(c));
      for (let c = 0; c < k; c++) {
        if (emphasis[c] > 0.05) continue; // the highlight label below replaces it
        ctx.fillText(topics[c].label, toX(restingLabels[c].x), toY(restingLabels[c].y));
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
      const r = radiusPx(c);
      const label = `${topics[c].label} · ${messages.projectCount(topics[c].count)}`;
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

  const updateCursor = () => {
    canvas.style.cursor = dragging ? 'grabbing' : hovered !== -1 ? 'pointer' : 'grab';
  };

  const setHover = (index: number) => {
    if (index === hovered) return;
    hovered = index;
    updateCursor();
    if (still()) render(performance.now());
  };

  const pointAt = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: fromX(event.clientX - rect.left), y: fromY(event.clientY - rect.top) };
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    // One pointer turns the cloud; a second finger is ignored.
    if (press) return;
    swallowClick = false;
    press = {
      id: event.pointerId,
      touch: event.pointerType === 'touch',
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: event.timeStamp,
      view: { ...view },
    };
    // Grabbing the cloud stops it coasting.
    velocity.yaw = velocity.pitch = 0;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (press && event.pointerId !== press.id) return;
    if (press && !dragging && isDrag(event.clientX - press.x, event.clientY - press.y, press.touch)) {
      dragging = true;
      cursor = null;
      setHover(-1);
      updateCursor();
    }
    if (press && dragging) {
      const dYaw = (event.clientX - press.lastX) * DRAG_SPEED;
      const dPitch = -(event.clientY - press.lastY) * DRAG_SPEED;
      view.yaw += dYaw;
      view.pitch = clampPitch(view.pitch + dPitch);
      // Smoothed speed of the last moves, for the coast after release.
      const dt = Math.max(1, event.timeStamp - press.lastT) / 1000;
      velocity.yaw = velocity.yaw * 0.3 + (dYaw / dt) * 0.7;
      velocity.pitch = velocity.pitch * 0.3 + (dPitch / dt) * 0.7;
      const speed = Math.hypot(velocity.yaw, velocity.pitch);
      if (speed > MAX_SPIN) {
        velocity.yaw *= MAX_SPIN / speed;
        velocity.pitch *= MAX_SPIN / speed;
      }
      press.lastX = event.clientX;
      press.lastY = event.clientY;
      press.lastT = event.timeStamp;
      if (still()) render(performance.now());
      return;
    }
    if (event.pointerType === 'touch') return;
    cursor = pointAt(event);
    setHover(nearestCluster(cursor, live, 0.17));
  });

  const release = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (dragging) {
      // The browser still sends a click after a drag; it must not filter.
      swallowClick = true;
      // A pause before letting go means no throw; reduced motion never coasts.
      if (still() || event.timeStamp - press.lastT > 100) velocity.yaw = velocity.pitch = 0;
    } else {
      velocity.yaw = velocity.pitch = 0;
    }
    press = null;
    dragging = false;
    // Let go outside the canvas: it no longer holds the pointer.
    const rect = canvas.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside || event.pointerType === 'touch') {
      hovering = false;
      cursor = null;
      setHover(-1);
    }
    updateCursor();
    if (still()) render(performance.now());
  };
  canvas.addEventListener('pointerup', release);
  // The browser took the gesture (a scroll, a pinch): it was never a turn.
  canvas.addEventListener('pointercancel', (event) => {
    if (!press || event.pointerId !== press.id) return;
    view.yaw = press.view.yaw;
    view.pitch = press.view.pitch;
    dragging = false;
    release(event);
    velocity.yaw = velocity.pitch = 0;
    if (still()) render(performance.now());
  });
  // Capture lost without a pointerup (window switch mid-drag): end the drag.
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') hovering = true;
  });
  canvas.addEventListener('pointerleave', () => {
    hovering = false;
    cursor = null;
    setHover(-1);
  });
  canvas.addEventListener('click', (event) => {
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    const index = nearestCluster(pointAt(event as PointerEvent), live, 0.17);
    if (index === -1) return;
    document.dispatchEvent(new CustomEvent(FILTER_REQUEST, { detail: { filter: names[index] } }));
  });

  resize();
  updateCursor();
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
