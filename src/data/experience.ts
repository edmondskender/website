export interface ExperienceItem {
  period: string;
  role: string;
  org: string;
  kind: 'work' | 'education';
  text: string;
}

/** Newest first. Keep in step with the CV (scripts/build_cv.py). */
export const experience: ExperienceItem[] = [
  {
    period: '10/2026 – present',
    role: 'Working Student, Data Science',
    org: 'Witt Gruppe, Weiden',
    kind: 'work',
    text: 'Clustering customer-service e-mails with LLM summaries, embeddings and BERTopic to detect customer problems and trends early.',
  },
  {
    period: '10/2026 – present',
    role: 'M.Sc. Data Science',
    org: 'University of Regensburg',
    kind: 'education',
    text: 'Focus: Machine Learning and Statistics.',
  },
  {
    period: '03/2026 – 08/2026',
    role: 'Tutor, Programming with Python',
    org: 'OTH Regensburg',
    kind: 'work',
    text: 'Taught Python fundamentals as well as NumPy, pandas and scikit-learn.',
  },
  {
    period: '04/2025 – 09/2025',
    role: 'Working Student, System Engineering',
    org: 'Inova Semiconductors, Munich',
    kind: 'work',
    text: 'System engineering of microchips with C++ and SystemC. Built a Python tool that migrates issues, comments and attachments from Gitea to GitLab.',
  },
  {
    period: '08/2024 – 03/2025',
    role: 'Intern, Predictive Maintenance',
    org: 'BMW Group, Regensburg',
    kind: 'work',
    text: 'Analysed data from connected conveyor systems with Splunk, developed anomaly detection to catch faults early, and built monitoring dashboards and automated alerts.',
  },
  {
    period: '03/2024 – 12/2024',
    role: 'Student Assistant, Artificial Intelligence',
    org: 'University Hospital Regensburg',
    kind: 'work',
    text: 'Researched AI-based image recognition for surgery that highlights critical anatomical structures to assist surgeons.',
  },
  {
    period: '10/2022 – 09/2026',
    role: 'B.Sc. Artificial Intelligence and Data Science',
    org: 'OTH Regensburg',
    kind: 'education',
    text: 'Expected grade: 2.0 (German scale).',
  },
  {
    period: '09/2019 – 08/2022',
    role: 'Abitur (evening school)',
    org: 'Abendgymnasium Regensburg',
    kind: 'education',
    text: 'General university entrance qualification.',
  },
];
