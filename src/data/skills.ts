/**
 * Skills section, drawn as libraries & tools → work. Tools sit in groups, and
 * groups sit in sections by language (plus one for platforms that are no
 * language library), so Python shows as the base of most work without a node.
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
  /** Left out when the section already says it all. */
  name?: string;
  /** German label for the CV, when there is a name. */
  de?: string;
  tools: Tool[];
}

export interface ToolSection {
  name: string;
  /** German label for the CV. */
  de: string;
  groups: ToolGroup[];
}

/** Sections, groups and tools in the order with the fewest crossing edges (see the pipeline test). */
export const toolSections: ToolSection[] = [
  {
    name: 'Python',
    de: 'Python',
    groups: [
      {
        name: 'computer vision',
        de: 'Computer Vision',
        tools: [
          { name: 'YOLO', projects: ['schula-handwriting', 'ukr-surgical-vision'] },
          { name: 'OpenCV', projects: ['schula-handwriting', 'ukr-surgical-vision'] },
          { name: 'CUDA', projects: ['ukr-surgical-vision'] },
        ],
      },
      {
        name: 'deep learning',
        de: 'Deep Learning',
        tools: [
          { name: 'Flax', projects: ['cifar10-mlp-vs-cnn'] },
          { name: 'PyTorch', projects: ['bachelor-thesis-overparameterization', 'rock-paper-scissors'] },
        ],
      },
      {
        name: 'data & classic ML',
        de: 'Daten & klass. ML',
        tools: [
          { name: 'scikit-learn', projects: ['cifar10-mlp-vs-cnn', 'bachelor-thesis-overparameterization'] },
          { name: 'NumPy', projects: ['bachelor-thesis-overparameterization'] },
          { name: 'pandas', projects: ['bachelor-thesis-overparameterization', 'witt-email-topic-modeling'] },
        ],
      },
      {
        name: 'MLOps',
        de: 'MLOps',
        tools: [{ name: 'MLflow', projects: ['rock-paper-scissors'] }],
      },
      {
        name: 'web & APIs',
        de: 'Web & APIs',
        tools: [{ name: 'FastAPI', projects: ['rock-paper-scissors', 'witt-email-topic-modeling'] }],
      },
      {
        name: 'NLP',
        de: 'NLP',
        tools: [
          { name: 'Sentence Transformers', projects: ['witt-email-topic-modeling'] },
          { name: 'BERTopic', projects: ['witt-email-topic-modeling'] },
          { name: 'HDBSCAN', projects: ['witt-email-topic-modeling'] },
        ],
      },
      {
        name: 'LLM fine-tuning',
        de: 'LLM-Feintuning',
        tools: [
          { name: 'LoRA', projects: ['dictation-cleanup'] },
          { name: 'QLoRA', projects: ['dictation-cleanup'] },
        ],
      },
    ],
  },
  {
    name: 'C++',
    de: 'C++',
    groups: [
      {
        tools: [
          { name: 'C++', projects: ['cpp-image-class', 'dfa-cpp', 'inova'] },
          { name: 'SystemC', projects: ['inova'] },
        ],
      },
    ],
  },
  {
    name: 'platforms',
    de: 'Plattformen',
    groups: [
      {
        tools: [
          { name: 'Splunk', projects: ['bmw-anomaly-detection'] },
          { name: 'PostgreSQL', projects: [] },
        ],
      },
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
  de: { label: string; title: string };
}

export const extraTargets: ExtraTarget[] = [
  {
    id: 'inova',
    label: 'Inova system eng.',
    title: 'Working Student, System Engineering · Inova Semiconductors',
    period: '04/2025 – 09/2025',
    href: '/#experience',
    de: {
      label: 'Inova System Engineering',
      title: 'Werkstudent System Engineering · Inova Semiconductors',
    },
  },
];

/** Short node labels for projects; the full title appears in the caption. */
export const projectLabels: Record<string, string> = {
  'schula-handwriting': 'Schula handwriting',
  'ukr-surgical-vision': 'UKR surgical vision',
  'rock-paper-scissors': 'Rock, paper, scissors',
  'cifar10-mlp-vs-cnn': 'CIFAR-10 MLP vs CNN',
  'bachelor-thesis-overparameterization': 'Bachelor thesis',
  'bmw-anomaly-detection': 'BMW anomalies',
  'cpp-image-class': 'C++ image class',
  'dfa-cpp': 'C++ finite automaton',
  'witt-email-topic-modeling': 'Witt topic modeling',
  'dictation-cleanup': 'Dictation cleanup',
};

export const projectLabelsDe: Record<string, string> = {
  'schula-handwriting': 'Schula Handschrift',
  'ukr-surgical-vision': 'UKR Chirurgie',
  'rock-paper-scissors': 'Schere, Stein, Papier',
  'cifar10-mlp-vs-cnn': 'CIFAR-10 MLP vs CNN',
  'bachelor-thesis-overparameterization': 'Bachelorarbeit',
  'bmw-anomaly-detection': 'BMW Anomalien',
  'cpp-image-class': 'C++ Bildklasse',
  'dfa-cpp': 'C++ endlicher Automat',
  'witt-email-topic-modeling': 'Witt Topic Modeling',
  'dictation-cleanup': 'Diktat-Bereinigung',
};

export const spokenLanguages = [
  { name: 'German', level: 'native', de: 'Deutsch (Muttersprache)' },
  { name: 'English', level: 'very good', de: 'Englisch (sehr gut)' },
  { name: 'Albanian', level: 'good', de: 'Albanisch (gut)' },
];
