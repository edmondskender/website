import { site } from '../data/site';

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

// The model writes "Projektseite: https://…" or "project page: https://…", depending
// on the language of the question, not of the page.
const ADDRESS = /(?:(Projektseite|project page): )?(https:\/\/[^\s)]*[^\s).,;:!?"“”’])|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;

/** Checks where the browser would really go: it turns /edmondskender/../other into /other. */
function allowedTarget(address: string): URL | null {
  const url = URL.canParse(address) ? new URL(address) : null;
  const path = url && ALLOWED.get(url.origin);
  return path && !url.username && `${url.pathname}/`.startsWith(path) ? url : null;
}

export function splitLinks(text: string, names: LinkNames): (string | ChatLink)[] {
  const parts: (string | ChatLink)[] = [];
  let end = 0;
  const add = (from: number, to: number, link: ChatLink) => {
    parts.push(text.slice(end, from), link);
    end = to;
  };

  for (const match of text.matchAll(ADDRESS)) {
    const [whole, word, address] = match;
    const matchEnd = match.index + whole.length;
    if (!address) {
      if (whole === site.email) add(match.index, matchEnd, { text: whole, href: `mailto:${whole}` });
      continue;
    }
    const url = allowedTarget(address);
    if (!url) continue;

    let href = url.href;
    let name: string | undefined;
    if (url.origin === OWN_SITE) {
      // Without the domain the links also work locally and in previews. Pages end with a slash.
      const page = `${url.pathname.replace(/\/$/, '')}/${url.hash}`;
      name = Object.hasOwn(names, page) ? names[page] : undefined;
      href = name ? page : url.pathname + url.search + url.hash;
    }
    // A comma means a list of project pages. Then every link needs its own title.
    if (word && name && text[matchEnd] !== ',') {
      add(match.index, matchEnd, { text: word, href, label: `${word} ${name}` });
    } else {
      add(matchEnd - address.length, matchEnd, { text: name ?? address.replace('https://', ''), href });
    }
  }
  return [...parts, text.slice(end)];
}

/**
 * The part of an unfinished answer that can be shown already. A link must not
 * appear before its address is complete, nor the word in front of it.
 */
export function completePart(text: string): string {
  return text.replace(/\S*$/, '').replace(/\S*(?:Projektseite:|project\s+(?:page:)?)\s*$/i, '');
}
