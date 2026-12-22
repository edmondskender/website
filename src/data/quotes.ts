export interface Quote {
  text: string;
  source: string;
  role: string;
  de: { text: string; source: string; role: string };
}

/**
 * Short, faithful English renderings of statements from German employer
 * references. Remove entries (or empty the array) to hide the section.
 */
export const quotes: Quote[] = [
  {
    text: 'Mr Skender has exceptionally extensive technical knowledge. His work pace consistently far exceeded our expectations.',
    source: 'BMW Group, Regensburg plant',
    role: 'Predictive Maintenance internship',
    de: {
      text: 'Herr Skender verfügt über außergewöhnlich umfangreiche Fachkenntnisse. Sein Arbeitstempo lag stets deutlich über unseren Erwartungen.',
      source: 'BMW Group, Werk Regensburg',
      role: 'Praktikum Predictive Maintenance',
    },
  },
  {
    text: 'We came to know Mr Skender as an exceptionally committed and reliable employee. The documents he produced were well structured and could be used directly in development.',
    source: 'Inova Semiconductors, Munich',
    role: 'Working student, System Engineering',
    de: {
      text: 'Wir haben Herrn Skender als außergewöhnlich engagierten und zuverlässigen Mitarbeiter kennengelernt. Die von ihm erstellten Unterlagen waren gut strukturiert und konnten direkt in der Entwicklung verwendet werden.',
      source: 'Inova Semiconductors, München',
      role: 'Werkstudent System Engineering',
    },
  },
  {
    text: 'We enjoyed a collaboration on equal footing. His communication was always direct, clear and honest, which we greatly appreciated.',
    source: 'University Hospital Regensburg, Dept. of Surgery',
    role: 'Student assistant, AI',
    de: {
      text: 'Wir haben die Zusammenarbeit auf Augenhöhe sehr geschätzt. Seine stets direkte, klare und ehrliche Kommunikation hat uns ebenfalls sehr gefallen.',
      source: 'Universitätsklinikum Regensburg, Chirurgische Klinik',
      role: 'Studentische Hilfskraft KI',
    },
  },
];
