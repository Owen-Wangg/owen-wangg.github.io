import { toggleTheme } from './theme';
import { copyText } from './clipboard';
import { showShortcuts } from './shortcuts';

const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function initPalette(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-palette]');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const options = Array.from(dialog.querySelectorAll<HTMLLIElement>('[role="option"]'));
  const empty = dialog.querySelector<HTMLElement>('[data-empty]')!;
  const status = dialog.querySelector<HTMLElement>('[data-palette-status]')!;
  let visible: HTMLLIElement[] = options;
  let active = 0;
  let returnFocus: HTMLElement | null = null;

  // Reveal JS-only affordances and show the right modifier key.
  document.querySelectorAll<HTMLElement>('[data-mod]').forEach((el) => (el.textContent = isMac ? '⌘' : 'Ctrl'));
  document.querySelectorAll<HTMLElement>('[data-palette-open], [data-palette-hint]').forEach((el) => (el.hidden = false));

  function setActive(i: number): void {
    if (visible.length === 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    active = (i + visible.length) % visible.length;
    options.forEach((o) => o.setAttribute('aria-selected', 'false'));
    const el = visible[active]!;
    el.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', el.id);
    el.scrollIntoView({ block: 'nearest' });
  }

  function filter(): void {
    const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    visible = options.filter((o) => {
      const hay = `${o.dataset.label} ${o.dataset.keywords}`;
      const match = terms.every((t) => hay.includes(t));
      o.hidden = !match;
      return match;
    });
    empty.hidden = visible.length > 0;
    status.textContent = `${visible.length} result${visible.length === 1 ? '' : 's'}`;
    setActive(0);
  }

  function open(): void {
    if (dialog!.open) return;
    returnFocus = document.activeElement as HTMLElement | null;
    input.value = '';
    filter();
    dialog!.showModal();
    input.focus();
  }

  function close(): void {
    if (dialog!.open) dialog!.close();
  }

  async function run(el: HTMLLIElement): Promise<void> {
    const { href, action } = el.dataset;
    if (action === 'toggle-theme') {
      toggleTheme();
      close();
      return;
    }
    if (action === 'shortcuts') {
      close();
      // After the menu's close handler has put focus back, so the sheet can return it there too.
      window.setTimeout(showShortcuts, 0);
      return;
    }
    if (action === 'copy-email') {
      const ok = await copyText(dialog!.dataset.email ?? '');
      close();
      announce(ok ? 'Email address copied' : 'Could not copy. The address is on the contact page.');
      return;
    }
    if (href) {
      close();
      if (el.dataset.newtab !== undefined) window.open(href, '_blank', 'noopener,noreferrer');
      else window.location.href = href;
    }
  }

  dialog.addEventListener('close', () => {
    returnFocus?.focus?.();
    returnFocus = null;
  });

  // Click on the backdrop closes the dialog.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const el = visible[active];
      if (el) void run(el);
    }
  });

  options.forEach((o) => {
    o.addEventListener('click', () => void run(o));
    o.addEventListener('pointermove', () => {
      const i = visible.indexOf(o);
      if (i !== -1 && i !== active) setActive(i);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-palette-open]').forEach((b) => b.addEventListener('click', open));

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) close();
      else open();
    }
  });
}

/** Page-level live region so feedback survives the dialog closing. */
function announce(msg: string): void {
  const region = document.querySelector<HTMLElement>('[data-global-status]');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => (region.textContent = msg), 50);
}
