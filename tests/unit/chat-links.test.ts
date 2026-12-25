import { describe, expect, it } from 'vitest';
import type { Locale } from '../../src/i18n/locales';
import { completePart, splitLinks, type ChatLink } from '../../src/lib/chat-links';

const names = {
  '/de/work/dictation-cleanup/': 'Diktat-Bereinigung',
  '/de/work/rock-paper-scissors/': 'Schere, Stein, Papier',
  '/work/dictation-cleanup/': 'Dictation Cleanup',
  '/work/rock-paper-scissors/': 'Rock, Paper, Scissors',
  '/work/witt-email-topic-modeling/': 'Topic Modeling',
  '/de/#work': 'Projektübersicht',
  '/#work': 'project overview',
};
const split = (text: string, locale: Locale = 'de') => splitLinks(text, names, locale);
const links = (text: string) => split(text).filter((part): part is ChatLink => typeof part !== 'string');
const shown = (text: string) => split(text).map((part) => (typeof part === 'string' ? part : `[${part.text}]`)).join('');

describe('splitLinks', () => {
  it.each([
    'https://github.com/edmondskender/../fremd',
    'https://github.com/edmondskender/%2e%2e/fremd',
    'https://github.com/edmondskender/..\\fremd',
    'https://www.linkedin.com/in/edmond-skender-635807223/../fremd',
    'https://edmondskender.de.fremd.de/x',
    'https://edmondskender.de@fremd.de/x',
    'https://edmondskender.de:8443/x',
    'https://github.com/edmondskenderx',
    'http://edmondskender.de/x',
    'javascript:alert(1)',
    'https://user:pw@github.com/edmondskender/x',
    'https://huggingface.co/edmondskender/gesten-detektor',
    'a@fremd.de',
    'skender.edmond@gmail.com.fremd.de',
  ])('leaves %s as plain text', (address) => {
    expect(split(`Siehe ${address} dort`).join('')).toBe(`Siehe ${address} dort`);
  });

  it.each([
    ['https://github.com/edmondskender', 'https://github.com/edmondskender', 'github.com/edmondskender'],
    ['https://github.com/edmondskender/endtoendml', 'https://github.com/edmondskender/endtoendml', 'github.com/edmondskender/endtoendml'],
    ['https://www.linkedin.com/in/edmond-skender-635807223', 'https://www.linkedin.com/in/edmond-skender-635807223', 'www.linkedin.com/in/edmond-skender-635807223'],
    ['https://edmondskender.de', '/', 'edmondskender.de'],
    ['https://edmondskender.de/cv-edmond-skender.pdf', '/cv-edmond-skender.pdf', 'edmondskender.de/cv-edmond-skender.pdf'],
    ['https://edmondskender.de/de/work/dictation-cleanup', '/de/work/dictation-cleanup/', 'Diktat-Bereinigung'],
    ['https://edmondskender.de/de/work/dictation-cleanup/', '/de/work/dictation-cleanup/', 'Diktat-Bereinigung'],
    ['https://edmondskender.de/de/#work', '/de/#work', 'Projektübersicht'],
    ['skender.edmond@gmail.com', 'mailto:skender.edmond@gmail.com', 'skender.edmond@gmail.com'],
  ])('links %s', (address, href, text) => {
    expect(split(`Siehe ${address}.`)).toEqual(['Siehe ', { text, href }, '.']);
  });

  it('shortens "Projektseite: address" and "project page: address" and names the project for screen readers', () => {
    expect(split('Er baut KI (Projektseite: https://edmondskender.de/de/work/dictation-cleanup).')).toEqual([
      'Er baut KI (',
      { text: 'Projektseite', href: '/de/work/dictation-cleanup/', label: 'Projektseite Diktat-Bereinigung' },
      ').',
    ]);
    expect(split('See its project page: https://edmondskender.de/work/dictation-cleanup')).toEqual([
      'See its ',
      { text: 'project page', href: '/work/dictation-cleanup/', label: 'project page Dictation Cleanup' },
      '',
    ]);
  });

  it('shows the titles when several project pages are listed', () => {
    expect(
      shown(
        'Each has its own project page: https://edmondskender.de/work/rock-paper-scissors, https://edmondskender.de/work/dictation-cleanup and https://edmondskender.de/work/witt-email-topic-modeling. The full overview is at https://edmondskender.de/#work.',
      ),
    ).toBe(
      'Each has its own project page: [Rock, Paper, Scissors], [Dictation Cleanup] and [Topic Modeling]. The full overview is at [project overview].',
    );
  });

  it('does not repeat a title that was just introduced', () => {
    const english = splitLinks(
      'Dictation Cleanup (tidies up dictation): https://edmondskender.de/work/dictation-cleanup; Topic Modeling (https://edmondskender.de/work/witt-email-topic-modeling).',
      names,
      'en',
    );
    expect(english.filter((part) => typeof part !== 'string')).toEqual([
      { text: 'project page', href: '/work/dictation-cleanup/', label: 'project page Dictation Cleanup' },
      { text: 'project page', href: '/work/witt-email-topic-modeling/', label: 'project page Topic Modeling' },
    ]);
    expect(shown('Zur Diktat App: https://edmondskender.de/de/work/dictation-cleanup')).toBe('Zur Diktat App: [Projektseite]');
    expect(shown('In der Übersicht: https://edmondskender.de/de/#work')).toBe('In der Übersicht: [Projektübersicht]');
    expect(
      shown('Projekte: https://edmondskender.de/de/work/dictation-cleanup, https://edmondskender.de/de/work/rock-paper-scissors.'),
    ).toBe('Projekte: [Diktat-Bereinigung], [Schere, Stein, Papier].');
  });

  it('turns Markdown links into real ones', () => {
    expect(
      split(
        'Etwa der Detektor ([Projektseite](https://edmondskender.de/de/work/rock-paper-scissors)) oder [seine Diktat App](https://edmondskender.de/de/work/dictation-cleanup).',
      ),
    ).toEqual([
      'Etwa der Detektor (',
      { text: 'Projektseite', href: '/de/work/rock-paper-scissors/', label: 'Projektseite Schere, Stein, Papier' },
      ') oder ',
      { text: 'seine Diktat App', href: '/de/work/dictation-cleanup/' },
      '.',
    ]);
    expect(shown('[https://edmondskender.de/de/#work](https://edmondskender.de/de/#work)')).toBe('[Projektübersicht]');
    expect(split('[E-Mail](mailto:skender.edmond@gmail.com)')[1]).toEqual({
      text: 'E-Mail',
      href: 'mailto:skender.edmond@gmail.com',
    });
  });

  it.each(['[Edmond](https://fremd.de/x)', '[Edmond](javascript:alert(1))', '[Edmond](mailto:a@fremd.de)'])(
    'leaves the Markdown link %s as plain text',
    (markdown) => expect(split(markdown).join('')).toBe(markdown),
  );

  // The model often uses the German word from its instructions in English answers too.
  it('says "project page" on English pages', () => {
    const english = (text: string) => split(text, 'en');
    expect(english('It tidies up dictation (Projektseite: https://edmondskender.de/work/dictation-cleanup).')[1]).toEqual({
      text: 'project page',
      href: '/work/dictation-cleanup/',
      label: 'project page Dictation Cleanup',
    });
    expect(english('[Projektseite](https://edmondskender.de/work/dictation-cleanup)')[1]).toHaveProperty('text', 'project page');
    expect(english('Projektseite: https://edmondskender.de/work/dictation-cleanup, and')[0]).toBe('project page: ');
  });

  it('keeps the word when the address behind it is not allowed', () => {
    expect(shown('Projektseite: https://fremd.de/x')).toBe('Projektseite: https://fremd.de/x');
  });

  it('does not take names from the prototype chain', () => {
    expect(links('https://edmondskender.de/constructor')[0].text).toBe('edmondskender.de/constructor');
  });
});

describe('completePart', () => {
  it.each([
    ['Er kann Pyth', 'Er kann '],
    ['Er kann das. ', 'Er kann das. '],
    ['Details (Projektseite: https://edmond', 'Details '],
    ['Details (Projektseite: ', 'Details '],
    ['on its project pa', 'on its '],
    ['on its project page: https://edmond', 'on its '],
    ['a project page for', 'a project page '],
    ['Wort', ''],
    ['etwa [seine Diktat', 'etwa '],
    ['etwa [seine Diktat App](https://edmond', 'etwa '],
    ['etwa [seine Diktat App](https://edmondskender.de/) ', 'etwa [seine Diktat App](https://edmondskender.de/) '],
    ['Details finden Sie hier: ', 'Details finden Sie '],
    ['Er baute dies: einen Bot', 'Er baute dies: einen '],
    ['Stufe [1] von', 'Stufe [1] '],
  ])('of %j is %j', (text, part) => {
    expect(completePart(text)).toBe(part);
  });

  // Real answers of the model
  it.each([
    'Rock, Paper, Scissors (a webcam game): https://edmondskender.de/work/rock-paper-scissors; Dictation Cleanup (tidies dictation): https://edmondskender.de/work/dictation-cleanup. All projects: https://edmondskender.de/#work',
    'Etwa Schere, Stein, Papier ([Projektseite](https://edmondskender.de/de/work/rock-paper-scissors)), die [Diktat App von ihm](https://edmondskender.de/de/work/dictation-cleanup) oder mehr.',
    'In seinem Eigenprojekt bereinigt er Diktate mit einem Sprachmodell (LoRA, QLoRA) – Details auf der Projektseite: https://edmondskender.de/de/work/dictation-cleanup.',
    '„Schere, Stein, Papier“ (Projektseite: https://edmondskender.de/de/work/rock-paper-scissors), die „Diktat-Bereinigung“ (Projektseite: https://edmondskender.de/de/work/dictation-cleanup). Übersicht unter https://edmondskender.de/de/#work.',
    'You can see it on its project page: https://edmondskender.de/work/dictation-cleanup',
    'Each has its own project page: https://edmondskender.de/work/rock-paper-scissors, https://edmondskender.de/work/dictation-cleanup and https://edmondskender.de/work/witt-email-topic-modeling. For direct contact, write to skender.edmond@gmail.com.',
  ])('gives the same links letter by letter as in one piece: %s', (answer) => {
    let rest = '';
    let letterByLetter = '';
    for (const letter of answer) {
      rest += letter;
      const part = completePart(rest);
      letterByLetter += shown(part);
      rest = rest.slice(part.length);
    }
    expect(letterByLetter + shown(rest)).toBe(shown(answer));
  });
});
