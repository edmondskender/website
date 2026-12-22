export const LOCALES = ['en', 'de'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'de' : 'en';
}

/** Only a complete leading /de segment marks a German route. */
export function localeFromPathname(pathname: string): Locale {
  return /^\/de(?:\/|$)/.test(pathname) ? 'de' : DEFAULT_LOCALE;
}

function withoutLocalePrefix(path: string): string {
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  if (withSlash === '/de' || withSlash === '/de/') return '/';
  return withSlash.startsWith('/de/') ? withSlash.slice(3) : withSlash;
}

export function localizedPath(locale: Locale, path: string): string {
  const base = withoutLocalePrefix(path);
  if (locale === 'en') return base;
  return base === '/' ? '/de/' : `/de${base}`;
}

export function languageSwitchPath(pathname: string, target: Locale): string {
  return localizedPath(target, pathname);
}

export function localizedPeriod(period: string, locale: Locale): string {
  return locale === 'de' ? period.replace(/(^|\s)present(?=\s|$)/g, '$1heute') : period;
}
