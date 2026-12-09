import { isRetro, setRetro } from './retro';

type Theme = 'light' | 'dark';

/** The site is dark unless the visitor picks light with the toggle. */
const DEFAULT_THEME: Theme = 'dark';
const root = document.documentElement;

export function currentTheme(): Theme {
  return root.dataset.theme === 'light' ? 'light' : 'dark';
}

function sync(): void {
  const dark = currentTheme() === 'dark';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(dark));
  });
}

export function toggleTheme(): void {
  // In the Konami terminal mode, the toggle is the obvious way back out.
  if (isRetro()) {
    setRetro(false);
    return;
  }
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    if (next === DEFAULT_THEME) localStorage.removeItem('theme');
    else localStorage.setItem('theme', next);
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#13110f' : '#fbfaf7');
  sync();
}

export function initThemeToggle(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', toggleTheme);
  });
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', currentTheme() === 'dark' ? '#13110f' : '#fbfaf7');
  sync();
}
