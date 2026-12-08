/** Small DOM helpers shared by the project demos. */

/**
 * Reveal a demo's interactive area and hand its root to `init`. Demos sit
 * below the fold, so this waits until the demo is near the viewport, which
 * keeps their setup off the page's initial load.
 */
export function mountDemo(id: string, init: (root: HTMLElement) => void): void {
  const section = document.querySelector<HTMLElement>(`[data-demo="${id}"]`);
  const root = section?.querySelector<HTMLElement>('[data-demo-root]');
  if (!section || !root) return;
  const start = () => {
    section.querySelector('[data-demo-nojs]')?.remove();
    root.hidden = false;
    init(root);
    // Arriving at #demo: the browser scrolled before the box was revealed, so
    // the page may have been too short to bring it to the top. Re-align.
    if (section.id && location.hash === `#${section.id}`) section.scrollIntoView({ block: 'start' });
  };
  if (!('IntersectionObserver' in window)) return start();
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      start();
    },
    { rootMargin: '600px 0px' },
  );
  io.observe(section);
}

/** Find a required element inside a demo root by its data-ref. */
export function ref<T extends HTMLElement = HTMLElement>(root: ParentNode, name: string): T {
  const el = root.querySelector<T>(`[data-ref="${name}"]`);
  if (!el) throw new Error(`demo element missing: ${name}`);
  return el;
}

/** Create an element with optional class and text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const hex = (n: number, width: number): string =>
  n.toString(16).toUpperCase().padStart(width, '0');

export const bin = (n: number, width: number): string => n.toString(2).padStart(width, '0');

/** 1234567 → "1,234,567". A regex, because toLocaleString builds an ICU formatter on every call. */
export const fmtInt = (n: number): string => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
