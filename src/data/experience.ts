export interface ExperienceItem {
  period: string;
  role: string;
  org: string;
  kind: 'work' | 'education';
  /** One line on the website; also the CV text when `cv` is not set. */
  text: string;
  /** CV bullets, when the CV should say more than the website. */
  cv?: string[];
  /** German CV. "– present" in `period` becomes "seit …" by itself. */
  de: { role: string; org: string; text?: string; cv?: string[] };
}

/** Newest first. Also the source of both CVs (scripts/build_cv.py). */
export const experience: ExperienceItem[] = [
  {
    period: '10/2026 – present',
    role: 'Working Student, Data Science',
    org: 'Witt Gruppe, Weiden',
    kind: 'work',
    text: 'Clustering customer-service e-mails with LLM summaries, embeddings and BERTopic to detect customer problems and trends early.',
    cv: [
      'Grouping customer-service e-mails by their reason to spot customer problems and trends early.',
      "Cleaned the e-mails and masked personal data; summarised each one with an OpenAI model via the company's Azure API and embedded the summaries, comparing Azure and local Sentence Transformers models.",
      'Clustered with BERTopic, UMAP and HDBSCAN at coarse, medium and fine levels and evaluated cluster stability across the hierarchy; results presented weekly to customer service.',
    ],
    de: {
      role: 'Werkstudent Data Science',
      org: 'Witt Gruppe, Weiden',
      text: 'Clustering von Kundenservice-E-Mails mit LLM-Zusammenfassungen, Embeddings und BERTopic, um Kundenprobleme und Trends frühzeitig zu erkennen.',
      cv: [
        'Gruppierung von Kundenservice-E-Mails nach ihrem Anliegen, um Kundenprobleme und Trends früh zu erkennen.',
        'Bereinigung der E-Mails und Maskierung personenbezogener Daten; Zusammenfassung jeder E-Mail mit einem OpenAI-Modell über die Azure-API des Unternehmens und Embedding der Zusammenfassungen, im Vergleich von Azure- und lokalen Sentence-Transformers-Modellen.',
        'Clustering mit BERTopic, UMAP und HDBSCAN in grober, mittlerer und feiner Granularität sowie Bewertung der Cluster-Stabilität über die Hierarchie; wöchentliche Präsentation der Ergebnisse im Kundenservice.',
      ],
    },
  },
  {
    period: '10/2026 – present',
    role: 'M.Sc. Data Science',
    org: 'University of Regensburg',
    kind: 'education',
    text: 'Focus: Machine Learning and Statistics.',
    de: {
      role: 'M.Sc. Data Science',
      org: 'Universität Regensburg',
      text: 'Schwerpunkt: Machine Learning und Statistik.',
    },
  },
  {
    period: '03/2026 – 08/2026',
    role: 'Tutor, Programming with Python',
    org: 'OTH Regensburg',
    kind: 'work',
    text: 'Taught Python fundamentals as well as NumPy, pandas and scikit-learn.',
    de: {
      role: 'Tutor Programmierung mit Python',
      org: 'OTH Regensburg',
      text: 'Vermittlung von Python-Grundlagen sowie NumPy, pandas und scikit-learn.',
    },
  },
  {
    period: '04/2025 – 09/2025',
    role: 'Working Student, System Engineering',
    org: 'Inova Semiconductors, Munich',
    kind: 'work',
    text: 'System engineering of microchips with C++ and SystemC. Built a Python tool that migrates issues, comments and attachments from Gitea to GitLab.',
    cv: [
      'System engineering of microchips with C++ and SystemC.',
      'Built a Python CLI that migrates issues, comments and attachments from Gitea to GitLab via their REST APIs, safely restartable thanks to duplicate detection and upload caching.',
    ],
    de: {
      role: 'Werkstudent System Engineering',
      org: 'Inova Semiconductors, München',
      text: 'System Engineering von Mikrochips mit C++ und SystemC. Entwicklung eines Python-Tools zur Migration von Issues, Kommentaren und Anhängen von Gitea nach GitLab.',
      cv: [
        'System Engineering von Mikrochips mit C++ und SystemC.',
        'Entwicklung eines Python-CLI-Tools, das Issues, Kommentare und Anhänge über die REST-APIs von Gitea nach GitLab migriert und dank Duplikaterkennung und Upload-Cache sicher neu gestartet werden kann.',
      ],
    },
  },
  {
    period: '08/2024 – 03/2025',
    role: 'Intern, Predictive Maintenance',
    org: 'BMW Group, Regensburg',
    kind: 'work',
    text: 'Analysed data from connected conveyor systems with Splunk, developed anomaly detection to catch faults early, and built monitoring dashboards and automated alerts.',
    cv: [
      'Analysed active-current and barcode-quality data from connected conveyor systems in Splunk.',
      'Replaced static limits with device-specific, rolling thresholds computed in Splunk SPL.',
      'Built monitoring dashboards and automated alerts to catch faults early and minimise downtime.',
    ],
    de: {
      role: 'Praktikant Predictive Maintenance',
      org: 'BMW Group, Regensburg',
      text: 'Analyse von Daten vernetzter Förderanlagen mit Splunk, Entwicklung einer Anomalieerkennung zur frühzeitigen Fehlererkennung sowie Aufbau von Monitoring-Dashboards und automatisierten Alarmen.',
      cv: [
        'Analyse von Wirkstrom- und Barcode-Qualitätsdaten vernetzter Förderanlagen in Splunk.',
        'Ablösung statischer Grenzwerte durch gerätespezifische, gleitende Schwellwerte, berechnet in Splunk SPL.',
        'Aufbau von Monitoring-Dashboards und automatisierten Alarmen, um Störungen früh zu erkennen und Stillstandszeiten zu minimieren.',
      ],
    },
  },
  {
    period: '03/2024 – 12/2024',
    role: 'Student Assistant, Artificial Intelligence',
    org: 'University Hospital Regensburg',
    kind: 'work',
    text: 'Researched AI-based image recognition for surgery that highlights critical anatomical structures to assist surgeons.',
    cv: [
      'Feasibility study on real-time detection of anatomical structures for laparoscopic surgery.',
      'Trained YOLO models on annotated datasets and ran live detection on video with CUDA and OpenCV.',
    ],
    de: {
      role: 'Studentische Hilfskraft Künstliche Intelligenz',
      org: 'Universitätsklinikum Regensburg',
      text: 'Erforschung KI-basierter Bilderkennung für Operationen, die kritische anatomische Strukturen hervorhebt und Chirurginnen und Chirurgen unterstützt.',
      cv: [
        'Machbarkeitsstudie zur Echtzeit-Erkennung anatomischer Strukturen für die laparoskopische Chirurgie.',
        'Training von YOLO-Modellen auf annotierten Datensätzen und Live-Erkennung auf Videos mit CUDA und OpenCV.',
      ],
    },
  },
  {
    period: '10/2022 – 09/2026',
    role: 'B.Sc. Artificial Intelligence and Data Science',
    org: 'OTH Regensburg',
    kind: 'education',
    text: 'Expected grade: 2.0 (German scale). Bachelor thesis graded 1.3.',
    de: {
      role: 'B.Sc. Künstliche Intelligenz und Data Science',
      org: 'OTH Regensburg',
      text: 'Voraussichtliche Note: 2,0. Bachelorarbeit mit 1,3 bewertet.',
    },
  },
  {
    period: '09/2019 – 08/2022',
    role: 'Abitur (evening school)',
    org: 'Abendgymnasium Regensburg',
    kind: 'education',
    text: 'General university entrance qualification.',
    de: {
      role: 'Allgemeine Hochschulreife (Abendgymnasium)',
      org: 'Abendgymnasium Regensburg',
      text: '',
    },
  },
];
