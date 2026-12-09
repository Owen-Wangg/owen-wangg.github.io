/**
 * ASCII Coco, for the console greeting and for terminal mode: with the
 * Konami terminal look on, typing `cat coco` prints him.
 */
import { announce, isTyping } from './keys';
import { isRetro } from './retro';

/** Coco's pixel face (src/lib/coco-sprites.ts) in shade blocks: ▓ fur, ▒ inner ear, ░ white blaze, ═ collar. */
export const cocoAscii = `
  ▓▓                        ▓▓
  ▓▓▓▓                    ▓▓▓▓
  ▓▓▒▒▓▓                ▓▓▒▒▓▓
  ▓▓▒▒▒▒▓▓            ▓▓▒▒▒▒▓▓
  ▓▓▒▒▓▓▓▓▓▓▓▓░░░░▓▓▓▓▓▓▓▓▒▒▓▓
    ▓▓▓▓▓▓▓▓▓▓░░░░▓▓▓▓▓▓▓▓▓▓
    ▓▓▓▓  ▓▓▓▓░░░░▓▓▓▓  ▓▓▓▓
    ▓▓▓▓▓▓▓▓░░░░░░░░▓▓▓▓▓▓▓▓
      ▓▓▓▓░░░░░░░░░░░░▓▓▓▓
      ▓▓░░░░░░    ░░░░░░▓▓
        ░░░░░░    ░░░░░░
          ░░░░░░░░░░░░
        ════════════════`.slice(1);

const COMMAND = 'cat coco';

export function initCatCoco(): void {
  let typed = '';
  document.addEventListener('keydown', (e) => {
    if (!isRetro() || e.metaKey || e.ctrlKey || e.altKey || isTyping(e) || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-COMMAND.length);
    if (e.key === ' ' && COMMAND.startsWith(typed.trimStart())) e.preventDefault(); // don't scroll mid-command
    if (typed !== COMMAND) return;
    typed = '';
    document.querySelector('.retro-toast')?.remove();
    const el = document.createElement('pre');
    el.className = 'retro-toast retro-toast--art';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = `> cat coco\n${cocoAscii}\n\nCoco, corgi. Very supportive.`;
    document.body.append(el);
    announce('Coco the corgi, drawn in ASCII.');
    window.setTimeout(() => el.remove(), 5000);
  });
}
