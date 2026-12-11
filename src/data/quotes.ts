export interface Quote {
  text: string;
  source: string;
  role: string;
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
  },
  {
    text: 'We came to know Mr Skender as an exceptionally committed and reliable employee. The documents he produced were well structured and could be used directly in development.',
    source: 'Inova Semiconductors, Munich',
    role: 'Working student, System Engineering',
  },
  {
    text: 'We enjoyed a collaboration on equal footing. His communication was always direct, clear and honest, which we greatly appreciated.',
    source: 'University Hospital Regensburg, Dept. of Surgery',
    role: 'Student assistant, AI',
  },
];
