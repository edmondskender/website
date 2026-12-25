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
  privacy: {
    title: string;
    description: string;
  };
  filters: Record<ProjectFilter | 'all', string>;
  chat: {
    title: string;
    bubble: string;
    close: string;
    log: string;
    placeholder: string;
    send: string;
    privacy: string;
    intro: string;
    suggestionsAria: string;
    /** The first three are offered at the start, the rest one by one after each answer. */
    suggestions: string[];
    you: string;
    searching: string;
    reading: string;
    starting: string;
    charactersLeft: (count: number) => string;
    tooLong: (count: number) => string;
    /** Replaces the address of the project section, mostly after "at" or "see". */
    overview: string;
    aborted: string;
    unavailable: string;
    visitorLimit: (time: string) => string;
    availableFrom: (time: string) => string;
    dailyLimit: string;
    availableTomorrow: string;
    availableAgain: string;
    writeInstead: string;
    retry: string;
  };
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
  privacy: {
    title: 'Privacy',
    description: 'Which data this website processes, why, and which rights you have.',
  },
  filters: {
    all: 'all',
    'computer vision': 'computer vision',
    nlp: 'nlp',
    'time series': 'time series',
    'ml theory': 'ml theory',
    software: 'software',
  },
  chat: {
    title: 'Questions about Edmond',
    bubble: 'Questions about Edmond?',
    close: 'Close',
    log: 'Conversation',
    placeholder: 'Your question',
    send: 'Send',
    privacy: 'Your question goes to an AI service. Please do not enter anything confidential.',
    intro: "I am an AI and answer from Edmond's profile.",
    suggestionsAria: 'Suggestions',
    suggestions: [
      'Does he have experience with NLP?',
      'What did he do at BMW?',
      'Is he looking for a working student position or full-time?',
      'Which projects has he done?',
      'Which languages does he speak?',
      'What is his phone number?',
    ],
    you: 'You',
    searching: 'Looking for the answer.',
    reading: 'Reading the profile …',
    starting: 'The chat is just starting. This takes a few seconds.',
    charactersLeft: (count) => `${count} character${count === 1 ? '' : 's'} left`,
    tooLong: (count) => `${count} character${count === 1 ? '' : 's'} too many`,
    overview: 'the project overview',
    aborted: 'The connection was lost and the answer is incomplete.',
    unavailable: 'The chat is not available right now.',
    visitorLimit: (time) => `You have asked many questions in a short time. You can continue at ${time}.`,
    availableFrom: (time) => `Available again at ${time}`,
    dailyLimit: 'All questions for today have been used up. The chat continues tomorrow.',
    availableTomorrow: 'Available again tomorrow',
    availableAgain: 'You can ask questions again now.',
    writeInstead: 'You can also write to Edmond directly:',
    retry: 'Try again',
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
    caption: 'Fahren Sie über einen Knoten oder nutzen Sie die Tabulatortaste, um seinem Pfad zu folgen.',
    noPublicProjectYet: 'noch kein öffentliches Projekt',
    languages: 'Sprachen',
  },
  quotes: { title: 'Was andere sagen', note: 'Aus deutschen Arbeitszeugnissen' },
  contact: { title: 'Kontakt', lead: 'Am besten erreichen Sie mich per E-Mail.', cvLabel: 'CV (PDF, Englisch)' },
  project: { allWork: '← Alle Projekte', links: 'Links', interested: 'Interesse?' },
  notFound: {
    title: 'Seite nicht gefunden',
    description: 'Diese Seite existiert nicht.',
    text: 'Die gesuchte Seite existiert nicht oder wurde verschoben.',
    back: 'Zurück zur Startseite',
  },
  privacy: {
    title: 'Datenschutz',
    description: 'Welche Daten diese Website verarbeitet, wozu und welche Rechte Sie haben.',
  },
  filters: {
    all: 'alle',
    'computer vision': 'Computer Vision',
    nlp: 'NLP',
    'time series': 'Zeitreihen',
    'ml theory': 'ML-Theorie',
    software: 'Software',
  },
  chat: {
    title: 'Fragen zu Edmond',
    bubble: 'Fragen zu Edmond?',
    close: 'Schließen',
    log: 'Gesprächsverlauf',
    placeholder: 'Ihre Frage',
    send: 'Senden',
    privacy: 'Ihre Frage geht an einen KI-Dienst. Bitte nichts Vertrauliches eingeben.',
    intro: 'Ich bin eine KI und antworte aus Edmonds Profil.',
    suggestionsAria: 'Vorschläge',
    suggestions: [
      'Hat er Erfahrung mit NLP?',
      'Was hat er bei BMW gemacht?',
      'Sucht er eine Werkstudentenstelle oder Vollzeit?',
      'Welche Projekte hat er gemacht?',
      'Welche Sprachen spricht er?',
      'Wie lautet seine Telefonnummer?',
    ],
    you: 'Sie',
    searching: 'Die Antwort wird gesucht.',
    reading: 'Liest im Profil nach …',
    starting: 'Der Chat startet gerade. Das dauert ein paar Sekunden.',
    charactersLeft: (count) => `Noch ${count} Zeichen`,
    tooLong: (count) => `${count} Zeichen zu viel`,
    overview: 'Projektübersicht',
    aborted: 'Die Verbindung ist abgebrochen, die Antwort ist unvollständig.',
    unavailable: 'Der Chat ist gerade nicht erreichbar.',
    visitorLimit: (time) => `Sie haben in kurzer Zeit viele Fragen gestellt. Ab ${time} Uhr geht es weiter.`,
    availableFrom: (time) => `Ab ${time} Uhr wieder möglich`,
    dailyLimit: 'Für heute sind alle Fragen aufgebraucht. Morgen geht es weiter.',
    availableTomorrow: 'Morgen wieder möglich',
    availableAgain: 'Sie können jetzt wieder Fragen stellen.',
    writeInstead: 'Sie können Edmond auch direkt schreiben:',
    retry: 'Nochmal versuchen',
  },
  projectCount: (count) => `${count} ${count === 1 ? 'Projekt' : 'Projekte'}`,
  filterStatus: (shown, total, label) =>
    label === undefined ? `Alle ${total} Projekte werden angezeigt` : `${shown} von ${total} Projekten: ${label}`,
};

export function getMessages(locale: Locale): Messages {
  return locale === 'de' ? de : en;
}
