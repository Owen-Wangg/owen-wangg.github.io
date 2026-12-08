/**
 * Easter egg: the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) switches the site to a
 * green-on-black terminal look. Entering it again, or using the theme toggle,
 * switches back. Remembered for the tab's session only.
 */
import { announce } from './keys';

const CODE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const KEY = 'retro';
const root = document.documentElement;
let pos = 0;

/** How many keys of the code have been typed so far (0 when none). */
export function konamiProgress(): number {
  return pos;
}

export function isRetro(): boolean {
  return root.dataset.retro !== undefined;
}

export function setRetro(on: boolean): void {
  if (on) root.dataset.retro = '';
  else delete root.dataset.retro;
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the mode just won't survive a page change */
  }
  toast(on ? '> terminal mode: on. Enter the code again to exit.' : '> terminal mode: off.');
}

function toast(msg: string): void {
  announce(msg.replace(/^> /, ''));
  document.querySelector('.retro-toast')?.remove();
  const el = document.createElement('p');
  el.className = 'retro-toast';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = msg;
  document.body.append(el);
  window.setTimeout(() => el.remove(), 3200);
}

export function initKonami(): void {
  // Capture phase on window, so other key handlers can read konamiProgress() for the same key.
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === CODE[pos]) pos++;
    // A wrong key restarts the code; an extra ↑ after ↑ ↑ still counts as ↑ ↑.
    else if (k === 'arrowup') pos = pos === 2 ? 2 : 1;
    else pos = 0;
    if (pos === CODE.length) {
      pos = 0;
      setRetro(!isRetro());
    }
  }, true);
}
