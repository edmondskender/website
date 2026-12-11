/**
 * Section links (#work, /#contact, ...) scroll to their section without leaving
 * the fragment in the address bar. A saved or reopened address therefore
 * always opens at the hero; see the inline script in Base.astro for the load side.
 */
export const SCROLL_TARGET_KEY = 'scroll-target';

const sectionFor = (hash: string) => {
  try {
    return hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  } catch {
    return null;
  }
};

/** Scrolls to the section and moves keyboard focus there, like a native anchor jump. */
export function goToSection(target: HTMLElement, smooth: boolean) {
  // Lets the section reveal (reveal.ts) show the target at once instead of fading it in.
  document.dispatchEvent(new CustomEvent('section-jump', { detail: target }));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'instant', block: 'start' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href*="#"]');
  if (!link || link.target || link.origin !== location.origin) return;

  if (link.pathname === location.pathname && link.search === location.search) {
    // Same page: scroll there ourselves instead of changing the address.
    const target = sectionFor(link.hash);
    if (!target) return;
    event.preventDefault();
    goToSection(target, true);
  } else {
    // Another page (e.g. "← All work" → /#work): the arriving page scrolls there.
    sessionStorage.setItem(SCROLL_TARGET_KEY, link.hash);
  }
});

// Arrived via a section link from another page of this site.
const pending = document.documentElement.dataset.scrollTarget;
if (pending) {
  delete document.documentElement.dataset.scrollTarget;
  const target = sectionFor(pending);
  if (target) goToSection(target, false);
}
