import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  LOCALES,
  languageSwitchPath,
  localeFromPathname,
  localizedPath,
  localizedPeriod,
  otherLocale,
} from '../../src/i18n/locales';
import { getMessages } from '../../src/i18n/messages';

describe('locale primitives', () => {
  it('declares English as the unprefixed default locale', () => {
    expect(LOCALES).toEqual(['en', 'de']);
    expect(DEFAULT_LOCALE).toBe('en');
    expect(otherLocale('en')).toBe('de');
    expect(otherLocale('de')).toBe('en');
  });

  it.each([
    ['en', '/', '/'],
    ['de', '/', '/de/'],
    ['en', '/work/a/', '/work/a/'],
    ['de', '/work/a/', '/de/work/a/'],
  ] as const)('localizes %s %s without changing its route', (locale, path, expected) => {
    expect(localizedPath(locale, path)).toBe(expected);
  });

  it.each([
    ['/de/work/a/', 'en', '/work/a/'],
    ['/work/a/', 'de', '/de/work/a/'],
    ['/de', 'en', '/'],
    ['/de/', 'en', '/'],
    ['/', 'de', '/de/'],
    ['/deutsch/x', 'de', '/de/deutsch/x'],
  ] as const)('builds the switch link for %s → %s', (pathname, target, expected) => {
    expect(languageSwitchPath(pathname, target)).toBe(expected);
  });

  it('round-trips localized project paths between languages', () => {
    const german = languageSwitchPath('/work/bmw-anomaly-detection/', 'de');
    expect(languageSwitchPath(german, 'en')).toBe('/work/bmw-anomaly-detection/');
  });

  it('recognizes only a complete leading de path segment', () => {
    expect(localeFromPathname('/deutsch/x')).toBe('en');
    expect(localeFromPathname('/de/x')).toBe('de');
    expect(localeFromPathname('/de')).toBe('de');
    expect(localeFromPathname('/work/de/')).toBe('en');
  });

  it('localizes only the whole word present in periods', () => {
    expect(localizedPeriod('10/2026 – present', 'de')).toBe('10/2026 – heute');
    expect(localizedPeriod('present-day presentation', 'de')).toBe('present-day presentation');
    expect(localizedPeriod('10/2026 – present', 'en')).toBe('10/2026 – present');
  });
});

describe('UI messages', () => {
  it('provides natural German navigation and pluralized project text', () => {
    const de = getMessages('de');
    expect(de.nav.work).toBe('projekte');
    expect(de.work.title).toBe('Ausgewählte Projekte');
    expect(de.projectCount(1)).toBe('1 Projekt');
    expect(de.projectCount(2)).toBe('2 Projekte');
    expect(de.filterStatus(2, 8, 'NLP')).toBe('2 von 8 Projekten: NLP');
    expect(de.filterStatus(8, 8)).toBe('Alle 8 Projekte werden angezeigt');
  });

  it('provides equivalent English navigation and pluralized project text', () => {
    const en = getMessages('en');
    expect(en.nav.work).toBe('work');
    expect(en.work.title).toBe('Selected work');
    expect(en.projectCount(1)).toBe('1 project');
    expect(en.projectCount(2)).toBe('2 projects');
    expect(en.filterStatus(2, 8, 'NLP')).toBe('Showing 2 of 8 projects: NLP');
    expect(en.filterStatus(8, 8)).toBe('Showing all 8 projects');
  });

  it('offers the same chat in both languages', () => {
    const [de, en] = [getMessages('de').chat, getMessages('en').chat];
    expect(Object.keys(en)).toEqual(Object.keys(de));
    expect(en.suggestions).toHaveLength(de.suggestions.length);
    expect(de.charactersLeft(1)).toBe('Noch 1 Zeichen');
    expect(en.charactersLeft(1)).toBe('1 character left');
    expect(en.charactersLeft(50)).toBe('50 characters left');
    expect(en.tooLong(1)).toBe('1 character too many');
    expect(de.tooLong(3)).toBe('3 Zeichen zu viel');
  });

  it('addresses German visitors with "Sie", like the chat', () => {
    const strings = (value: unknown): string[] =>
      typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
    const all = strings(getMessages('de'));
    expect(all.length).toBeGreaterThan(50);
    expect(all.filter((text) => /\b(du|dich|dir|deine?[nmrs]?|fahre|nutze)\b/i.test(text))).toEqual([]);
    expect(getMessages('de').contact.lead).toBe('Am besten erreichen Sie mich per E-Mail.');
  });
});
