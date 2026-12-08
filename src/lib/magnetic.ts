/**
 * Hero buttons lean a few pixels toward the cursor. Mouse and trackpad only,
 * and off when the visitor prefers reduced motion.
 */
const PULL = 0.18; // fraction of the cursor's offset from the button centre
const MAX = 5; // px

export function initMagnetic(selector: string): void {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (!fine.matches || reduced.matches || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-MAX, Math.min(MAX, v));
      const x = clamp((e.clientX - (r.left + r.width / 2)) * PULL);
      const y = clamp((e.clientY - (r.top + r.height / 2)) * PULL);
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => el.style.removeProperty('translate'));
  });
}
