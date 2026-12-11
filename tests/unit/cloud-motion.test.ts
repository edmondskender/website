import { describe, expect, it } from 'vitest';
import {
  advanceClock,
  assemblyProgress,
  easeFactor,
  nearestCluster,
  repel,
  settleWeight,
  startPositions,
} from '../../src/lib/cloud';

describe('startPositions', () => {
  it('is deterministic and inside [0, 1]', () => {
    const a = startPositions(5, 50);
    expect(a).toEqual(startPositions(5, 50));
    expect(a).toHaveLength(50);
    for (const p of a) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(1);
      expect(p.z).toBeGreaterThanOrEqual(0);
      expect(p.z).toBeLessThanOrEqual(1);
    }
  });
});

describe('assemblyProgress', () => {
  const duration = 2200;
  it('starts at 0 and ends at exactly 1', () => {
    expect(assemblyProgress(0, duration)).toBe(0);
    expect(assemblyProgress(-50, duration)).toBe(0);
    expect(assemblyProgress(duration, duration)).toBe(1);
    expect(assemblyProgress(duration * 3, duration)).toBe(1);
  });
  it('never decreases', () => {
    let prev = 0;
    for (let t = 0; t <= duration; t += 5) {
      const v = assemblyProgress(t, duration);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
  it('flows without stopping: speed stays above zero until the end', () => {
    const dt = 5;
    for (let t = 0; t + dt < duration; t += dt) {
      expect(assemblyProgress(t + dt, duration) - assemblyProgress(t, duration)).toBeGreaterThan(0);
    }
  });
  it('slows down toward the end (ease-out)', () => {
    const early = assemblyProgress(200, duration) - assemblyProgress(100, duration);
    const late = assemblyProgress(2100, duration) - assemblyProgress(2000, duration);
    expect(late).toBeLessThan(early);
  });
  it('staggered points wait for their delay and still finish exactly at the end', () => {
    const delay = 400;
    expect(assemblyProgress(delay, duration, delay)).toBe(0);
    expect(assemblyProgress(delay + 10, duration, delay)).toBeGreaterThan(0);
    expect(assemblyProgress(duration, duration, delay)).toBe(1);
    for (let t = delay; t + 5 < duration; t += 5) {
      expect(assemblyProgress(t + 5, duration, delay)).toBeGreaterThan(assemblyProgress(t, duration, delay));
    }
  });
});

describe('settleWeight', () => {
  it('is 0 before assembly and 1 once settled, rising continuously', () => {
    expect(settleWeight(0)).toBe(0);
    expect(settleWeight(1)).toBe(1);
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      const w = settleWeight(p);
      expect(w).toBeGreaterThanOrEqual(prev);
      expect(w - prev).toBeLessThan(0.05);
      prev = w;
    }
  });
});

describe('repel', () => {
  const cursor = { x: 0.5, y: 0.5 };
  it('does nothing outside the radius', () => {
    expect(repel({ x: 0.9, y: 0.5 }, cursor, 0.1, 0.05)).toEqual({ x: 0, y: 0 });
  });
  it('pushes a point away from the cursor', () => {
    const d = repel({ x: 0.55, y: 0.5 }, cursor, 0.1, 0.05);
    expect(d.x).toBeGreaterThan(0);
    expect(Math.abs(d.y)).toBeLessThan(1e-9);
  });
  it('pushes closer points harder', () => {
    const near = repel({ x: 0.52, y: 0.5 }, cursor, 0.1, 0.05).x;
    const far = repel({ x: 0.58, y: 0.5 }, cursor, 0.1, 0.05).x;
    expect(near).toBeGreaterThan(far);
  });
  it('handles the cursor sitting exactly on a point', () => {
    const d = repel(cursor, cursor, 0.1, 0.05);
    expect(Number.isFinite(d.x) && Number.isFinite(d.y)).toBe(true);
  });
});

describe('nearestCluster', () => {
  const centres = [
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.8 },
  ];
  it('returns the closest centre within reach', () => {
    expect(nearestCluster({ x: 0.75, y: 0.7 }, centres, 0.2)).toBe(1);
  });
  it('returns -1 when no centre is within reach', () => {
    expect(nearestCluster({ x: 0.5, y: 0.5 }, centres, 0.2)).toBe(-1);
  });
});

describe('easeFactor', () => {
  it('equals the per-frame rate at 60 fps', () => {
    expect(easeFactor(0.1, 1000 / 60)).toBeCloseTo(0.1, 10);
  });

  it('covers the same distance per second at 120 fps as at 60 fps', () => {
    const at60 = 1 - (1 - easeFactor(0.1, 1000 / 60)) ** 60;
    const at120 = 1 - (1 - easeFactor(0.1, 1000 / 120)) ** 120;
    expect(at120).toBeCloseTo(at60, 10);
  });

  it('is 0 for no elapsed time and stays below 1 after a long pause', () => {
    expect(easeFactor(0.1, 0)).toBe(0);
    expect(easeFactor(0.1, 5000)).toBeLessThan(1);
  });
});

describe('advanceClock', () => {
  it('adds the frame time', () => {
    expect(advanceClock(100, 1000, 1016)).toBe(116);
  });

  it('starts at zero on the first frame', () => {
    expect(advanceClock(0, -1, 5000)).toBe(0);
  });

  it('does not jump after a hidden tab or a long stall', () => {
    expect(advanceClock(400, 1000, 9000)).toBe(400 + 50);
  });
});
