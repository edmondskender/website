import { matchesFilter } from '../lib/projects';

export const FILTER_EVENT = 'portfolio:filter';

const bar = document.querySelector<HTMLElement>('[data-filter-bar]');
const cards = [...document.querySelectorAll<HTMLElement>('li[data-filter]')];
const status = document.querySelector<HTMLElement>('[data-filter-status]');

if (bar && cards.length) {
  const chips = [...bar.querySelectorAll<HTMLButtonElement>('button[data-filter-value]')];
  bar.hidden = false;

  const apply = (active: string) => {
    for (const chip of chips) {
      chip.setAttribute('aria-pressed', String(chip.dataset.filterValue === active));
    }
    let shown = 0;
    for (const card of cards) {
      const match = matchesFilter({ data: { filter: card.dataset.filter ?? '' } }, active);
      card.hidden = !match;
      if (match) shown += 1;
    }
    if (status) {
      status.textContent =
        active === 'all' ? `Showing all ${cards.length} projects` : `Showing ${shown} of ${cards.length} projects: ${active}`;
    }
    document.dispatchEvent(new CustomEvent(FILTER_EVENT, { detail: { filter: active } }));
  };

  bar.addEventListener('click', (event) => {
    const chip = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-filter-value]');
    if (!chip) return;
    const value = chip.dataset.filterValue ?? 'all';
    // Clicking the active topic again resets to "all".
    apply(chip.getAttribute('aria-pressed') === 'true' && value !== 'all' ? 'all' : value);
  });
}
