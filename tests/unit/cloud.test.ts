import { describe, expect, it } from 'vitest';
import {
  CLOUD,
  INITIAL_VIEW,
  MAX_PITCH,
  clampPitch,
  clusterCentres,
  clusterIndexFor,
  decayVelocity,
  generateClusters,
  relaxPitch,
  isDrag,
  labelPosition,
  project,
  projectedCentres,
} from '../../src/lib/cloud';

describe('generateClusters', () => {
  it('is deterministic for a given seed', () => {
    expect(generateClusters(42, 4, 30)).toEqual(generateClusters(42, 4, 30));
  });

  it('differs for different seeds', () => {
    expect(generateClusters(1, 4, 30)).not.toEqual(generateClusters(2, 4, 30));
  });

  it('returns clusters * perCluster points', () => {
    expect(generateClusters(7, 5, 12)).toHaveLength(60);
  });

  it('keeps every coordinate within [0, 1]', () => {
    for (const p of generateClusters(3, 6, 200)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(1);
      expect(p.z).toBeGreaterThanOrEqual(0);
      expect(p.z).toBeLessThanOrEqual(1);
    }
  });

  it('assigns each point a cluster index in [0, clusters)', () => {
    const points = generateClusters(9, 4, 50);
    for (const p of points) {
      expect(Number.isInteger(p.c)).toBe(true);
      expect(p.c).toBeGreaterThanOrEqual(0);
      expect(p.c).toBeLessThan(4);
    }
    expect(new Set(points.map((p) => p.c)).size).toBe(4);
  });

  it('keeps cluster centres visibly apart', () => {
    const k = 4;
    const points = generateClusters(11, k, 200);
    const centres = Array.from({ length: k }, (_, c) => {
      const own = points.filter((p) => p.c === c);
      return {
        x: own.reduce((s, p) => s + p.x, 0) / own.length,
        y: own.reduce((s, p) => s + p.y, 0) / own.length,
        z: own.reduce((s, p) => s + p.z, 0) / own.length,
      };
    });
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const d = Math.hypot(
          centres[i].x - centres[j].x,
          centres[i].y - centres[j].y,
          centres[i].z - centres[j].z,
        );
        expect(d).toBeGreaterThan(0.3);
      }
    }
  });
});

describe('clusterIndexFor', () => {
  const filters = ['time series', 'computer vision', 'ml theory'];
  it('returns -1 for "all"', () => {
    expect(clusterIndexFor(filters, 'all')).toBe(-1);
  });
  it('returns the position of the active filter', () => {
    expect(clusterIndexFor(filters, 'computer vision')).toBe(1);
  });
  it('returns -1 for an unknown filter', () => {
    expect(clusterIndexFor(filters, 'nlp')).toBe(-1);
  });
});

describe('clusterCentres', () => {
  it('returns the mean position of each cluster', () => {
    const centres = clusterCentres(
      [
        { x: 0, y: 0, z: 0, c: 0 },
        { x: 0.2, y: 0.4, z: 0.6, c: 0 },
        { x: 1, y: 1, z: 1, c: 1 },
      ],
      2,
    );
    expect(centres[0].x).toBeCloseTo(0.1);
    expect(centres[0].y).toBeCloseTo(0.2);
    expect(centres[0].z).toBeCloseTo(0.3);
    expect(centres[1]).toEqual({ x: 1, y: 1, z: 1 });
  });
});

describe('labelPosition', () => {
  it('pushes a label outward from the middle', () => {
    expect(labelPosition({ x: 0.6, y: 0.5 }).x).toBeGreaterThan(0.6);
  });

  it('keeps labels away from the edges so text is not clipped', () => {
    for (const c of [
      { x: 0.95, y: 0.5 },
      { x: 0.05, y: 0.5 },
      { x: 0.5, y: 0.98 },
      { x: 0.5, y: 0.02 },
    ]) {
      const l = labelPosition(c);
      expect(l.x).toBeGreaterThanOrEqual(0.12);
      expect(l.x).toBeLessThanOrEqual(0.88);
      expect(l.y).toBeGreaterThanOrEqual(0.03);
      expect(l.y).toBeLessThanOrEqual(0.97);
    }
  });
});

describe('project', () => {
  it('keeps the middle of the cloud in place for any view', () => {
    for (const view of [INITIAL_VIEW, { yaw: 2, pitch: -1 }, { yaw: -0.4, pitch: 0.9 }]) {
      const p = project({ x: 0.5, y: 0.5, z: 0.5 }, view);
      expect(p.x).toBeCloseTo(0.5);
      expect(p.y).toBeCloseTo(0.5);
      expect(p.depth).toBeCloseTo(0);
      expect(p.scale).toBeCloseTo(1);
    }
  });

  it('turns a point on the right edge towards or away from the viewer at a quarter yaw', () => {
    const p = project({ x: 1, y: 0.5, z: 0.5 }, { yaw: Math.PI / 2, pitch: 0 });
    expect(p.x).toBeCloseTo(0.5);
    expect(Math.abs(p.depth)).toBeCloseTo(0.5);
  });

  it('draws nearer points larger and farther points smaller', () => {
    const view = { yaw: 0, pitch: 0 };
    const a = project({ x: 0.5, y: 0.5, z: 0.9 }, view);
    const b = project({ x: 0.5, y: 0.5, z: 0.1 }, view);
    const [near, far] = a.depth > b.depth ? [a, b] : [b, a];
    expect(near.scale).toBeGreaterThan(1);
    expect(far.scale).toBeLessThan(1);
  });

  it('keeps every point of the real cloud inside the padded canvas from any view', () => {
    const points = generateClusters(CLOUD.seed, 4, CLOUD.perCluster);
    for (const yaw of [0, 1, 2, 3]) {
      for (const pitch of [-MAX_PITCH, 0, MAX_PITCH]) {
        for (const p of points) {
          const q = project(p, { yaw, pitch });
          expect(q.x).toBeGreaterThanOrEqual(-0.1);
          expect(q.x).toBeLessThanOrEqual(1.1);
          expect(q.y).toBeGreaterThanOrEqual(-0.1);
          expect(q.y).toBeLessThanOrEqual(1.1);
        }
      }
    }
  });
});

describe('projectedCentres', () => {
  it('projects each cluster centre', () => {
    const points = generateClusters(5, 3, 40);
    const view = { yaw: 1.1, pitch: -0.3 };
    const got = projectedCentres(points, 3, view);
    const want = clusterCentres(points, 3).map((c) => project(c, view));
    got.forEach((g, i) => {
      expect(g.x).toBeCloseTo(want[i].x);
      expect(g.y).toBeCloseTo(want[i].y);
    });
  });
});

describe('clampPitch', () => {
  it('limits the tilt to ±60°', () => {
    expect(clampPitch(2)).toBe(MAX_PITCH);
    expect(clampPitch(-2)).toBe(-MAX_PITCH);
    expect(clampPitch(0.2)).toBe(0.2);
    expect(MAX_PITCH).toBeCloseTo(Math.PI / 3);
  });
});

describe('isDrag', () => {
  it('treats moves under 5 px as a click', () => {
    expect(isDrag(3, 3)).toBe(false);
    expect(isDrag(0, 0)).toBe(false);
  });
  it('treats larger moves as a drag', () => {
    expect(isDrag(4, 4)).toBe(true);
    expect(isDrag(-6, 0)).toBe(true);
  });
});

describe('isDrag on touch', () => {
  it('lets a finger roll of up to 10 px stay a tap', () => {
    expect(isDrag(8, 0, true)).toBe(false);
    expect(isDrag(-7, 6, true)).toBe(false);
  });
  it('turns only on a mostly sideways swipe, leaving vertical ones to the page', () => {
    expect(isDrag(14, 3, true)).toBe(true);
    expect(isDrag(3, 14, true)).toBe(false);
    expect(isDrag(10, 12, true)).toBe(false);
  });
});

describe('relaxPitch', () => {
  it('eases the tilt back to the starting tilt', () => {
    const p = relaxPitch(1, 500);
    expect(p).toBeLessThan(1);
    expect(p).toBeGreaterThan(INITIAL_VIEW.pitch);
    expect(relaxPitch(1, 5000)).toBeCloseTo(INITIAL_VIEW.pitch, 2);
    expect(relaxPitch(-1, 5000)).toBeCloseTo(INITIAL_VIEW.pitch, 2);
  });
  it('does not depend on the frame rate', () => {
    expect(relaxPitch(relaxPitch(1, 250), 250)).toBeCloseTo(relaxPitch(1, 500));
  });
  it('leaves the starting tilt alone', () => {
    expect(relaxPitch(INITIAL_VIEW.pitch, 1000)).toBeCloseTo(INITIAL_VIEW.pitch);
  });
});

describe('decayVelocity', () => {
  it('leaves the velocity unchanged for no time', () => {
    expect(decayVelocity(1, 0)).toBe(1);
  });
  it('mostly stops within a second', () => {
    expect(decayVelocity(1, 1000)).toBeLessThan(0.1);
    expect(decayVelocity(1, 1000)).toBeGreaterThan(0);
  });
  it('does not depend on the frame rate', () => {
    expect(decayVelocity(decayVelocity(1, 500), 500)).toBeCloseTo(decayVelocity(1, 1000));
  });
});

describe('cluster layout while the cloud spins on its own', () => {
  // Smallest on-canvas distance between two cluster centres over a full turn.
  // 3 clusters is the live site and may pass close by, but never hide one
  // another; 2 covers a topic being dropped. (A 4th topic would need a re-tune.)
  for (const [k, min] of [
    [2, 0.2],
    [3, 0.07],
  ]) {
    it(`keeps ${k} clusters apart from every side of the spin`, () => {
      const points = generateClusters(CLOUD.seed, k, CLOUD.perCluster);
      for (let yaw = 0; yaw < 2 * Math.PI; yaw += 0.02) {
        const c = projectedCentres(points, k, { yaw, pitch: INITIAL_VIEW.pitch });
        for (let i = 0; i < k; i++) {
          for (let j = i + 1; j < k; j++) {
            expect(Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y), `yaw=${yaw.toFixed(2)}`).toBeGreaterThan(min);
          }
        }
      }
    });
  }
});
