/** Copy text to the clipboard. Resolves false when unavailable or denied. */
export async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText || !window.isSecureContext) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
