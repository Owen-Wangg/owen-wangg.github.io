/**
 * Line art that draws itself: elements with [data-draw] get .is-drawn the
 * first time they scroll into view. The CSS that animates the strokes lives
 * with each component, and does nothing under reduced motion.
 */
export function initDrawOnScroll(): void {
  const els = document.querySelectorAll<HTMLElement>('[data-draw]');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-drawn'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-drawn');
        io.unobserve(e.target);
      }
    },
    { threshold: 0.25 },
  );
  els.forEach((el) => io.observe(el));
}
