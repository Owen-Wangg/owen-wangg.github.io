/**
 * Coco as pixel art. Every pose is a grid of characters, one per pixel; each
 * character names a colour (see PALETTE), and '.' is transparent. Frames are
 * built from a few hand-drawn parts (the front face, the side body, the back
 * view) so all poses share the same Coco. Colours come from CSS custom
 * properties, so the sprites follow light, dark and terminal mode.
 */

export type Grid = string[][];

/** Pixel character → CSS custom property. */
const PALETTE: Record<string, string> = {
  o: '--coco-fur',
  d: '--coco-fur-dark',
  w: '--coco-cream',
  v: '--coco-cream-dark',
  p: '--coco-inner',
  k: '--coco-nose',
  b: '--coco-collar',
  t: '--coco-tongue',
  y: '--coco-ball',
  h: '--coco-heart',
  z: '--text',
  q: '--muted',
  c: '--accent',
  r: '--squirrel',
  R: '--squirrel-dark',
  n: '--squirrel-belly',
};

// ---------- grid helpers ----------
const blank = (w: number, h: number): Grid => Array.from({ length: h }, () => Array<string>(w).fill('.'));
const fromRows = (rows: string[]): Grid => rows.map((r) => [...r]);
export const clone = (g: Grid): Grid => g.map((r) => [...r]);
function stamp(g: Grid, s: Grid, x0: number, y0: number): Grid {
  s.forEach((row, y) =>
    row.forEach((c, x) => {
      const gy = g[y + y0];
      if (c !== '.' && gy && x + x0 >= 0 && x + x0 < gy.length) gy[x + x0] = c;
    }),
  );
  return g;
}
function set(g: Grid, pts: [number, number][], c: string): Grid {
  for (const [x, y] of pts) {
    const row = g[y];
    if (row && x >= 0 && x < row.length) row[x] = c;
  }
  return g;
}
const mirrorRows = (half: string[]) => half.map((l) => l + [...l].reverse().join(''));

// ---------- front: face and sitting body ----------
const FACE = [
  '.o............o.',
  '.oo..........oo.',
  '.opo........opo.',
  '.oppo......oppo.',
  '.opoooowwoooopo.',
  '..ooooowwooooo..',
  '..ookoowwookoo..',
  '..oooowwwwoooo..',
  '...oowwwwwwoo...',
  '...owwwkkwwwo...',
  '....wwwkkwww....',
  '.....wwwwww.....',
  '....bbbbbbbb....',
];
const SIT_BODY = [
  '...owwwwwwwwo...',
  '..oowwwwwwwwoo..',
  '..oowwwwwwwwoo..',
  '.ooowwwwwwwwooo.',
  '.dooowwwwwwoood.',
  'ddoo.ww..ww.oodd',
  'ddoo.ww..ww.oodd',
  'dddo.ww..ww.oddd',
  '.dd.www..www.dd.',
];
const EYES: [number, number][] = [
  [4, 6],
  [11, 6],
];
/** Blue party hat, like his real one, sitting between the ears. */
const HAT: [number, number, string][] = [
  [7, -5, 'w'], [8, -5, 'w'],
  [7, -4, 'b'], [8, -4, 'b'],
  [6, -3, 'b'], [7, -3, 'w'], [8, -3, 'b'], [9, -3, 'b'],
  [6, -2, 'b'], [7, -2, 'b'], [8, -2, 'w'], [9, -2, 'b'],
  [5, -1, 'w'], [6, -1, 'w'], [7, -1, 'w'], [8, -1, 'w'], [9, -1, 'w'], [10, -1, 'w'],
];

export interface FrontOpts {
  blink?: boolean;
  tongue?: boolean;
  happy?: boolean;
  twitch?: boolean;
  hat?: boolean;
}
/** Front-facing sitting Coco, 16×22 (16×27 with the party hat). */
export function front({ blink, tongue, happy, twitch, hat }: FrontOpts = {}): Grid {
  let g = fromRows([...FACE, ...SIT_BODY]);
  if (blink || happy) set(g, EYES, 'o');
  if (happy) {
    set(g, [[3, 6], [5, 6], [10, 6], [12, 6]], 'k');
    set(g, [[4, 5], [11, 5]], 'k');
  }
  if (tongue) set(g, [[7, 11], [8, 11], [7, 12], [8, 12]], 't');
  if (twitch) {
    set(g, [[14, 0], [13, 1], [14, 1]], '.');
    set(g, [[15, 2], [15, 3]], 'o');
  }
  if (hat) {
    const out = blank(16, g.length + 5);
    stamp(out, g, 0, 5);
    for (const [x, y, c] of HAT) set(out, [[x, y + 5]], c);
    g = out;
  }
  return g;
}

// ---------- side: facing right, 24 wide ----------
const EARS_UP = ['................o...o...', '...............oo..oo...', '...............opo.opo..'];
const EARS_BACK = ['........................', '........................', '...........oooo.ooo.....'];
const SIDE_BODY = [
  '..............oooooooow.',
  '..............oookoowwwk',
  '.oo..........oooooowwwwk',
  '..oooooooooooooooowwww..',
  '.oooooooooooooooowwww...',
  '.oooooooooooooooowww....',
  '.oooooooooooooooowww....',
  '.ooooooooooooooooww.....',
  '..ooowwwwwwwwwooww......',
];
/** Side-view collar: a thin curved line from the back of the neck to the throat. [row, col] */
const COLLAR: [number, number][] = [[5, 13], [5, 14], [6, 15], [7, 15], [8, 16], [9, 17], [10, 18]];
function sideRows(ears: 'up' | 'back' = 'up'): Grid {
  const g = fromRows([...(ears === 'up' ? EARS_UP : EARS_BACK), ...SIDE_BODY]);
  return set(g, COLLAR.map(([r, c]) => [c, r]), 'b');
}

type LegKey = 'bf' | 'bn' | 'ff' | 'fn';
type LegPose = Partial<Record<LegKey, [number, number]>>;
const LEG_COL: Record<LegKey, [string, string]> = { bf: ['d', 'v'], bn: ['o', 'w'], ff: ['v', 'v'], fn: ['w', 'w'] };
const LEG_X: Record<LegKey, number> = { bf: 5, bn: 2, ff: 11, fn: 14 };
function legs(g: Grid, pose: LegPose, y0: number): void {
  for (const k of ['bf', 'ff', 'bn', 'fn'] as LegKey[]) {
    const [u, l] = pose[k] ?? [0, 0];
    const x = LEG_X[k];
    const [c, paw] = LEG_COL[k];
    set(g, [[x, y0], [x + 1, y0], [x + u, y0 + 1], [x + u + 1, y0 + 1], [x + l, y0 + 2], [x + l + 1, y0 + 2]], c);
    set(g, [[x + l, y0 + 3], [x + l + 1, y0 + 3]], paw);
  }
}
interface SideOpts {
  ears?: 'up' | 'back';
  legPose?: LegPose;
  tongue?: boolean;
  ball?: boolean;
  dy?: number;
}
/** Side-view Coco on a 28×18 canvas, feet on the bottom row. */
function side({ ears = 'up', legPose = {}, tongue, ball, dy = 1 }: SideOpts = {}): Grid {
  const g = blank(28, 18);
  const dx = 2;
  stamp(g, sideRows(ears), dx, dy - 1);
  legs(g, legPose, dy + 11);
  if (tongue) set(g, [[dx + 21, dy + 6], [dx + 21, dy + 7], [dx + 20, dy + 7]], 't');
  if (ball) set(g, [[dx + 22, dy + 5], [dx + 23, dy + 5], [dx + 24, dy + 5], [dx + 22, dy + 6], [dx + 23, dy + 6], [dx + 24, dy + 6], [dx + 23, dy + 4], [dx + 23, dy + 7]], 'y');
  return g;
}

const WALK: LegPose[] = [
  { bn: [0, 1], bf: [0, -1], fn: [0, -1], ff: [0, 1] },
  {},
  { bn: [0, -1], bf: [0, 1], fn: [0, 1], ff: [0, -1] },
  {},
];
const GALLOP: { pose: LegPose; dy: number }[] = [
  { pose: { bn: [-1, -2], bf: [-1, -3], fn: [1, 2], ff: [1, 3] }, dy: 1 },
  { pose: { bn: [1, 1], bf: [1, 2], fn: [-1, -1], ff: [-1, -2] }, dy: 2 },
];

function sleepFrame(breathIn: boolean, zs: number): Grid {
  const g = blank(30, 20);
  const body = sideRows();
  const lying = blank(24, 15);
  // the head (from column 13 on) rests two pixels lower
  body.forEach((row, y) =>
    row.forEach((c, x) => {
      const yy = x >= 13 ? y + 2 : y;
      const line = lying[yy];
      if (c !== '.' && line) line[x] = c;
    }),
  );
  set(lying, [[17, 6]], 'd'); // eye shut
  if (!breathIn) for (let x = 2; x <= 12; x++) if (lying[6]![x] === 'o') lying[6]![x] = '.';
  stamp(g, lying, 2, 4);
  for (let x = 3; x <= 17; x++) set(g, [[x, 16], [x, 17]], 'o');
  set(g, [[18, 17], [19, 17], [20, 17], [21, 17], [22, 17], [18, 16], [19, 16], [20, 16]], 'w');
  set(g, [[3, 17], [4, 17]], 'w');
  const Z: [number, number][] = [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]];
  ([[24, 3], [26, 0]] as [number, number][]).slice(0, zs).forEach(([zx, zy]) => set(g, Z.map(([a, b]) => [zx + a, zy + b]), 'z'));
  return g;
}

function splootFrame(nub: boolean): Grid {
  const g = blank(32, 13);
  stamp(g, sideRows(), 5, 0);
  for (let x = 1; x <= 6; x++) set(g, [[x, 11], [x, 12]], 'o');
  set(g, [[0, 11], [0, 12]], 'w');
  for (let x = 7; x <= 22; x++) set(g, [[x, 12]], 'o');
  set(g, [[21, 11], [22, 11], [23, 11], [24, 11], [21, 12], [22, 12], [23, 12], [24, 12], [25, 12]], 'w');
  if (nub) {
    set(g, [[6, 5], [7, 5]], '.');
    set(g, [[6, 4], [7, 4]], 'o');
  }
  return g;
}

const BUTT = mirrorRows([
  '..o.....', '..oo....', '..ooo...', '...ooooo', '...ooooo', '....oooo', '...bbbbb', '..oooooo', '.ooooooo',
  'oooooooo', 'oooooooo', 'oooooooo', 'wwoooooo', 'wwwwoooo', '.wwwwwww', '...ww...', '...ww...',
]);
function buttFrame(shift: number): Grid {
  const g = blank(18, 18);
  fromRows(BUTT).forEach((row, y) =>
    row.forEach((c, x) => {
      if (c !== '.') g[y]![x + 1 + (y >= 7 && y <= 14 ? shift : 0)] = c;
    }),
  );
  const nx = 8 - shift; // the nub wags the other way
  set(g, [[nx, 8], [nx + 1, 8], [nx, 9], [nx + 1, 9]], 'd');
  set(g, [[nx, 10], [nx + 1, 10]], 'o');
  return g;
}

function pettedFrame(i: number, hat: boolean): Grid {
  const top = hat ? 5 : 0;
  const g = blank(22, 28 + top);
  stamp(g, front({ happy: true, tongue: true, hat }), 3, 6);
  const H: [number, number][] = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
  ([[2, 4 - i], [17, 3 - ((i + 2) % 4)]] as [number, number][]).forEach(([hx, hy]) => {
    if (hy >= 0) set(g, H.map(([a, b]) => [hx + a, hy + b]), 'h');
  });
  return g;
}

export interface Anim {
  frames: Grid[];
  ms: number;
}
export function anims(hat = false) {
  const sit = (o: FrontOpts = {}) => front({ ...o, hat });
  return {
    idle: { frames: [sit(), sit(), sit(), sit({ blink: true }), sit(), sit({ twitch: true }), sit(), sit({ tongue: true }), sit({ tongue: true })], ms: 260 },
    walk: { frames: WALK.map((legPose, i) => side({ legPose, dy: i % 2 ? 1 : 2 })), ms: 140 },
    run: { frames: GALLOP.map(({ pose, dy }) => side({ ears: 'back', legPose: pose, tongue: true, dy })), ms: 100 },
    fetch: { frames: GALLOP.map(({ pose, dy }) => side({ ears: 'back', legPose: pose, ball: true, dy })), ms: 100 },
    stand: { frames: [side(), side({ tongue: true })], ms: 600 },
    standBall: { frames: [side({ ball: true })], ms: 1000 },
    petted: { frames: [0, 1, 2, 3].map((i) => pettedFrame(i, hat)), ms: 220 },
    sleep: { frames: [sleepFrame(true, 0), sleepFrame(false, 1), sleepFrame(true, 2), sleepFrame(false, 2)], ms: 520 },
    sploot: { frames: [splootFrame(false), splootFrame(true)], ms: 300 },
    butt: { frames: [buttFrame(-1), buttFrame(0), buttFrame(1), buttFrame(0)], ms: 120 },
  } satisfies Record<string, Anim>;
}
export type AnimName = keyof ReturnType<typeof anims>;

/** The front face only (the head of the snake in the game, the ASCII art). */
export const faceGrid = (): Grid => fromRows(FACE.slice(0, 12));

/** A brown squirrel for the game, sitting up, facing right; `wag` flicks the tail. */
const SQUIRREL = [
  '.RRRR..........',
  'RrrrrR.........',
  'RrrrrrR........',
  'RrrrrrR...RR...',
  'RrrrrR...RrrR..',
  '.RrrrR..RrrrrR.',
  '.RrrrR.RrrrkrrR',
  '.RrrrrRRrrrrRR.',
  '..RrrrRrrnnR...',
  '..RrrrRrnnnR...',
  '...RrrRrnnnrR..',
  '...RrrrRrnnrR..',
  '....RRRrrrrR...',
  '......RR.RR....',
];
const SQUIRREL_WAG = ['..RRRR.........', '.RrrrrR........', 'RrrrrrR........', 'RrrrrR....RR...', 'RrrrR....RrrR..', ...SQUIRREL.slice(5)];
export const squirrelGrid = (wag: boolean): Grid => fromRows(wag ? SQUIRREL_WAG : SQUIRREL);

/** A tennis ball, 4×4. */
export const ballGrid = (): Grid => fromRows(['.yy.', 'yyyy', 'yyyy', '.yy.']);

// ---------- drawing ----------
let colorCache: Record<string, string> | null = null;
let probe: HTMLElement | null = null;
export function colors(): Record<string, string> {
  if (colorCache) return colorCache;
  if (!probe) {
    probe = document.createElement('span');
    probe.hidden = true;
    document.body.append(probe);
    // Theme, retro mode and color-scheme changes all touch <html> attributes.
    new MutationObserver(() => (colorCache = null)).observe(document.documentElement, { attributes: true });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => (colorCache = null));
  }
  const out: Record<string, string> = {};
  for (const [ch, v] of Object.entries(PALETTE)) {
    probe.style.color = `var(${v})`;
    out[ch] = getComputedStyle(probe).color;
  }
  probe.style.color = 'var(--coco-outline)';
  out['outline'] = getComputedStyle(probe).color;
  return (colorCache = out);
}

export interface DrawOpts {
  scale: number;
  flip?: boolean;
  outline?: boolean;
  /** Pixel offset inside the canvas, in sprite pixels. */
  x?: number;
  y?: number;
}
/** Draw a grid onto a 2D context at an integer scale. */
export function drawGrid(ctx: CanvasRenderingContext2D, g: Grid, { scale, flip = false, outline = true, x = 0, y = 0 }: DrawOpts): void {
  const c = colors();
  const h = g.length;
  const w = g[0]!.length;
  const at = (gx: number, gy: number) => (gy >= 0 && gy < h && gx >= 0 && gx < w ? g[gy]![gx]! : '.');
  const px = (gx: number) => (flip ? w - 1 - gx : gx);
  const solid = (gx: number, gy: number) => {
    const ch = at(gx, gy);
    return ch !== '.' && ch !== 'z' && ch !== 'h';
  };
  if (outline && c['outline'] !== 'rgba(0, 0, 0, 0)') {
    ctx.fillStyle = c['outline']!;
    for (let gy = -1; gy <= h; gy++)
      for (let gx = -1; gx <= w; gx++)
        if (!solid(gx, gy) && at(gx, gy) === '.' && (solid(gx - 1, gy) || solid(gx + 1, gy) || solid(gx, gy - 1) || solid(gx, gy + 1)))
          ctx.fillRect((x + px(gx)) * scale, (y + gy) * scale, scale, scale);
  }
  for (let gy = 0; gy < h; gy++)
    for (let gx = 0; gx < w; gx++) {
      const ch = g[gy]![gx]!;
      if (ch === '.') continue;
      ctx.fillStyle = c[ch] ?? c['o']!;
      ctx.fillRect((x + px(gx)) * scale, (y + gy) * scale, scale, scale);
    }
}

/** Size a canvas for a grid (plus a 1px outline margin) at a given scale, DPR-aware. */
export function fitCanvas(canvas: HTMLCanvasElement, cols: number, rows: number, scale: number): CanvasRenderingContext2D {
  const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
  canvas.width = cols * scale * dpr;
  canvas.height = rows * scale * dpr;
  canvas.style.width = `${cols * scale}px`;
  canvas.style.height = `${rows * scale}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}


/**
 * A grid as an SVG string, one rect per run of same-coloured pixels. Used at
 * build time so Coco shows before (and without) JavaScript.
 */
export function gridToSvg(g: Grid, label: string): string {
  const h = g.length;
  const w = g[0]!.length;
  const solid = (x: number, y: number) => {
    const ch = g[y]?.[x];
    return ch !== undefined && ch !== '.' && ch !== 'z' && ch !== 'h';
  };
  let rects = '';
  // 1px outline (transparent in dark mode), drawn first so fur sits on top.
  for (let y = -1; y <= h; y++)
    for (let x = -1; x <= w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)))
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="var(--coco-outline)"/>`;
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const ch = g[y]![x]!;
      let run = 1;
      while (x + run < w && g[y]![x + run] === ch) run++;
      if (ch !== '.') rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="var(${PALETTE[ch] ?? '--coco-fur'})"/>`;
      x += run;
    }
  }
  return `<svg viewBox="-1 -1 ${w + 2} ${h + 2}" role="img" aria-label="${label}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}
