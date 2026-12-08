/** True when a key press belongs to a text field, so site shortcuts should ignore it. */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
}

/** Page-level live region so feedback is read out even when focus moves. */
export function announce(msg: string): void {
  const region = document.querySelector<HTMLElement>('[data-global-status]');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => (region.textContent = msg), 50);
}
