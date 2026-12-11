/**
 * Layout for the skills graph (grouped libraries & tools → work), computed at
 * build time so the SVG is complete without JavaScript. Pure and unit-tested.
 */

export const GROUP_X = 20;
export const BRACKET_X = 172;
export const TOOL_X = 190;
export const TOOL_W = 220;
export const WORK_X = 600;
export const WORK_W = 300;
export const NODE_H = 32;
export const VIEW_W = 920;

const FIRST_Y = 72;
const TOOL_STEP = 40;
const GROUP_GAP = 22;
const WORK_STEP = 42;

export interface Target {
  id: string;
  label: string;
  title: string;
  period: string;
  href: string;
}

export interface PipelineInput {
  groups: {
    name: string;
    note?: string;
    kind?: 'languages';
    tools: { name: string; projects: string[] }[];
  }[];
  /** Every piece of work that may appear, keyed by id (drafts already removed). */
  targets: Target[];
}

export interface PipelineNode {
  id: string;
  /** 1 = tool, 2 = work (kept as numbers for the client script and CSS). */
  col: 1 | 2;
  x: number;
  y: number;
  w: number;
  label: string;
  meta?: string;
  /** Tool without public work yet. */
  idle?: boolean;
  /** A language used directly. */
  lang?: boolean;
  target?: Target;
}

export interface PipelineEdge {
  from: string;
  to: string;
  d: string;
}

export interface PipelineGroup {
  name: string;
  note?: string;
  /** Centre of the first and last tool in the group. */
  top: number;
  bottom: number;
}

export interface Pipeline {
  nodes: PipelineNode[];
  edges: PipelineEdge[];
  groups: PipelineGroup[];
  height: number;
  labels: { text: string; x: number; y: number }[];
}

/** "08/2024 – 03/2025" → "08/24 – 03/25"; a bare year stays as it is. */
export const shortPeriod = (period: string) => period.replace(/(\d{2})\/\d{2}(\d{2})/g, '$1/$2');

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const m = (x1 + x2) / 2;
  return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`;
};

export function buildPipeline({ groups, targets }: PipelineInput): Pipeline {
  const byId = new Map(targets.map((t) => [t.id, t]));
  const nodes: PipelineNode[] = [];
  const outGroups: PipelineGroup[] = [];

  // Tools, group after group.
  let y = FIRST_Y;
  for (const g of groups) {
    const top = y;
    g.tools.forEach((t, i) => {
      if (i > 0) y += TOOL_STEP;
      const used = t.projects.filter((p) => byId.has(p));
      nodes.push({
        id: t.name,
        col: 1,
        x: TOOL_X,
        y,
        w: TOOL_W,
        label: t.name,
        meta: used.length > 1 ? `×${used.length}` : undefined,
        idle: used.length === 0 || undefined,
        lang: g.kind === 'languages' || undefined,
      });
    });
    outGroups.push({ name: g.name, note: g.note, top, bottom: y });
    y += TOOL_STEP + GROUP_GAP;
  }

  // Work sits level with the mean of its tools, pushed down only to avoid overlap.
  const toolY = new Map(nodes.map((n) => [n.id, n.y]));
  const feeds = new Map<string, number[]>();
  for (const g of groups)
    for (const t of g.tools)
      for (const p of t.projects) if (byId.has(p)) feeds.set(p, [...(feeds.get(p) ?? []), toolY.get(t.name)!]);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const order = [...feeds.keys()].sort((a, b) => mean(feeds.get(a)!) - mean(feeds.get(b)!));
  let prev = -Infinity;
  for (const id of order) {
    const t = byId.get(id)!;
    const wy = Math.max(Math.round(mean(feeds.get(id)!)), prev + WORK_STEP);
    nodes.push({ id, col: 2, x: WORK_X, y: wy, w: WORK_W, label: t.label, meta: shortPeriod(t.period), target: t });
    prev = wy;
  }

  const node = (id: string) => nodes.find((n) => n.id === id)!;
  const edges: PipelineEdge[] = [];
  for (const g of groups)
    for (const t of g.tools)
      for (const p of t.projects) {
        if (!byId.has(p)) continue;
        const a = node(t.name), b = node(p);
        edges.push({ from: t.name, to: p, d: curve(a.x + a.w, a.y, b.x, b.y) });
      }

  const labels = [
    { text: 'libraries & tools', x: TOOL_X, y: 28 },
    { text: 'work', x: WORK_X, y: 28 },
  ];
  const height = Math.max(...nodes.map((n) => n.y)) + NODE_H;
  return { nodes, edges, groups: outGroups, height, labels };
}
