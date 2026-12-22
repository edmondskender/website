import type { ProjectFilter } from '../lib/projects';
import type { Locale } from './locales';

export interface Messages {
  skipLink: string;
  meta: {
    homeDescription: (name: string, role: string) => string;
    ogImageAlt: string;
    ogLocale: string;
  };
  nav: {
    mainAria: string;
    homeAria: (name: string) => string;
    work: string;
    experience: string;
    contact: string;
    languageAria: string;
    switchTo: (target: Locale) => string;
  };
  hero: {
    viewWork: string;
    cv: string;
    githubProfile: string;
    linkedinProfile: string;
  };
  work: {
    title: string;
    moreTitle: string;
    filterAria: string;
    toolsAria: string;
    linkFor: (label: string, title: string) => string;
  };
  experience: {
    title: string;
    work: string;
    education: string;
  };
  skills: {
    title: string;
    workSuffix: string;
    toolsLabel: string;
    workLabel: string;
    lede: string;
    caption: string;
    noPublicProjectYet: string;
    languages: string;
  };
  quotes: {
    title: string;
    note: string;
  };
  contact: {
    title: string;
    lead: string;
    cvLabel: string;
  };
  project: {
    allWork: string;
    links: string;
    interested: string;
  };
  notFound: {
    title: string;
    description: string;
    text: string;
    back: string;
  };
  filters: Record<ProjectFilter | 'all', string>;
  projectCount: (count: number) => string;
  filterStatus: (shown: number, total: number, label?: string) => string;
}

const en: Messages = {
  skipLink: 'Skip to content',
  meta: {
    homeDescription: (name, role) =>
      `${name}, ${role} in Regensburg. Selected machine learning projects in time series, computer vision and NLP.`,
    ogImageAlt: 'Edmond Skender — Data Scientist & ML Engineer',
    ogLocale: 'en_US',
  },
  nav: {
    mainAria: 'Main',
    homeAria: (name) => `${name}, home`,
    work: 'work',
    experience: 'experience',
    contact: 'contact',
    languageAria: 'Choose language',
    switchTo: (target) => `Switch to ${target === 'de' ? 'German' : 'English'}`,
  },
  hero: {
    viewWork: 'View work',
    cv: 'CV ↓',
    githubProfile: 'GitHub profile',
    linkedinProfile: 'LinkedIn profile',
  },
  work: {
    title: 'Selected work',
    moreTitle: 'More projects',
    filterAria: 'Filter projects by topic',
    toolsAria: 'Tools and topics: ',
    linkFor: (label, title) => `${label} for ${title}`,
  },
  experience: { title: 'Experience', work: 'work', education: 'education' },
  skills: {
    title: 'Skills',
    workSuffix: '→ work',
    toolsLabel: 'libraries & tools',
    workLabel: 'work',
    lede: 'Libraries and tools by language, and the work they ended up in.',
    caption: 'Hover or tab through a node to follow its path.',
    noPublicProjectYet: 'no public project yet',
    languages: 'Languages',
  },
  quotes: { title: 'What others say', note: 'Translated from German employer references' },
  contact: { title: 'Contact', lead: 'E-mail is the best way to reach me.', cvLabel: 'CV (PDF)' },
  project: { allWork: '← All work', links: 'Links', interested: 'Interested?' },
  notFound: {
    title: 'Page not found',
    description: 'This page does not exist.',
    text: 'The page you are looking for does not exist or has moved.',
    back: 'Back to the home page',
  },
  filters: {
    all: 'all',
    'computer vision': 'computer vision',
    nlp: 'nlp',
    'time series': 'time series',
    'ml theory': 'ml theory',
    software: 'software',
  },
  projectCount: (count) => `${count} project${count === 1 ? '' : 's'}`,
  filterStatus: (shown, total, label) =>
    label === undefined ? `Showing all ${total} projects` : `Showing ${shown} of ${total} projects: ${label}`,
};

const de: Messages = {
  skipLink: 'Zum Inhalt springen',
  meta: {
    homeDescription: (name, role) =>
      `${name}, ${role} in Regensburg. Ausgewählte Machine-Learning-Projekte in Zeitreihenanalyse, Computer Vision und NLP.`,
    ogImageAlt: 'Edmond Skender — Data Scientist & ML Engineer',
    ogLocale: 'de_DE',
  },
  nav: {
    mainAria: 'Hauptnavigation',
    homeAria: (name) => `${name}, Startseite`,
    work: 'projekte',
    experience: 'erfahrung',
    contact: 'kontakt',
    languageAria: 'Sprache wählen',
    switchTo: (target) => `Zu ${target === 'de' ? 'Deutsch' : 'Englisch'} wechseln`,
  },
  hero: {
    viewWork: 'Projekte ansehen',
    cv: 'CV (Englisch) ↓',
    githubProfile: 'GitHub-Profil',
    linkedinProfile: 'LinkedIn-Profil',
  },
  work: {
    title: 'Ausgewählte Projekte',
    moreTitle: 'Weitere Projekte',
    filterAria: 'Projekte nach Thema filtern',
    toolsAria: 'Tools und Themen: ',
    linkFor: (label, title) => `${label} für ${title}`,
  },
  experience: { title: 'Erfahrung', work: 'Berufserfahrung', education: 'Ausbildung' },
  skills: {
    title: 'Skills',
    workSuffix: '→ Projekte',
    toolsLabel: 'Bibliotheken & Tools',
    workLabel: 'Projekte',
    lede: 'Bibliotheken und Tools nach Programmiersprache und die Projekte, in denen sie zum Einsatz kamen.',
    caption: 'Fahre über einen Knoten oder nutze die Tabulatortaste, um seinem Pfad zu folgen.',
    noPublicProjectYet: 'noch kein öffentliches Projekt',
    languages: 'Sprachen',
  },
  quotes: { title: 'Was andere sagen', note: 'Aus deutschen Arbeitszeugnissen' },
  contact: { title: 'Kontakt', lead: 'Am besten erreichst du mich per E-Mail.', cvLabel: 'CV (PDF, Englisch)' },
  project: { allWork: '← Alle Projekte', links: 'Links', interested: 'Interesse?' },
  notFound: {
    title: 'Seite nicht gefunden',
    description: 'Diese Seite existiert nicht.',
    text: 'Die gesuchte Seite existiert nicht oder wurde verschoben.',
    back: 'Zurück zur Startseite',
  },
  filters: {
    all: 'alle',
    'computer vision': 'Computer Vision',
    nlp: 'NLP',
    'time series': 'Zeitreihen',
    'ml theory': 'ML-Theorie',
    software: 'Software',
  },
  projectCount: (count) => `${count} ${count === 1 ? 'Projekt' : 'Projekte'}`,
  filterStatus: (shown, total, label) =>
    label === undefined ? `Alle ${total} Projekte werden angezeigt` : `${shown} von ${total} Projekten: ${label}`,
};

export function getMessages(locale: Locale): Messages {
  return locale === 'de' ? de : en;
}
