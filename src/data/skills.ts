/**
 * Skills section, drawn as grouped libraries & tools → work. Python is the
 * default and is not drawn as its own node; the last group holds languages
 * used directly, without one of the tools above.
 * Source: CV skills section plus the project stacks. Project ids are file names
 * in src/content/projects; draft or missing projects are left out at build time,
 * so a tool whose only project is a draft is shown dashed until it is published.
 */

export interface Tool {
  name: string;
  /** Project or extra-target ids, in the order the edges should leave the node. */
  projects: string[];
}

export interface ToolGroup {
  name: string;
  /** Second, quieter line under the group name. */
  note?: string;
  /** Languages get their own node style. */
  kind?: 'languages';
  tools: Tool[];
}

/** Groups and tools in an order that keeps every edge parallel (see the pipeline test). */
export const toolGroups: ToolGroup[] = [
  {
    name: 'computer vision',
    tools: [
      { name: 'YOLO', projects: ['schula-handwriting', 'ukr-surgical-vision'] },
      { name: 'OpenCV', projects: ['schula-handwriting', 'ukr-surgical-vision'] },
      { name: 'CUDA', projects: ['ukr-surgical-vision'] },
    ],
  },
  {
    name: 'data & classic ML',
    tools: [
      { name: 'NumPy', projects: ['bachelor-thesis-overparameterization'] },
      { name: 'scikit-learn', projects: ['bachelor-thesis-overparameterization'] },
      { name: 'pandas', projects: ['bachelor-thesis-overparameterization'] },
    ],
  },
  {
    name: 'deep learning',
    tools: [
      { name: 'PyTorch', projects: ['bachelor-thesis-overparameterization'] },
      { name: 'Flax', projects: ['cifar10-mlp-vs-cnn'] },
    ],
  },
  {
    name: 'NLP',
    tools: [
      { name: 'Sentence Transformers', projects: ['witt-email-topic-modeling'] },
      { name: 'BERTopic', projects: ['witt-email-topic-modeling'] },
      { name: 'HDBSCAN', projects: ['witt-email-topic-modeling'] },
    ],
  },
  {
    name: 'data platforms',
    tools: [
      { name: 'Splunk', projects: ['bmw-anomaly-detection'] },
      { name: 'PostgreSQL', projects: [] },
    ],
  },
  {
    name: 'languages',
    note: 'used directly',
    kind: 'languages',
    tools: [
      { name: 'Python', projects: ['inova'] },
      { name: 'C++', projects: ['inova', 'cpp-image-class', 'dfa-cpp'] },
    ],
  },
];

/** Work that is not a project page (an experience entry), linked to its section. */
export interface ExtraTarget {
  id: string;
  label: string;
  title: string;
  period: string;
  href: string;
}

export const extraTargets: ExtraTarget[] = [
  {
    id: 'inova',
    label: 'Inova system eng.',
    title: 'Working Student, System Engineering · Inova Semiconductors',
    period: '04/2025 – 09/2025',
    href: '/#experience',
  },
];

/** Short node labels for projects; the full title appears in the caption. */
export const projectLabels: Record<string, string> = {
  'schula-handwriting': 'Schula handwriting',
  'ukr-surgical-vision': 'UKR surgical vision',
  'cifar10-mlp-vs-cnn': 'CIFAR-10 MLP vs CNN',
  'bachelor-thesis-overparameterization': 'Bachelor thesis',
  'bmw-anomaly-detection': 'BMW anomalies',
  'cpp-image-class': 'C++ image class',
  'dfa-cpp': 'C++ finite automaton',
  'witt-email-topic-modeling': 'Witt topic modeling',
};

export const spokenLanguages = [
  { name: 'German', level: 'native' },
  { name: 'English', level: 'very good' },
  { name: 'Albanian', level: 'good' },
];
