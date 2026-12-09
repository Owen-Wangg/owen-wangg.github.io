/**
 * $COCO: a joke stock whose price only goes up when someone is nice to Coco.
 * Every pet, fetch or round of zoomies is a "trade". The history lives in
 * localStorage, so it's your own chart, not a shared one.
 */
const KEY = 'coco-stock';
const OPEN = 100;
const MAX_POINTS = 40;

export type Treat = 'pet' | 'fetch' | 'zoomies' | 'squirrel';
const GAIN: Record<Treat, number> = { pet: 1.2, fetch: 2.5, zoomies: 3, squirrel: 0.8 };

let cache: number[] | null = null;
function load(): number[] {
  if (cache) return cache;
  cache = read();
  return cache;
}
function read(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (Array.isArray(v) && v.every((n) => typeof n === 'number')) return v.length ? v : [OPEN];
  } catch {
    /* fall through */
  }
  return [OPEN];
}

export function history(): number[] {
  return load();
}

/** Record a treat: the price ticks up a little, with a bit of noise. */
export function treat(kind: Treat): void {
  const h = load();
  const last = h[h.length - 1]!;
  const next = Math.round((last + GAIN[kind] * (0.6 + Math.random() * 0.8)) * 100) / 100;
  h.push(next);
  while (h.length > MAX_POINTS) h.shift();
  try {
    localStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* storage blocked: the chart still updates for this visit */
  }
  window.dispatchEvent(new CustomEvent('coco:treat', { detail: { kind, price: next } }));
}
