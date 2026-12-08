// Checks WCAG contrast of the design tokens in src/styles/global.css (both themes).
// Usage: npm run contrast
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');

function parseOklch(s) {
  const m = s.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  if (!m) throw new Error(`Cannot parse ${s}`);
  return m.slice(1, 4).map(Number);
}

function oklchToSrgb([L, C, h]) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const [l, m, s] = [l_ ** 3, m_ ** 3, s_ ** 3];
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
  return lin;
}

const luminance = (lin) => 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
const ratio = (x, y) => {
  const [a, b] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (a + 0.05) / (b + 0.05);
};
const hex = (lin) =>
  '#' +
  lin
    .map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
    .map((v) => Math.round(v * 255).toString(16).padStart(2, '0'))
    .join('');

function token(name) {
  const m = css.match(new RegExp(`--${name}:\\s*light-dark\\((oklch\\([^)]*\\)),\\s*(oklch\\([^)]*\\))\\)`));
  if (!m) throw new Error(`Token --${name} not found`);
  return { light: oklchToSrgb(parseOklch(m[1])), dark: oklchToSrgb(parseOklch(m[2])) };
}

const checks = [
  ['text', 'bg', 7],
  ['text', 'surface', 7],
  ['muted', 'bg', 4.5],
  ['muted', 'surface', 4.5],
  ['accent', 'bg', 4.5],
  ['accent', 'surface', 3],
];

let failed = false;
for (const theme of ['light', 'dark']) {
  console.log(`\n${theme}`);
  for (const [fg, bgName, min] of checks) {
    const r = ratio(token(fg)[theme], token(bgName)[theme]);
    const ok = r >= min;
    if (!ok) failed = true;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${fg.padEnd(7)} on ${bgName.padEnd(8)} ${r.toFixed(2)}:1 (min ${min})`);
  }
}
console.log('\nlight hex:', Object.fromEntries(['bg', 'surface', 'line', 'text', 'muted', 'accent'].map((n) => [n, hex(token(n).light)])));
console.log('dark hex: ', Object.fromEntries(['bg', 'surface', 'line', 'text', 'muted', 'accent'].map((n) => [n, hex(token(n).dark)])));
process.exit(failed ? 1 : 0);
