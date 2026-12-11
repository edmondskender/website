import { describe, expect, it } from 'vitest';
import { clusterCentres, clusterIndexFor, generateClusters, labelPosition } from '../../src/lib/cloud';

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
      };
    });
    for (let i = 0; i < k; i++) {
      for (let j = i + 1; j < k; j++) {
        const d = Math.hypot(centres[i].x - centres[j].x, centres[i].y - centres[j].y);
        expect(d).toBeGreaterThan(0.2);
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
        { x: 0, y: 0, c: 0 },
        { x: 0.2, y: 0.4, c: 0 },
        { x: 1, y: 1, c: 1 },
      ],
      2,
    );
    expect(centres[0].x).toBeCloseTo(0.1);
    expect(centres[0].y).toBeCloseTo(0.2);
    expect(centres[1]).toEqual({ x: 1, y: 1 });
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
