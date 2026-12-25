import { site } from '../data/site';
import type { Locale } from '../i18n/locales';

/**
 * Turns the addresses in an answer into links. Answers come from a language
 * model, so they are only ever shown as text, and only addresses that belong to
 * Edmond become clickable.
 */
export interface ChatLink {
  text: string;
  href: string;
  /** Name for screen readers, where the text alone does not say which project. */
  label?: string;
}

/** Path on this site → what to call it, e.g. "/de/work/x/" → project title. */
export type LinkNames = Record<string, string>;

const OWN_SITE = new URL(site.url).origin;
const ALLOWED = new Map(
  [`${OWN_SITE}/`, site.links.github, site.links.linkedin].map((address) => {
    const { origin, pathname } = new URL(address);
    return [origin, pathname.replace(/\/?$/, '/')];
  }),
);

// The model writes "Projektseite: https://…", "project page: https://…", a plain address or
// a Markdown link, and it uses the German word in English answers too.
const PROJECT_PAGE: Record<Locale, string> = { de: 'Projektseite', en: 'project page' };
const LINK =
  /\[([^\]\n]+)\]\(([^\s)]+)\)|(?:(Projektseite|project page): )?(https:\/\/[^\s)]*[^\s).,;:!?"“”’])|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;

/** Checks where the browser would really go: it turns /edmondskender/../other into /other. */
function allowedTarget(address: string): URL | null {
  const url = URL.canParse(address) ? new URL(address) : null;
  const path = url && ALLOWED.get(url.origin);
  return path && !url.username && `${url.pathname}/`.startsWith(path) ? url : null;
}

function resolve(address: string, names: LinkNames): { href: string; name?: string } | null {
  if (address === `mailto:${site.email}`) return { href: address, name: site.email };
  const url = allowedTarget(address);
  if (!url) return null;
  if (url.origin !== OWN_SITE) return { href: url.href };
  // Without the domain the links also work locally and in previews. Pages end with a slash.
  const page = `${url.pathname.replace(/\/$/, '')}/${url.hash}`;
  if (Object.hasOwn(names, page)) return { href: page, name: names[page] };
  return { href: url.pathname + url.search + url.hash };
}

export function splitLinks(text: string, names: LinkNames, locale: Locale): (string | ChatLink)[] {
  const parts: (string | ChatLink)[] = [];
  let end = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, markdownText, markdownAddress, word, plainAddress] = match;
    const address = markdownAddress ?? plainAddress ?? `mailto:${whole}`;
    const target = resolve(address, names);
    if (!target) continue;
    const { href, name } = target;
    let before = text.slice(end, match.index);
    end = match.index + whole.length;

    let caption: string | undefined = markdownText ?? word;
    if (locale === 'en') caption = caption?.replace(/^Projektseite$/i, PROJECT_PAGE.en);
    // A comma means a list of project pages. Then every link needs its own title.
    if (word && (!name || text[end] === ',')) {
      before += `${caption}: `;
      caption = undefined;
    }
    // "Title (what it is): https://…" would otherwise show the title twice.
    const isProject = name && href.includes('/work/');
    if (!caption && isProject && text[end] !== ',' && /[:(]\s*$/.test(before)) caption = PROJECT_PAGE[locale];
    if (!caption || caption.startsWith('https://')) caption = name ?? address.replace('https://', '');

    const link: ChatLink = { text: caption, href };
    if (name && /^(?:Projektseite|project page)$/i.test(caption)) link.label = `${caption} ${name}`;
    parts.push(before, link);
  }
  return [...parts, text.slice(end)];
}

/**
 * The part of an unfinished answer that can be shown already. A link must not
 * appear before its address is complete, nor the words in front of it.
 */
export function completePart(text: string): string {
  return text
    .replace(/\S*$/, '')
    .replace(/\[[^\]\n]*$/, '') // the text of a Markdown link
    .replace(/(?:\S*project(?:\s+page:)?|\S*:)\s*$/i, ''); // decides how the link is called
}
