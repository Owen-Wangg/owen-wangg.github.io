/**
 * The swimmer in the About page's scroll bar, in pixel art: the four strokes
 * and the turns between them. Every frame is a 26×12 grid of colour
 * characters ('.' is clear), drawn facing right; the water surface is row 8.
 * Turn frames put the wall at the right edge, so they can be mirrored for the
 * wall at the top of the page.
 *
 * Strokes go in medley order, changing at each wall:
 *   butterfly → backstroke   two-hand touch, open turn, push off on the back
 *   backstroke → breaststroke crossover: touch on the back, roll over, flip
 *   breaststroke → freestyle  two-hand touch, open turn
 *   freestyle → butterfly     flip turn
 */
export type Grid = string[];
export type Stroke = 'fly' | 'back' | 'breast' | 'free';
export const MEDLEY: Stroke[] = ['fly', 'back', 'breast', 'free'];

export const W = 26;
export const H = 12;
const SURF = 8;

type Pt = [number, number];
type Cells = string[][];

const blank = (): Cells => Array.from({ length: H }, () => Array<string>(W).fill('.'));
const put = (g: Cells, x: number, y: number, c: string) => {
  const row = g[y];
  if (row && x >= 0 && x < W) row[x] = c;
};
/** A 2px-thick limb from a to b; skin under the surface shows through the water. */
function limb(g: Cells, [ax, ay]: Pt, [bx, by]: Pt, c = 's') {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
  const flat = Math.abs(bx - ax) >= Math.abs(by - ay);
  const col = (y: number) => (y >= SURF && c === 's' ? 'S' : c);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(ax + ((bx - ax) * k) / n);
    const y = Math.round(ay + ((by - ay) * k) / n);
    put(g, x, y, col(y));
    if (flat) put(g, x, y + 1, col(y + 1));
    else put(g, x + 1, y, col(y));
  }
}
const path = (g: Cells, pts: Pt[], c = 's') => pts.slice(1).forEach((p, i) => limb(g, pts[i]!, p, c));
/** Head facing right, face down-forward: cap, goggles, face. Top-left at x,y. */
function headFwd(g: Cells, x: number, y: number) {
  for (const [a, b] of [[1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2]] as Pt[]) put(g, x + a, y + b, 'c');
  put(g, x + 3, y + 2, 'g');
  put(g, x + 4, y + 2, 'l');
  for (const a of [1, 2, 3, 4]) put(g, x + a, y + 3, y + 3 >= SURF ? 'S' : 's');
}
/** Head lying back (backstroke): face up, crown pointing right. */
function headUp(g: Cells, x: number, y: number) {
  for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]] as Pt[]) put(g, x + a, y + b, y + b >= SURF ? 'S' : 's');
  put(g, x + 1, y, 'g');
  put(g, x + 2, y, 'l');
  for (const [a, b] of [[3, 0], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [4, 2], [2, 3], [3, 3]] as Pt[]) put(g, x + a, y + b, 'c');
}
/** Surface waves that roll a pixel each frame. */
function water(g: Cells, i: number) {
  for (let x = 0; x < W; x++) {
    const crest = (x + i) % 5 === 0;
    if (g[SURF]![x] === '.' || crest) g[SURF]![x] = crest ? 'f' : 'w';
    if ((x + i) % 5 < 2 && g[SURF + 1]![x] === '.') g[SURF + 1]![x] = 'w';
  }
}
const splash = (g: Cells, pts: Pt[]) => pts.forEach(([x, y]) => put(g, x, y, 'f'));
/** The wall: a lane-end strip at the right edge. */
function wall(g: Cells) {
  for (let y = 2; y < H; y++) put(g, W - 1, y, 'q');
}
const done = (g: Cells): Grid => g.map((r) => r.join(''));
export const mirror = (f: Grid): Grid => f.map((r) => [...r].reverse().join(''));

// ---------- strokes ----------
function freestyle(): Grid[] {
  const hands: Pt[] = [[9, 6], [8, 3], [12, 1], [17, 1], [22, 4], [23, 9], [17, 10]];
  return hands.map((hand, i) => {
    const g = blank();
    limb(g, [16, 10], [10, 10]);
    path(g, [[7, 8], [3, 8], [0, i % 2 ? 7 : 9]]);
    limb(g, [7, 7], [16, 7], 'k');
    headFwd(g, 17, 4);
    limb(g, [16, 6], hand);
    water(g, i);
    splash(g, i % 2 ? [[1, 6], [0, 5]] : [[2, 6], [1, 7]]);
    return done(g);
  });
}
function backstroke(): Grid[] {
  const hands: Pt[] = [[9, 7], [11, 2], [15, 0], [19, 1], [23, 5], [22, 10], [14, 10]];
  return hands.map((hand, i) => {
    const g = blank();
    limb(g, [15, 9], i < 3 ? [21, 10] : [10, 9]);
    path(g, [[6, 7], [2, 7], [0, i % 2 ? 6 : 7]]);
    limb(g, [6, 6], [15, 6], 'k');
    headUp(g, 16, 5);
    limb(g, [15, 6], hand);
    water(g, i);
    splash(g, i % 2 ? [[0, 5], [1, 4]] : [[1, 5]]);
    return done(g);
  });
}
function breaststroke(): Grid[] {
  const F: { head: Pt; sh: Pt; arm: [Pt, Pt]; legs: Pt[]; kick?: boolean }[] = [
    { head: [18, 6], sh: [17, 8], arm: [[17, 9], [24, 9]], legs: [[7, 9], [3, 9], [0, 9]] },
    { head: [18, 5], sh: [17, 8], arm: [[17, 9], [21, 11]], legs: [[7, 9], [3, 9], [0, 9]] },
    { head: [18, 3], sh: [16, 6], arm: [[17, 7], [19, 9]], legs: [[7, 9], [4, 9], [1, 9]] },
    { head: [18, 4], sh: [16, 7], arm: [[17, 7], [21, 7]], legs: [[7, 9], [5, 6], [3, 8]] },
    { head: [18, 5], sh: [17, 7], arm: [[17, 7], [24, 7]], legs: [[7, 9], [3, 10], [0, 9]], kick: true },
    { head: [18, 6], sh: [17, 8], arm: [[17, 9], [24, 9]], legs: [[7, 9], [3, 9], [0, 9]] },
  ];
  return F.map((f, i) => {
    const g = blank();
    path(g, f.legs);
    limb(g, [7, 8], f.sh, 'k');
    headFwd(g, ...f.head);
    limb(g, ...f.arm);
    water(g, i);
    if (f.kick) splash(g, [[0, 7], [1, 6], [2, 7]]);
    if (i === 2) splash(g, [[23, 7], [24, 8]]);
    return done(g);
  });
}
function butterfly(): Grid[] {
  const F: { lift: number; hand: Pt; feet: Pt[] }[] = [
    { lift: 0, hand: [10, 8], feet: [[7, 8], [3, 7], [0, 6]] },
    { lift: 1, hand: [9, 3], feet: [[7, 8], [3, 9], [1, 10]] },
    { lift: 2, hand: [13, 0], feet: [[7, 8], [3, 8], [0, 8]] },
    { lift: 2, hand: [19, 0], feet: [[7, 8], [3, 7], [0, 6]] },
    { lift: 1, hand: [24, 5], feet: [[7, 8], [3, 9], [1, 10]] },
    { lift: 0, hand: [21, 10], feet: [[7, 8], [3, 8], [0, 8]] },
  ];
  return F.map((f, i) => {
    const g = blank();
    path(g, f.feet);
    limb(g, [7, 8], [16, 7 - f.lift], 'k');
    headFwd(g, 17, 4 - f.lift);
    const sh: Pt = [16, 6 - f.lift];
    limb(g, [sh[0] - 1, sh[1] + 1], [f.hand[0] - 1, f.hand[1] + 1], 'S'); // far arm
    limb(g, sh, f.hand);
    water(g, i);
    if (f.lift === 2) splash(g, [[13, 7], [20, 7], [21, 6]]);
    if (i % 3 === 0) splash(g, [[0, 5], [1, 6]]);
    return done(g);
  });
}

// ---------- turns (arrive facing right at the wall on the right) ----------
/** Two hands on the wall, then knees in and head up for a breath. */
function openIn(): Grid[] {
  const f1 = blank();
  path(f1, [[8, 9], [4, 9], [1, 9]]);
  limb(f1, [8, 8], [18, 8], 'k');
  headFwd(f1, 19, 5);
  limb(f1, [19, 8], [24, 7]);
  const f2 = blank();
  path(f2, [[15, 9], [19, 10], [16, 11]]);
  limb(f2, [15, 9], [19, 6], 'k');
  headFwd(f2, 19, 2);
  limb(f2, [20, 6], [24, 6]);
  const f3 = blank();
  path(f3, [[17, 9], [21, 10], [23, 10]]);
  limb(f3, [17, 9], [19, 6], 'k');
  headFwd(f3, 18, 2);
  limb(f3, [19, 6], [24, 6]);
  limb(f3, [18, 5], [14, 1]); // one arm goes back over the head
  return [f1, f2, f3].map((g, i) => (water(g, i), wall(g), splash(g, i === 1 ? [[23, 7], [18, 6]] : []), done(g)));
}
/** Somersault: head down, hips up, legs over to the wall. */
function flipIn(): Grid[] {
  const f1 = blank();
  path(f1, [[9, 7], [5, 7], [2, 7]]);
  limb(f1, [9, 7], [18, 8], 'k');
  headFwd(f1, 19, 6);
  limb(f1, [19, 9], [23, 10]);
  const f2 = blank();
  path(f2, [[15, 7], [12, 4], [9, 3]]);
  limb(f2, [15, 7], [19, 9], 'k');
  headFwd(f2, 19, 8);
  splash(f2, [[8, 2], [10, 1], [13, 6]]);
  const f3 = blank();
  path(f3, [[19, 8], [21, 4], [24, 5]]);
  limb(f3, [16, 10], [19, 8], 'k');
  headFwd(f3, 15, 8);
  splash(f3, [[22, 3], [20, 6]]);
  return [f1, f2, f3].map((g, i) => (water(g, i), wall(g), done(g)));
}
/** Backstroke finish: one hand reaches back to the wall, then rolls over. */
function crossIn(): Grid[] {
  const f1 = blank();
  path(f1, [[6, 7], [2, 7], [0, 7]]);
  limb(f1, [6, 6], [15, 6], 'k');
  headUp(f1, 16, 5);
  limb(f1, [16, 6], [24, 6]);
  const g1 = done((water(f1, 0), wall(f1), f1));
  const [, flip2, flip3] = flipIn();
  return [g1, flip2!, flip3!];
}
/**
 * Push-off frames, drawn facing right with the wall on the left, then
 * mirrored so they leave the right-hand wall heading left.
 */
function pushOff(onBack: boolean): Grid[] {
  const frames = [0, 2, 4].map((dx, i) => {
    const g = blank();
    const y = 10;
    limb(g, [1 + dx, y], [8 + dx, y]); // legs, feet on the wall at first
    limb(g, [8 + dx, y - 1], [16 + dx, y - 1], 'k');
    if (onBack) headUp(g, 17 + dx, y - 3);
    else headFwd(g, 17 + dx, y - 3);
    limb(g, [18 + dx, y - 2], [24 + Math.min(dx, 1), y - 2]); // arms in streamline
    water(g, i);
    for (let yy = 2; yy < H; yy++) put(g, 0, yy, 'q');
    return done(g);
  });
  return frames.map(mirror);
}

export function strokeFrames(): Record<Stroke, { frames: Grid[]; ms: number }> {
  return {
    fly: { frames: butterfly(), ms: 150 },
    back: { frames: backstroke(), ms: 150 },
    breast: { frames: breaststroke(), ms: 190 },
    free: { frames: freestyle(), ms: 130 },
  };
}

/** The turn played at the wall when `from` hands over to the next stroke. */
export function turnFrames(from: Stroke): Grid[] {
  switch (from) {
    case 'fly':
      return [...openIn(), ...pushOff(true)];
    case 'back':
      return [...crossIn(), ...pushOff(false)];
    case 'breast':
      return [...openIn(), ...pushOff(false)];
    case 'free':
      return [...flipIn(), ...pushOff(true)];
  }
}

export const nextStroke = (s: Stroke): Stroke => MEDLEY[(MEDLEY.indexOf(s) + 1) % MEDLEY.length]!;
