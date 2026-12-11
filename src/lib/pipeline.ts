/**
 * Layout for the skills pipeline (languages → tools → work), computed at build
 * time so the SVG is complete without JavaScript. Pure and unit-tested.
 */

export const COLUMN_X = [20, 340, 640] as const;
export const COLUMN_W = [120, 200, 260] as const;
export const NODE_H = 32;
export const VIEW_W = 920;

const TOOLBOX_STEP = 38;
const STEP = 44;

export interface Target {
  id: string;
  label: string;
  title: string;
  period: string;
  href: string;
}

export interface PipelineInput {
  languages: readonly string[];
  tools: { name: string; language?: string; projects: string[] }[];
  /** Every piece of work that may appear, keyed by id (drafts already removed). */
  targets: Target[];
  directUse: { language: string; target: string }[];
}

export interface PipelineNode {
  id: string;
  col: 0 | 1 | 2;
  x: number;
  y: number;
  w: number;
  label: string;
  meta?: string;
  /** Tool without public work yet. */
  idle?: boolean;
  target?: Target;
}

export interface PipelineEdge {
  from: string;
  to: string;
  d: string;
}

export interface Pipeline {
  nodes: PipelineNode[];
  edges: PipelineEdge[];
  height: number;
  labels: { text: string; x: number; y: number; kind: 'col' | 'group' | 'lane' }[];
}

/** "08/2024 – 03/2025" → "08/24 – 03/25"; a bare year stays as it is. */
export const shortPeriod = (period: string) => period.replace(/(\d{2})\/\d{2}(\d{2})/g, '$1/$2');

const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const m = (x1 + x2) / 2;
  return `C${m},${y1} ${m},${y2} ${x2},${y2}`;
};

export function buildPipeline({ languages, tools, targets, directUse }: PipelineInput): Pipeline {
  const byId = new Map(targets.map((t) => [t.id, t]));
  const used = (t: PipelineInput['tools'][number]) => t.projects.filter((p) => byId.has(p));
  const active = tools.filter((t) => used(t).length > 0);
  const toolbox = tools.filter((t) => used(t).length === 0);
  const direct = directUse.filter((u) => byId.has(u.target) && languages.includes(u.language));

  // Work fed by tools, ordered by the mean position of its tools so edges stay parallel.
  const fed = new Map<string, number[]>();
  active.forEach((t, i) => used(t).forEach((p) => fed.set(p, [...(fed.get(p) ?? []), i])));
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const fedOrder = [...fed.keys()].sort((a, b) => mean(fed.get(a)!) - mean(fed.get(b)!));
  const directOnly = [...new Set(direct.map((u) => u.target))].filter((id) => !fed.has(id));

  const nodes: PipelineNode[] = [];
  const labels: Pipeline['labels'] = [
    { text: 'languages', x: COLUMN_X[0], y: 28, kind: 'col' },
    { text: 'libraries & tools', x: COLUMN_X[1], y: 28, kind: 'col' },
    { text: 'work', x: COLUMN_X[2], y: 28, kind: 'col' },
  ];
  const add = (n: Omit<PipelineNode, 'x' | 'w'>) => nodes.push({ ...n, x: COLUMN_X[n.col], w: COLUMN_W[n.col] });

  let y = 64;
  if (toolbox.length) {
    labels.push({ text: 'toolbox · no public project yet', x: COLUMN_X[1], y, kind: 'group' });
    toolbox.forEach((t, i) => add({ id: t.name, col: 1, y: y + 26 + i * TOOLBOX_STEP, label: t.name, idle: true }));
    y += 26 + (toolbox.length - 1) * TOOLBOX_STEP + 30;
  }
  if (active.length) labels.push({ text: 'used in projects', x: COLUMN_X[1], y, kind: 'group' });
  const start = y + 28;
  active.forEach((t, i) =>
    add({ id: t.name, col: 1, y: start + i * STEP, label: t.name, meta: `×${used(t).length}` }),
  );
  const target = (id: string, yy: number) => {
    const t = byId.get(id)!;
    add({ id, col: 2, y: yy, label: t.label, meta: shortPeriod(t.period), target: t });
  };
  fedOrder.forEach((id, i) => target(id, start + i * STEP));
  const lastBusy = start + (Math.max(active.length, fedOrder.length) - 1) * STEP;
  const laneStart = lastBusy + STEP + 8;
  directOnly.forEach((id, i) => target(id, laneStart + i * STEP));
  if (directOnly.length) labels.push({ text: 'used directly ↓', x: COLUMN_X[1], y: laneStart - 10, kind: 'lane' });

  // Languages sit at the middle of what they feed, without overlapping each other.
  const yOf = (id: string) => nodes.find((n) => n.id === id)!.y;
  let prev = -Infinity;
  for (const lang of languages) {
    const fedBy = [
      ...tools.filter((t) => t.language === lang).map((t) => yOf(t.name)),
      ...direct.filter((u) => u.language === lang).map((u) => yOf(u.target)),
    ];
    if (!fedBy.length) continue;
    const ly = Math.max(Math.round(mean(fedBy)), prev + STEP);
    add({ id: lang, col: 0, y: ly, label: lang });
    prev = ly;
  }

  const node = (id: string) => nodes.find((n) => n.id === id)!;
  const right = (n: PipelineNode) => n.x + n.w;
  const edges: PipelineEdge[] = [];
  const link = (from: string, to: string) => {
    const a = node(from), b = node(to);
    edges.push({ from, to, d: `M${right(a)},${a.y} ${curve(right(a), a.y, b.x, b.y)}` });
  };
  for (const t of tools) {
    if (t.language && nodes.some((n) => n.id === t.language)) link(t.language, t.name);
    used(t).forEach((p) => link(t.name, p));
  }
  for (const u of direct) {
    // Through the free lane under the tools, not across their boxes.
    const a = node(u.language), b = node(u.target);
    const xa = COLUMN_X[1] - 30, xb = COLUMN_X[1] + COLUMN_W[1] + 30;
    edges.push({
      from: u.language,
      to: u.target,
      d: `M${right(a)},${a.y} ${curve(right(a), a.y, xa, b.y)} L${xb},${b.y} ${curve(xb, b.y, b.x, b.y)}`,
    });
  }

  const height = Math.max(...nodes.map((n) => n.y)) + NODE_H;
  return { nodes, edges, height, labels };
}
