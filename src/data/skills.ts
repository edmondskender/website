/**
 * Skills section, drawn as a pipeline: languages → libraries & tools → work.
 * Source: CV skills section. Project ids are file names in src/content/projects;
 * draft or missing projects are left out at build time, so a tool whose only
 * project is a draft shows up in the toolbox until that project is published.
 */

export const languages = ['Python', 'C++'] as const;
export type Language = (typeof languages)[number];

export interface Tool {
  name: string;
  /** Language the tool is used from, if any (Splunk SPL and SQL have none here). */
  language?: Language;
  /** Project ids, in the order the edges should leave the node. */
  projects: string[];
}

/** Tools that end up in public work come first, in an order that keeps edges parallel. */
export const tools: Tool[] = [
  { name: 'YOLO', language: 'Python', projects: ['schula-handwriting', 'ukr-surgical-vision'] },
  { name: 'CUDA', language: 'Python', projects: ['ukr-surgical-vision'] },
  { name: 'PyTorch', language: 'Python', projects: ['bachelor-thesis-overparameterization'] },
  { name: 'NumPy', language: 'Python', projects: ['bachelor-thesis-overparameterization'] },
  { name: 'scikit-learn', language: 'Python', projects: ['bachelor-thesis-overparameterization'] },
  { name: 'pandas', language: 'Python', projects: ['bachelor-thesis-overparameterization'] },
  { name: 'JAX', language: 'Python', projects: ['cifar10-mlp-vs-cnn'] },
  { name: 'Flax', language: 'Python', projects: ['cifar10-mlp-vs-cnn'] },
  { name: 'OpenAI API', language: 'Python', projects: ['witt-email-topic-modeling'] },
  { name: 'Sentence Transformers', language: 'Python', projects: ['witt-email-topic-modeling'] },
  { name: 'BERTopic', language: 'Python', projects: ['witt-email-topic-modeling'] },
  { name: 'HDBSCAN', language: 'Python', projects: ['witt-email-topic-modeling'] },
  // No language edge, so it sits last and Python's edges stay one block.
  { name: 'Splunk', projects: ['bmw-anomaly-detection'] },
  { name: 'PostgreSQL', projects: [] },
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

/** A language used directly in a piece of work, without one of the tools above. */
export const directUse: { language: Language; target: string }[] = [
  { language: 'Python', target: 'inova' },
  { language: 'C++', target: 'inova' },
  { language: 'C++', target: 'cpp-image-class' },
  { language: 'C++', target: 'dfa-cpp' },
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
