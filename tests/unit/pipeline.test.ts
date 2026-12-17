import { describe, expect, it } from 'vitest';
import { buildPipeline, shortPeriod, NODE_H, type Target } from '../../src/lib/pipeline';
import { toolSections, extraTargets } from '../../src/data/skills';

const target = (id: string): Target => ({ id, label: id, title: id, period: '2025', href: `/work/${id}/` });

const input = (ids: string[]) => ({
  sections: toolSections,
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
  'rock-paper-scissors',
  'dictation-cleanup',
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

  it('shows Python as a section, not as a node with a fan of edges', () => {
    const { nodes, edges, sections } = buildPipeline(input(published));
    expect(sections.map((s) => s.name)).toEqual(['Python', 'C++', 'platforms']);
    expect(nodes.some((n) => n.id === 'Python')).toBe(false);
    expect(edges.filter((e) => e.to === 'inova').map((e) => e.from)).toEqual(['C++', 'SystemC']);
  });

  it('keeps crossings to the few the shared tools force, for the real data', () => {
    const { nodes, edges } = buildPipeline(input(published));
    const y = (id: string) => nodes.find((n) => n.id === id)!.y;
    const linked = (from: string, to: string) => edges.some((e) => e.from === from && e.to === to);
    const crossings: string[] = [];
    edges.forEach((a, i) =>
      edges.slice(i + 1).forEach((b) => {
        // Two tools that both feed the same two pieces of work must cross once; that is fine.
        if (linked(a.from, b.to) && linked(b.from, a.to)) return;
        // Otherwise two edges cross if their ends swap order between the columns.
        if ((y(a.from) - y(b.from)) * (y(a.to) - y(b.to)) < 0) crossings.push(`${a.from}→${a.to} × ${b.from}→${b.to}`);
      }),
    );
    // PyTorch, scikit-learn, pandas and FastAPI each feed two pieces of work, so some crossings are
    // unavoidable (all group orders were tried; seven is the minimum).
    expect(crossings.sort()).toEqual(
      [
        'PyTorch→bachelor-thesis-overparameterization × scikit-learn→cifar10-mlp-vs-cnn',
        'PyTorch→rock-paper-scissors × scikit-learn→cifar10-mlp-vs-cnn',
        'PyTorch→rock-paper-scissors × scikit-learn→bachelor-thesis-overparameterization',
        'PyTorch→rock-paper-scissors × NumPy→bachelor-thesis-overparameterization',
        'PyTorch→rock-paper-scissors × pandas→bachelor-thesis-overparameterization',
        'pandas→witt-email-topic-modeling × MLflow→rock-paper-scissors',
        'pandas→witt-email-topic-modeling × FastAPI→rock-paper-scissors',
      ].sort(),
    );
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

  it('keeps every tool inside the span of its group and its section', () => {
    const { nodes, groups, sections } = buildPipeline(input(published));
    const named = toolSections.flatMap((s) => s.groups).filter((g) => g.name);
    expect(groups.map((g) => g.name)).toEqual(named.map((g) => g.name));
    const inside = (y: number, span: { top: number; bottom: number }) => y >= span.top && y <= span.bottom;
    named.forEach((g, i) => {
      for (const t of g.tools) expect(inside(nodes.find((m) => m.id === t.name)!.y, groups[i]), t.name).toBe(true);
    });
    toolSections.forEach((s, i) => {
      for (const t of s.groups.flatMap((g) => g.tools))
        expect(inside(nodes.find((m) => m.id === t.name)!.y, sections[i]), t.name).toBe(true);
    });
  });
});
