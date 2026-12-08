import { isTyping } from './keys';

let openSheet: (() => void) | undefined;

/** Opens the keyboard shortcuts sheet (used by the command menu). */
export function showShortcuts(): void {
  openSheet?.();
}

export function initShortcuts(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-shortcuts]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  let returnFocus: HTMLElement | null = null;

  openSheet = () => {
    if (dialog.open) return;
    returnFocus = document.activeElement as HTMLElement | null;
    dialog.showModal();
  };

  dialog.querySelector('[data-shortcuts-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    returnFocus?.focus?.();
    returnFocus = null;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== '?' || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
    // Don't stack on top of another open dialog, such as the command menu.
    if (document.querySelector('dialog[open]')) return;
    e.preventDefault();
    openSheet!();
  });

  document.querySelectorAll<HTMLElement>('[data-shortcuts-hint]').forEach((el) => (el.hidden = false));
}
