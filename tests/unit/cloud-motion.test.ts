import { describe, expect, it } from 'vitest';
import { assemblyProgress, nearestCluster, repel, startPositions } from '../../src/lib/cloud';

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
    }
  });
});

describe('assemblyProgress', () => {
  const duration = 2000;
  const steps = 6;
  it('starts at 0 and ends at exactly 1', () => {
    expect(assemblyProgress(0, duration, steps)).toBe(0);
    expect(assemblyProgress(duration, duration, steps)).toBe(1);
    expect(assemblyProgress(duration * 3, duration, steps)).toBe(1);
  });
  it('never decreases', () => {
    let prev = 0;
    for (let t = 0; t <= duration; t += 25) {
      const v = assemblyProgress(t, duration, steps);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
  it('moves in visible iterations: each step covers less distance than the one before', () => {
    const at = (i: number) => assemblyProgress((duration / steps) * i, duration, steps);
    const jumps = Array.from({ length: steps }, (_, i) => at(i + 1) - at(i));
    for (let i = 1; i < jumps.length; i++) expect(jumps[i]).toBeLessThan(jumps[i - 1]);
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
