/** A greeting for anyone who opens the browser console. */
import { site } from '../site';
import { cocoAscii } from './coco-ascii';

const art = [
  '  ___                       __      __',
  ' / _ \\ __ __ __ ___  _ _    \\ \\    / / __ _  _ _   __ _',
  "| (_) |\\ V  V // -_)| ' \\    \\ \\/\\/ / / _` || ' \\ / _` |",
  ' \\___/  \\_/\\_/ \\___||_||_|    \\_/\\_/  \\__,_||_||_|\\__, |',
  '                                                  |___/',
].join('\n');

export function sayHello(): void {
  const mono = 'font-family: ui-monospace, Menlo, Consolas, monospace;';
  console.log(`%c${art}`, `${mono} color: #d9824f; font-weight: bold;`);
  console.log(
    [
      "%cHi, thanks for looking under the hood.",
      '',
      `Email   ${site.email}`,
      `Source  https://github.com/owen-wangg/owen-wangg.github.io`,
      `Resume  ${new URL(site.resume, location.origin).href}`,
      '',
      'Press ? on the page for keyboard shortcuts. There is also a secret code.',
    ].join('\n'),
    `${mono} line-height: 1.6;`,
  );
  // Coco only says hi on the About page, where he lives.
  if (/^\/about\/?$/.test(location.pathname))
    console.log(`%c${cocoAscii}\n\n%cCoco says hi. In terminal mode, type: cat coco`, `${mono} color: #d9824f;`, `${mono} line-height: 1.6;`);
}
