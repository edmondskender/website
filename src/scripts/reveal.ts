/**
 * Sections below the fold fade in once as they scroll into view. Only this
 * script ever hides a section, so without JS (or with reduced motion) every
 * section is simply there. A jump to a section (see anchors.ts) shows it, and
 * everything above it, at once.
 */
export const SECTION_JUMP = 'section-jump';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll<HTMLElement>('main > .section')];

if (!reduceMotion && sections.length) {
  const pending = sections.filter((s) => s.getBoundingClientRect().top >= window.innerHeight);

  for (const section of pending) {
    section.dataset.reveal = 'pending';
    [...section.children]
      .filter((child) => !child.classList.contains('visually-hidden'))
      .forEach((child, i) => (child as HTMLElement).style.setProperty('--reveal-i', String(i)));
    section.querySelectorAll<HTMLElement>('.cards > li').forEach((card, i) => {
      card.style.setProperty('--reveal-i', String(Math.min(1 + i * 0.6, 6)));
    });
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = 'shown';
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  pending.forEach((s) => observer.observe(s));

  document.addEventListener(SECTION_JUMP, (event) => {
    const target = (event as CustomEvent<HTMLElement>).detail;
    for (const section of pending) {
      if (section.dataset.reveal !== 'pending') continue;
      if (section === target || section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
        section.dataset.reveal = 'instant';
        observer.unobserve(section);
      }
    }
  });
}
