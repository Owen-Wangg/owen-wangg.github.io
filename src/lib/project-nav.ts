/**
 * Case study pages: ← / → go to the previous / next project, and the
 * "On this page" list marks the section being read.
 */
import { isTyping } from './keys';
import { konamiProgress } from './retro';

export function initProjectNav(): void {
  const prev = document.querySelector<HTMLAnchorElement>('[data-prev]');
  const next = document.querySelector<HTMLAnchorElement>('[data-next]');
  if (prev && next) {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || isTyping(e)) return;
      if (document.querySelector('dialog[open]')) return;
      // Arrows typed as part of the Konami code (counted before this handler runs) don't navigate.
      if (konamiProgress() >= 5) return;
      window.location.href = (e.key === 'ArrowLeft' ? prev : next).href;
    });
    document.querySelectorAll<HTMLElement>('[data-pager-hint]').forEach((el) => (el.hidden = false));
  }

  const toc = document.querySelector<HTMLElement>('[data-toc]');
  if (!toc) return;
  const links = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a'));
  const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));

  let queued = false;
  const mark = () => {
    queued = false;
    // The current section is the last one whose top has passed the upper third of the
    // screen, or the last one once the page is scrolled to the bottom.
    let current = 0;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top < window.innerHeight / 3) current = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = targets.length - 1;
    links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(mark);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  mark();
}
