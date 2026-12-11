import { describe, expect, it } from 'vitest';
import { buildPipeline, shortPeriod, NODE_H, type Target } from '../../src/lib/pipeline';
import { toolGroups, extraTargets } from '../../src/data/skills';

const target = (id: string): Target => ({ id, label: id, title: id, period: '2025', href: `/work/${id}/` });

const input = (ids: string[]) => ({
  groups: toolGroups,
  targets: [...ids.map(target), ...extraTargets],
});

const published = [
  'schula-handwriting',
  'ukr-surgical-vision',
  'cifar10-mlp-vs-cnn',
  'bachelor-thesis-overparameterization',
  'bmw-anomaly-detection',
  'cpp-image-class',
  'dfa-cpp',
  'witt-email-topic-modeling',
];

describe('shortPeriod', () => {
  it('shortens month ranges and keeps bare years', () => {
    expect(shortPeriod('08/2024 – 03/2025')).toBe('08/24 – 03/25');
    expect(shortPeriod('2026')).toBe('2026');
  });
});

describe('buildPipeline', () => {
  const withoutWitt = published.filter((id) => id !== 'witt-email-topic-modeling');

  it('marks a tool whose only project is a draft as idle and leaves the draft out', () => {
    const { nodes } = buildPipeline(input(withoutWitt));
    expect(nodes.find((n) => n.id === 'BERTopic')?.idle).toBe(true);
    expect(nodes.some((n) => n.id === 'witt-email-topic-modeling')).toBe(false);
  });

  it('links the tool once its project is published', () => {
    const { nodes, edges } = buildPipeline(input(published));
    expect(nodes.find((n) => n.id === 'BERTopic')?.idle).toBeFalsy();
    expect(edges).toContainEqual(expect.objectContaining({ from: 'BERTopic', to: 'witt-email-topic-modeling' }));
  });

  it('draws no Python fan: Python only links to work it was used in directly', () => {
    const { edges } = buildPipeline(input(published));
    expect(edges.filter((e) => e.from === 'Python').map((e) => e.to)).toEqual(['inova']);
    expect(edges.some((e) => e.to === 'Python')).toBe(false);
  });

  it('draws every edge without crossings for the real data', () => {
    const { nodes, edges } = buildPipeline(input(published));
    const y = (id: string) => nodes.find((n) => n.id === id)!.y;
    const linked = (from: string, to: string) => edges.some((e) => e.from === from && e.to === to);
    for (const a of edges) {
      for (const b of edges) {
        // Two tools that both feed the same two pieces of work must cross once; that is fine.
        if (linked(a.from, b.to) && linked(b.from, a.to)) continue;
        // Otherwise two edges cross if their ends swap order between the columns.
        expect((y(a.from) - y(b.from)) * (y(a.to) - y(b.to)), `${a.from}→${a.to} × ${b.from}→${b.to}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('only links to work that exists', () => {
    const { nodes, edges } = buildPipeline(input(published));
    const ids = new Set(nodes.map((n) => n.id));
    for (const e of edges) {
      expect(ids.has(e.from), e.from).toBe(true);
      expect(ids.has(e.to), e.to).toBe(true);
    }
  });

  it('never overlaps two nodes in a column', () => {
    const { nodes } = buildPipeline(input(published));
    for (const col of [1, 2]) {
      const ys = nodes.filter((n) => n.col === col).map((n) => n.y).sort((a, b) => a - b);
      ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(NODE_H + 4));
    }
  });

  it('keeps every tool inside the span of its group', () => {
    const { nodes, groups } = buildPipeline(input(published));
    toolGroups.forEach((g, i) => {
      for (const t of g.tools) {
        const n = nodes.find((m) => m.id === t.name)!;
        expect(n.y).toBeGreaterThanOrEqual(groups[i].top);
        expect(n.y).toBeLessThanOrEqual(groups[i].bottom);
      }
    });
  });
});
