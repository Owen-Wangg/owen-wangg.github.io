import { isRetro, setRetro } from './retro';

type Theme = 'light' | 'dark';

const media = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;

function systemTheme(): Theme {
  return media.matches ? 'dark' : 'light';
}

export function currentTheme(): Theme {
  const t = root.dataset.theme;
  return t === 'light' || t === 'dark' ? t : systemTheme();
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
  try {
    if (next === systemTheme()) {
      localStorage.removeItem('theme');
      delete root.dataset.theme;
    } else {
      localStorage.setItem('theme', next);
      root.dataset.theme = next;
    }
  } catch {
    root.dataset.theme = next;
  }
  sync();
}

export function initThemeToggle(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', toggleTheme);
  });
  media.addEventListener('change', sync);
  sync();
}
