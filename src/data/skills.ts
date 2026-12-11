export interface SkillGroup {
  group: string;
  items: string[];
}

/** Source: CV skills section. */
export const skills: SkillGroup[] = [
  {
    group: 'ML & Data',
    items: [
      'PyTorch',
      'Flax',
      'scikit-learn',
      'NumPy',
      'pandas',
      'BERTopic',
      'Sentence Transformers',
      'YOLO',
      'PostgreSQL',
      'Splunk',
    ],
  },
  { group: 'Programming', items: ['Python', 'C++'] },
  { group: 'Languages', items: ['German (native)', 'English (very good)', 'Albanian (good)'] },
];
