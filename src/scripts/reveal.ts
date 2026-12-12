/**
 * Sections fade in each time they scroll into view, from either side, once they
 * have been fully off screen. Only this script ever hides a section, so without
 * JS (or with reduced motion) every section is simply there. A jump to a section (see anchors.ts) shows it, and
 * everything above it, at once.
 */
export const SECTION_JUMP = 'section-jump';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll<HTMLElement>('main > .section')];

if (!reduceMotion && sections.length) {
  for (const section of sections) {
    [...section.children]
      .filter((child) => !child.classList.contains('visually-hidden'))
      .forEach((child, i) => (child as HTMLElement).style.setProperty('--reveal-i', String(i)));
    section.querySelectorAll<HTMLElement>('.cards > li').forEach((card, i) => {
      card.style.setProperty('--reveal-i', String(Math.min(1 + i * 0.6, 6)));
    });
    if (section.getBoundingClientRect().top >= window.innerHeight) section.dataset.reveal = 'pending';
  }

  // Fade in once it is in view.
  const show = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const section = entry.target as HTMLElement;
        if (entry.isIntersecting && section.dataset.reveal === 'pending') section.dataset.reveal = 'shown';
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  // Hide again only once it is fully off screen, so nothing vanishes in view.
  const rearm = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) (entry.target as HTMLElement).dataset.reveal = 'pending';
    }
  });
  sections.forEach((s) => {
    show.observe(s);
    rearm.observe(s);
  });

  document.addEventListener(SECTION_JUMP, (event) => {
    const target = (event as CustomEvent<HTMLElement>).detail;
    for (const section of sections) {
      if (section.dataset.reveal !== 'pending') continue;
      if (section === target || section.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) {
        section.dataset.reveal = 'instant';
      }
    }
  });
}
