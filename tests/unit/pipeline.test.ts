import { describe, expect, it } from 'vitest';
import { buildPipeline, shortPeriod, NODE_H, type Target } from '../../src/lib/pipeline';
import { languages, tools, directUse, extraTargets } from '../../src/data/skills';

const target = (id: string): Target => ({ id, label: id, title: id, period: '2025', href: `/work/${id}/` });

const input = (ids: string[]) => ({
  languages,
  tools,
  directUse,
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

  it('puts a tool whose only project is a draft into the toolbox', () => {
    const { nodes } = buildPipeline(input(withoutWitt));
    expect(nodes.find((n) => n.id === 'BERTopic')?.idle).toBe(true);
    expect(nodes.some((n) => n.id === 'witt-email-topic-modeling')).toBe(false);
  });

  it('moves the tool out of the toolbox once its project is published', () => {
    const { nodes, edges } = buildPipeline(input(published));
    expect(nodes.find((n) => n.id === 'BERTopic')?.idle).toBeFalsy();
    expect(edges).toContainEqual(expect.objectContaining({ from: 'BERTopic', to: 'witt-email-topic-modeling' }));
  });

  it('draws tool → work edges without crossings for the real data', () => {
    const { nodes, edges } = buildPipeline(input(published));
    const y = (id: string) => nodes.find((n) => n.id === id)!.y;
    const toWork = edges.filter((e) => nodes.find((n) => n.id === e.from)?.col === 1);
    for (const a of toWork) {
      for (const b of toWork) {
        // Two edges cross if their ends swap order between the columns.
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
    for (const col of [0, 1, 2]) {
      const ys = nodes.filter((n) => n.col === col).map((n) => n.y).sort((a, b) => a - b);
      ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(NODE_H + 4));
    }
  });

  it('keeps work that only uses a language below every tool', () => {
    const { nodes } = buildPipeline(input(published));
    const lowestTool = Math.max(...nodes.filter((n) => n.col === 1).map((n) => n.y));
    for (const id of ['inova', 'cpp-image-class', 'dfa-cpp']) {
      expect(nodes.find((n) => n.id === id)!.y).toBeGreaterThan(lowestTool);
    }
  });
});
