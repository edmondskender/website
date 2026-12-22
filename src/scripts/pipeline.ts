/**
 * Skills pipeline (components/Skills.astro): hovering or focusing a node lights
 * up every path through it, in both directions, and a caption says the same in
 * words. Each time the graph scrolls into view, the columns appear one after
 * another and a pulse runs once along the edges. The SVG itself is complete without this script.
 */

import { getMessages } from '../i18n/messages';

const messages = getMessages(document.documentElement.lang === 'de' ? 'de' : 'en');
const svg = document.querySelector<SVGSVGElement>('[data-pipe]');
const caption = document.querySelector<HTMLElement>('[data-pipe-caption]');

if (svg && caption) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nodes = new Map(
    [...svg.querySelectorAll<SVGElement>('[data-node]')].map((n) => [n.dataset.node!, n] as const),
  );
  const edges = [...svg.querySelectorAll<SVGPathElement>('.pipe__edge')].map((e) => ({
    from: e.dataset.from!,
    to: e.dataset.to!,
    el: e,
  }));
  const colOf = (id: string) => Number(nodes.get(id)?.dataset.col);
  const idleCaption = caption.innerHTML;

  /** Everything up- and downstream of a node. */
  function trace(start: string) {
    const seen = new Set([start]);
    const lit = new Set<SVGPathElement>();
    const walk = (cur: string, forward: boolean) => {
      for (const e of edges) {
        const [from, to] = forward ? [e.from, e.to] : [e.to, e.from];
        if (from !== cur) continue;
        lit.add(e.el);
        if (!seen.has(to)) {
          seen.add(to);
          walk(to, forward);
        }
      }
    };
    walk(start, true);
    walk(start, false);
    return { seen, lit };
  }

  const span = (cls: string, text: string) => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  };
  const nameOf = (id: string) => nodes.get(id)?.querySelector('.pipe__name')?.textContent ?? id;

  function describe(id: string, seen: Set<string>) {
    const node = nodes.get(id)!;
    const work = [...seen].filter((s) => colOf(s) === 2);
    const parts: Node[] = [];
    if (colOf(id) === 2) {
      const skills = [...seen].filter((s) => colOf(s) < 2);
      const title = document.createElement('strong');
      title.textContent = node.dataset.title ?? nameOf(id);
      parts.push(span('mono', node.dataset.period ?? ''), title, span('arrow', '←'), ...skills.map((s) => span('chip', s)));
    } else if (!work.length) {
      parts.push(span('chip', id), span('mono', messages.skills.noPublicProjectYet));
    } else {
      parts.push(span('chip', id), span('arrow', '→'), document.createTextNode(work.map(nameOf).join(' · ')));
    }
    caption!.replaceChildren(...parts);
  }

  function clear() {
    svg!.classList.remove('is-tracing');
    svg!.querySelectorAll('.is-lit').forEach((e) => e.classList.remove('is-lit'));
    caption!.innerHTML = idleCaption;
  }

  function focusNode(id: string) {
    svg!.querySelectorAll('.is-lit').forEach((e) => e.classList.remove('is-lit'));
    const { seen, lit } = trace(id);
    svg!.classList.add('is-tracing');
    seen.forEach((s) => nodes.get(s)?.classList.add('is-lit'));
    lit.forEach((e) => e.classList.add('is-lit'));
    describe(id, seen);
  }

  for (const [id, node] of nodes) {
    node.addEventListener('mouseenter', () => focusNode(id));
    node.addEventListener('focus', () => focusNode(id));
  }
  svg.addEventListener('mouseleave', () => {
    if (!svg.contains(document.activeElement)) clear();
  });
  svg.addEventListener('focusout', (e) => {
    if (!svg.contains(e.relatedTarget as Node | null)) clear();
  });

  // Entrance whenever the graph scrolls into view, from either side: on first
  // view, and again each time it has been fully off screen.
  if (!reduceMotion) {
    const pulse = () => {
      const layer = svg.querySelector('[data-pipe-edges]')!;
      edges.forEach((e, i) => {
        const len = e.el.getTotalLength();
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('r', '2.5');
        dot.setAttribute('class', 'pipe__pulse');
        dot.style.opacity = '0';
        layer.appendChild(dot);
        const t0 = performance.now() + (i % 5) * 25;
        const step = (now: number) => {
          const t = (now - t0) / 550;
          if (t > 1) return dot.remove();
          if (t >= 0) {
            const p = e.el.getPointAtLength(t * len);
            dot.setAttribute('cx', String(p.x));
            dot.setAttribute('cy', String(p.y));
            dot.style.opacity = String(Math.sin(t * Math.PI));
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };

    let timers: number[] = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
      svg.querySelectorAll('.pipe__pulse').forEach((d) => d.remove());
    };

    if (svg.getBoundingClientRect().top >= window.innerHeight * 0.7) svg.dataset.enter = 'waiting';

    // Play once it is in view (same trigger as the section reveal, reveal.ts).
    new IntersectionObserver(
      (entries) => {
        if (svg.dataset.enter !== 'waiting' || !entries.some((e) => e.isIntersecting)) return;
        svg.dataset.enter = 'running';
        timers.push(
          window.setTimeout(pulse, 200),
          window.setTimeout(() => delete svg.dataset.enter, 700),
        );
      },
      { rootMargin: '0px 0px -10% 0px' },
    ).observe(svg);

    // Re-arm only when it is fully off screen, so nothing hides in view.
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return;
      stop();
      svg.dataset.enter = 'waiting';
    }).observe(svg);
  }
}
