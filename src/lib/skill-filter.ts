/**
 * Skill chips that appear in a project's tech list become toggle buttons.
 * Selecting one scrolls to the projects and shows only the ones that use it.
 */
import { announce } from './keys';

export function initSkillFilter(): void {
  const section = document.querySelector<HTMLElement>('#projects');
  const bar = document.querySelector<HTMLElement>('[data-filter-bar]');
  const text = document.querySelector<HTMLElement>('[data-filter-text]');
  const heading = document.querySelector<HTMLElement>('#projects-title');
  if (!section || !bar || !text || !heading) return;

  const projects = Array.from(section.querySelectorAll<HTMLElement>('[data-project]'));
  const moreHeading = section.querySelector<HTMLElement>('.subhead');
  const moreList = section.querySelector<HTMLElement>('.list--grid');
  const more = section.querySelector<HTMLDetailsElement>('[data-more]');
  // Whether the visitor had "More projects" open, so clearing a filter puts it back.
  let moreWasOpen = more?.open ?? false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const buttons: HTMLButtonElement[] = [];

  function clear(): void {
    if (more && section!.classList.contains('is-filtered')) more.open = moreWasOpen;
    section!.classList.remove('is-filtered');
    projects.forEach((p) => p.classList.remove('is-match'));
    moreHeading?.classList.remove('is-empty');
    buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    bar!.hidden = true;
  }

  function select(button: HTMLButtonElement, skill: string, ids: string[]): void {
    clear();
    if (more) moreWasOpen = more.open;
    button.setAttribute('aria-pressed', 'true');
    section!.classList.add('is-filtered');
    const titles: string[] = [];
    projects.forEach((p) => {
      const match = ids.includes(p.dataset.project ?? '');
      p.classList.toggle('is-match', match);
      if (match) titles.push(p.dataset.title ?? '');
    });
    const moreMatches = Boolean(moreList?.querySelector('.is-match'));
    moreHeading?.classList.toggle('is-empty', !moreMatches);
    if (more && moreMatches) more.open = true;
    const n = titles.length;
    const list = n > 1 ? `${titles.slice(0, -1).join(', ')} and ${titles[n - 1]}` : titles[0];
    text!.textContent = `Showing ${n} project${n === 1 ? '' : 's'} built with ${skill}: ${list}.`;
    bar!.hidden = false;
    section!.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    bar!.focus({ preventScroll: true });
  }

  document.querySelectorAll<HTMLLIElement>('li[data-skill]').forEach((chip) => {
    const skill = chip.dataset.skill!;
    const ids = (chip.dataset.projects ?? '').split(' ').filter(Boolean);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip-btn';
    button.setAttribute('aria-pressed', 'false');
    button.textContent = skill;
    button.setAttribute('aria-label', `${skill}: show the ${ids.length} project${ids.length === 1 ? '' : 's'} that use it`);
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') {
        clear();
        announce('Showing all projects');
      } else select(button, skill, ids);
    });
    chip.replaceChildren(button);
    buttons.push(button);
  });

  document.querySelector('[data-filter-clear]')?.addEventListener('click', () => {
    clear();
    heading.focus({ preventScroll: true });
    announce('Showing all projects');
  });

  document.querySelectorAll<HTMLElement>('[data-skills-hint]').forEach((el) => (el.hidden = false));
}
