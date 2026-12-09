/**
 * The cozy room on the About page, drawn as pixel art on a 192×112 canvas.
 * Only the room itself is drawn here; the things that move (Coco and the two
 * balls) are separate elements on top, and the clickable spots are buttons
 * positioned from `SPOTS`. Coordinates are room pixels throughout.
 */

export const ROOM_W = 192;
export const ROOM_H = 112;

export type TimeOfDay = 'day' | 'sunset' | 'night';
export type Weather = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow';

export interface RoomState {
  time: TimeOfDay;
  weather: Weather;
  /** Late at night: the room is dark apart from the lamp and the screens. */
  lightsOut: boolean;
  /** Vancouver time, for the wall clock. */
  hours: number;
  minutes: number;
  /** Seconds since the page loaded; moves the rain and snow. */
  t: number;
  /** Terminal mode: everything in green phosphor. */
  retro: boolean;
}

/** Clickable things: each one's exact pixel bounds (x, y, w, h) in the art below. */
export const SPOTS = {
  window: [14, 12, 48, 36],
  map: [73, 17, 28, 11],
  clock: [121, 13, 11, 11],
  whiteboard: [145, 13, 38, 23],
  ds: [84, 40, 7, 6],
  ipad: [92, 36, 7, 10],
  photo: [107, 37, 8, 9],
  laptop: [18, 54, 28, 16],
  globe: [46, 59, 9, 11],
  ps4: [135, 84, 17, 3],
  kinect: [148, 52, 14, 2],
  boardgames: [159, 81, 15, 7],
  plant: [171, 66, 7, 10],
  dumbbell: [138, 102, 12, 5],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** Coco's bed: he lies on the cushion at `rest`, and walks on the floor at `floor`. */
export const BED = { x: 92, y: 99, rest: 97, floor: 103, centre: 110 };
export const TENNIS_BALL = { x: 133, y: 104 };
export const FETCH_TO = { x: 178, y: 105 };
export const SOCCER_BALL = { x: 74, y: 105 };

/** The dumbbell's pixels (x, y, w, h). It's nearer the front than the balls and Coco, so room.ts copies these on top of them. */
const DUMBBELL_RECTS = [
  [138, 102, 3, 5],
  [147, 102, 3, 5],
  [141, 104, 6, 1],
  [139, 103, 1, 3],
  [148, 103, 1, 3],
] as const;
export const DUMBBELL_BOX = { x: 138, y: 102, w: 12, h: 5 };
export const isDumbbell = (x: number, y: number): boolean => DUMBBELL_RECTS.some(([rx, ry, rw, rh]) => x >= rx && x < rx + rw && y >= ry && y < ry + rh);

const FY = 82; // where the wall meets the floor
const BASE = 90; // where furniture against the wall stands

const PAL = {
  wall: '#5b4a5e',
  wall2: '#544457',
  trim: '#3d2f3f',
  floor: '#6b4a36',
  floor2: '#5e412f',
  wood: '#9a6a44',
  wood2: '#6e4a2f',
  rug: '#a8554a',
  rug2: '#c4795f',
  light: '#ffcf8a',
};
const C = {
  white: '#f2efe8',
  black: '#16151a',
  grey: '#7d7a80',
  dgrey: '#3b3a40',
  lgrey: '#b9b6bc',
  red: '#d4483e',
  blue: '#3d7fd6',
  lblue: '#8cc8f0',
  green: '#57b85a',
  gold: '#f2c24b',
  gold2: '#c99628',
  fur: '#d9853f',
  cream: '#f6eee0',
  pink: '#e5a3a0',
  ocean: '#2c4f7c',
  land: '#7fbf6a',
  code: '#9be38f',
  ubc: '#22396b',
};

/** Stars, scattered by hand across the top half of the window. */
const STARS = [[3, 2], [9, 6], [14, 3], [6, 10], [24, 2], [28, 8], [33, 4], [12, 12], [21, 9], [36, 11], [17, 6], [31, 13]] as const;

const SKY: Record<TimeOfDay, [string, string]> = {
  day: ['#6fb3e6', '#cdeafa'],
  sunset: ['#4b3a78', '#ff9a62'],
  night: ['#1d2a4a', '#4a4f7a'],
};

type Ctx = CanvasRenderingContext2D;

export function drawRoom(g: Ctx, s: RoomState): void {
  const R = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const P = (x: number, y: number, c: string) => R(x, y, 1, 1, c);
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) P(cx + x, cy + y, c);
  };
  const glow = (cx: number, cy: number, r: number, color: string, a: number) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, color + Math.round(a * 255).toString(16).padStart(2, '0'));
    gr.addColorStop(1, color + '00');
    g.fillStyle = gr;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  };
  const shade = (x: number, y: number, w: number, h: number, a = 0.3) => R(x, y, w, h, `rgba(0,0,0,${a})`);

  g.clearRect(0, 0, ROOM_W, ROOM_H);

  // --- walls and floor ---
  R(0, 0, ROOM_W, FY, PAL.wall);
  for (let x = 0; x < ROOM_W; x += 8) R(x, 0, 4, FY, PAL.wall2);
  R(0, FY - 2, ROOM_W, 2, PAL.trim);
  R(0, FY, ROOM_W, ROOM_H - FY, PAL.floor);
  for (let y = FY + 3; y < ROOM_H; y += 5) {
    R(0, y, ROOM_W, 1, PAL.floor2);
    for (let x = ((y - FY) / 5) % 2 ? 0 : 14; x < ROOM_W; x += 28) R(x, y - 4, 1, 4, PAL.floor2);
  }

  // --- window: the real Vancouver sky ---
  {
    const x = 18, y = 14, w = 40, h = 30;
    const [top, bottom] = SKY[s.time].map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
    for (let j = 0; j < h; j++) {
      const k = j / (h - 1);
      R(x, y + j, w, 1, `rgb(${top!.map((v, i) => Math.round(v + (bottom![i]! - v) * k)).join(',')})`);
    }
    const overcast = s.weather !== 'clear';
    if (s.time === 'night' && !overcast) {
      for (const [sx, sy] of STARS) P(x + sx, y + sy, '#f5f0d0');
    }
    if (s.time === 'night' && s.weather !== 'fog') {
      R(x + w - 9, y + 3, 4, 4, '#f3ecc8');
      P(x + w - 8, y + 3, SKY.night[0]);
    }
    if (s.time === 'day' && !overcast) R(x + 4, y + 3, 5, 5, '#fff3b0');
    if (s.time === 'sunset') for (let r = 5; r > 0; r--) R(x + w / 2 - r, y + h - 8 - r + 5, r * 2, 1, '#ffd36e');
    // The North Shore mountains and a line of trees.
    const far = s.time === 'night' ? '#2c3a5e' : s.time === 'sunset' ? '#7a5a8a' : '#7d98b8';
    const near = s.time === 'night' ? '#1b2440' : s.time === 'sunset' ? '#4a3a5e' : '#4f6f8a';
    for (let i = 0; i < w; i++) {
      const hf = Math.round(h * 0.42 + Math.sin(i * 0.35) * 3 + Math.sin(i * 0.11) * 4);
      R(x + i, y + hf, 1, h - hf, far);
      if (s.weather === 'snow' && hf < h * 0.4) R(x + i, y + hf, 1, 2, '#f4f6f8');
      const hn = Math.round(h * 0.62 + Math.sin(i * 0.2 + 1) * 3);
      R(x + i, y + hn, 1, h - hn, near);
    }
    for (let i = 1; i < w - 1; i += 3) {
      const ty = y + h - 4 - (i % 2);
      R(x + i, ty, 2, h - (ty - y), s.time === 'night' ? '#132018' : '#3d6b47');
    }
    if (overcast) {
      const cloud = s.time === 'night' ? '#3a4260' : s.time === 'sunset' ? '#9a7a9a' : '#e4e9ef';
      const drift = Math.round(s.t * 1.5) % (w + 20);
      for (const [cx, cy, cw] of [[4, 4, 12], [22, 7, 14], [34, 3, 9]] as const) {
        const px = x + ((cx + drift) % (w + 14)) - 7;
        for (let i = 0; i < cw; i++) {
          const ix = px + i;
          if (ix < x || ix >= x + w) continue;
          const bump = i > 2 && i < cw - 3 ? 1 : 0;
          R(ix, y + cy - bump, 1, 3 + bump, cloud);
        }
      }
    }
    if (s.weather === 'fog') {
      g.globalAlpha = 0.35;
      R(x, y + h * 0.45, w, h * 0.55, '#d8dde3');
      g.globalAlpha = 1;
    }
    if (s.weather === 'rain') {
      g.globalAlpha = 0.6;
      for (let i = 0; i < 26; i++) {
        const rx = x + ((i * 23 + Math.round(s.t * -8)) % w + w) % w;
        const ry = y + ((i * 11 + Math.round(s.t * 30)) % (h - 2));
        P(rx, ry, '#9fc0e8');
        if (rx > x) P(rx - 1, ry + 1, '#9fc0e8');
      }
      g.globalAlpha = 1;
    }
    if (s.weather === 'snow') {
      for (let i = 0; i < 30; i++) {
        const sx = x + ((i * 29 + Math.round(Math.sin(s.t + i) * 1.5)) % w + w) % w;
        P(sx, y + ((i * 13 + Math.round(s.t * 6)) % h), '#ffffff');
      }
    }
    // frame, mullions and sill
    R(x - 2, y - 2, w + 4, 2, PAL.wood2);
    R(x - 2, y + h, w + 4, 2, PAL.wood2);
    R(x - 2, y, 2, h, PAL.wood2);
    R(x + w, y, 2, h, PAL.wood2);
    R(x + w / 2 - 1, y, 2, h, PAL.wood2);
    R(x, y + h / 2 - 1, w, 1, PAL.wood2);
    R(x - 4, y + h + 2, w + 8, 2, PAL.wood);
    if (s.weather === 'snow') R(x, y + h - 2, w, 2, '#ffffff');
    // curtains
    R(x - 7, y - 4, 7, h + 8, PAL.rug);
    R(x + w, y - 4, 7, h + 8, PAL.rug);
    for (let j = 0; j < h + 8; j++) if (j % 4 < 2) {
      P(x - 5, y - 4 + j, PAL.rug2);
      P(x + w + 4, y - 4 + j, PAL.rug2);
    }
    R(x - 9, y - 6, w + 18, 2, PAL.wood2);
    // daylight spilling onto the floor
    if (s.time !== 'night') {
      g.globalAlpha = s.time === 'day' ? 0.14 : 0.1;
      g.fillStyle = s.time === 'day' ? '#fff4d6' : '#ffb070';
      g.beginPath();
      g.moveTo(x, y + h);
      g.lineTo(x + w, y + h);
      g.lineTo(x + w + 22, ROOM_H);
      g.lineTo(x + 10, ROOM_H);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  // --- world map poster ---
  {
    const x = 74, y = 18;
    const MAP = [
      '..##.......###..........',
      '.####.....######...###..',
      '..###.#....####..######.',
      '...#.......###....#####.',
      '....##......##.....##...',
      '.....#......#.......#..#',
      '......#................#',
    ];
    R(x - 1, y - 1, 28, 11, PAL.wood2);
    R(x, y, 26, 9, C.ocean);
    MAP.forEach((row, j) => [...row].forEach((c, i) => c === '#' && P(x + 1 + i, y + 1 + j, C.land)));
    for (const [i, j] of [[4, 2], [5, 3], [3, 4], [12, 2], [17, 2], [19, 3], [20, 3], [21, 4], [6, 5]]) P(x + 1 + i!, y + 1 + j!, C.red);
    P(x + 13, y - 2, C.grey);
  }

  // --- wall clock, showing Vancouver time ---
  {
    const cx = 126, cy = 18;
    disc(cx, cy, 5, PAL.wood2);
    disc(cx, cy, 4, C.cream);
    for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) P(cx + dx!, cy + dy!, C.grey);
    const hand = (turns: number, len: number) => {
      const a = turns * Math.PI * 2;
      for (let r = 1; r <= len; r++) P(cx + Math.round(Math.sin(a) * r), cy - Math.round(Math.cos(a) * r), C.black);
    };
    hand(((s.hours % 12) + s.minutes / 60) / 12, 2);
    hand(s.minutes / 60, 3);
    P(cx, cy, C.red);
  }

  // --- whiteboard with a circuit doodle (Computer Engineering) ---
  {
    const x = 146, y = 14;
    R(x - 1, y - 1, 38, 22, '#9aa3ad');
    R(x, y, 36, 20, '#f4f6f8');
    const ink = '#2f5fa8';
    // battery, a resistor zig-zag, an LED, and a loop of wire
    R(x + 4, y + 5, 1, 8, ink);
    R(x + 3, y + 7, 3, 1, ink);
    R(x + 4, y + 5, 10, 1, ink);
    for (let i = 0; i < 8; i++) P(x + 14 + i, y + 5 + (i % 2 ? -1 : 1), ink);
    R(x + 22, y + 5, 7, 1, ink);
    R(x + 29, y + 5, 1, 8, ink);
    R(x + 27, y + 9, 5, 1, '#d4483e');
    P(x + 28, y + 10, '#d4483e');
    P(x + 30, y + 10, '#d4483e');
    R(x + 4, y + 13, 26, 1, ink);
    R(x + 8, y + 16, 9, 1, '#d4483e');
    R(x + 19, y + 16, 5, 1, ink);
    R(x + 6, y + 21, 24, 1, '#9aa3ad');
    R(x + 24, y + 20, 4, 1, '#d4483e');
  }

  // --- shelf: 3DS, iPad mini, swim trophy, Coco's photo ---
  {
    const x = 70, y = 46, w = 48;
    R(x, y, w, 2, PAL.wood);
    R(x, y + 2, w, 1, PAL.wood2);
    R(x + 2, y + 3, 1, 3, PAL.wood2);
    R(x + w - 3, y + 3, 1, 3, PAL.wood2);
    const books = [C.red, C.blue, C.gold, C.green, '#8a5ab0'];
    books.forEach((c, i) => {
      const h = 6 + ((i * 3) % 4);
      R(x + 2 + i * 2, y - h, 2, h, c);
    });
    // turquoise 3DS, folded shut
    R(84, y - 6, 7, 6, '#36c2b4');
    R(84, y - 3, 7, 1, '#1f8c82');
    R(85, y - 6, 5, 2, '#1b2a3a');
    P(86, y - 5, C.lblue);
    R(85, y - 2, 5, 1, '#1b2a3a');
    P(89, y - 1, '#e8f7f5');
    // iPad mini on a little stand
    R(92, y - 1, 7, 1, PAL.wood2);
    R(92, y - 10, 6, 9, '#2a2a30');
    R(93, y - 9, 4, 7, '#6fb6e8');
    R(93, y - 5, 4, 3, '#58b85c');
    P(94, y - 7, C.gold);
    // swim trophy
    R(101, y - 2, 3, 2, C.gold2);
    R(102, y - 4, 1, 2, C.gold);
    R(100, y - 8, 5, 4, C.gold);
    P(101, y - 7, '#fff8');
    // framed photo of Coco
    R(107, y - 9, 8, 9, PAL.wood2);
    R(108, y - 8, 6, 7, '#cfe7f2');
    R(109, y - 4, 4, 3, C.fur);
    R(109, y - 6, 1, 2, C.fur);
    R(112, y - 6, 1, 2, C.fur);
    R(110, y - 3, 2, 2, C.cream);
  }

  // --- rug ---
  {
    const cx = 100, cy = 100, rw = 40, rh = 7;
    for (let y = -rh; y <= rh; y++) for (let x = -rw; x <= rw; x++) {
      const d = (x * x) / (rw * rw) + (y * y) / (rh * rh);
      if (d <= 1) P(cx + x, cy + y, d > 0.7 || Math.abs(y) % 3 === 0 ? PAL.rug2 : PAL.rug);
    }
  }

  // --- desk, computer, lamp, globe, mug ---
  {
    const x = 10, w = 56, top = 70;
    R(x, top, w, 3, PAL.wood);
    R(x, top + 3, w, 1, PAL.wood2);
    R(x + 1, top + 4, 2, BASE - top - 4, PAL.wood2);
    R(x + w - 3, top + 4, 2, BASE - top - 4, PAL.wood2);
    R(x + w - 15, top + 4, 12, 7, PAL.wood);
    R(x + w - 15, top + 10, 12, 1, PAL.wood2);
    R(x + w - 10, top + 6, 3, 1, PAL.wood2);
    shade(x + 3, BASE - 1, w - 6, 1);
    // the laptop (a Dell XPS 15: thin black bezel, silver body), showing its desktop
    const mx = 20, my = top - 16;
    R(mx, my, 24, 14, C.black);
    R(mx + 1, my + 1, 22, 12, '#284b78');
    R(mx + 1, my + 11, 22, 2, '#1a2233');
    P(mx + 2, my + 11, C.gold);
    P(mx + 4, my + 11, C.lgrey);
    R(mx + 4, my + 3, 6, 6, '#1e2a3a');
    for (const [dx, dy] of [[0, 4], [1, 4], [2, 3], [3, 2], [4, 2], [5, 1]] as const) P(mx + 4 + dx, my + 3 + dy, C.green);
    R(mx + 13, my + 3, 6, 6, '#3a7a46');
    R(mx + 14, my + 5, 2, 2, C.fur);
    R(mx + 16, my + 5, 1, 2, C.fur);
    R(mx + 17, my + 4, 1, 3, '#8a5a32');
    R(mx - 1, top - 2, 26, 1, '#d5d8de');
    R(mx + 1, top - 2, 22, 1, C.dgrey);
    R(mx - 2, top - 1, 28, 1, C.lgrey);
    R(mx + 9, top - 1, 6, 1, '#c9ccd2');
    glow(mx + 12, my + 7, 22, '#7fb8ff', s.lightsOut ? 0.28 : 0.18);
    // water bottle
    R(15, top - 8, 2, 1, C.dgrey);
    R(14, top - 7, 4, 7, '#5b9bd5');
    R(15, top - 6, 1, 5, '#a9d0f0');
    R(14, top - 4, 4, 1, '#3f78ad');
    // globe
    const gx = 50;
    R(gx - 3, top - 1, 7, 1, PAL.wood2);
    R(gx, top - 3, 1, 2, PAL.wood2);
    disc(gx, top - 7, 4, C.ocean);
    R(gx - 2, top - 9, 2, 2, C.land);
    R(gx + 1, top - 7, 2, 3, C.land);
    P(gx - 3, top - 6, C.land);
    R(gx + 4, top - 11, 1, 8, C.gold2);
    P(gx - 1, top - 8, C.red);
    // lamp
    const lx = 55;
    R(lx, top - 1, 6, 1, C.dgrey);
    R(lx + 2, top - 8, 1, 7, C.dgrey);
    R(lx + 3, top - 12, 1, 4, C.dgrey);
    R(lx + 3, top - 13, 6, 3, C.dgrey);
    R(lx + 4, top - 10, 4, 1, PAL.light);
    glow(lx + 6, top - 6, s.lightsOut ? 34 : 26, PAL.light, s.time === 'day' ? 0.25 : 0.45);
  }

  // --- desk chair, with a UBC hoodie over the back ---
  {
    const x = 30;
    R(x + 1, 71, 12, 3, '#3a3f55');
    R(x + 1, 74, 2, 6, '#3a3f55');
    R(x, 80, 14, 3, '#3a3f55');
    R(x + 6, 83, 2, 6, C.dgrey);
    R(x + 2, 89, 10, 1, C.dgrey);
    R(x + 2, 90, 2, 1, C.black);
    R(x + 10, 90, 2, 1, C.black);
    R(x + 2, 70, 11, 4, C.ubc);
    R(x + 3, 74, 3, 5, C.ubc);
    R(x + 11, 74, 2, 3, C.ubc);
    R(x + 6, 71, 4, 1, C.gold);
    P(x + 7, 72, C.gold);
  }

  // --- TV, consoles, Kinect ---
  {
    const x = 132;
    R(x, 76, 46, 14, PAL.wood);
    R(x, 76, 46, 1, PAL.wood2);
    R(x + 2, 79, 20, 9, PAL.wood2);
    R(x + 24, 79, 20, 9, PAL.wood2);
    R(x + 6, 54, 34, 21, C.black);
    R(x + 7, 55, 32, 18, '#20304e');
    R(x + 7, 66, 32, 7, '#3a7a46');
    R(x + 14, 62, 3, 4, '#e8e0d0');
    R(x + 30, 60, 4, 6, '#d0503e');
    R(x + 20, 75, 6, 1, C.dgrey);
    glow(x + 23, 64, 30, '#8fb8ff', s.lightsOut ? 0.22 : 0.15);
    // Kinect on top of the TV
    R(x + 16, 52, 14, 2, C.dgrey);
    P(x + 19, 53, '#ff4040');
    P(x + 26, 53, C.lblue);
    // PlayStation
    R(x + 3, 84, 17, 3, C.black);
    R(x + 3, 85, 17, 1, '#2a2a2e');
    P(x + 17, 84, C.lblue);
    // board games stacked in the other cubby
    R(x + 27, 85, 15, 3, '#d0503e');
    R(x + 27, 85, 15, 1, '#e8735f');
    R(x + 32, 86, 5, 1, C.cream);
    R(x + 28, 83, 13, 2, '#4a7fc4');
    R(x + 28, 83, 13, 1, '#6c9be0');
    R(x + 29, 81, 11, 2, '#e8b83a');
    R(x + 29, 81, 11, 1, '#f5d070');
    R(x + 33, 82, 3, 1, '#3a3a3a');
    // a plant on the cabinet
    R(x + 40, 72, 5, 4, '#b8613a');
    R(x + 40, 72, 5, 1, '#d07a4c');
    R(x + 41, 69, 1, 3, '#3f8a46');
    R(x + 43, 68, 1, 4, '#3f8a46');
    R(x + 39, 68, 2, 2, '#5cb85c');
    R(x + 42, 66, 2, 3, '#5cb85c');
    R(x + 44, 68, 2, 2, '#5cb85c');
    P(x + 41, 67, '#5cb85c');
    // a controller on the cabinet
    R(x + 2, 74, 6, 2, C.dgrey);
    P(x + 3, 74, C.grey);
    shade(x, 90, 46, 1);
  }

  // --- Coco's bed (Coco himself is drawn on top) ---
  {
    const { x, y } = BED;
    R(x, y - 5, 36, 7, '#4a6390');
    R(x + 1, y - 6, 34, 1, '#7d9ac8');
    R(x - 1, y - 4, 1, 5, '#4a6390');
    R(x + 36, y - 4, 1, 5, '#4a6390');
    R(x + 3, y - 4, 30, 3, '#8fa9d4');
    R(x + 3, y - 4, 30, 1, '#a9c0e4');
    R(x, y + 1, 36, 1, '#3a4f78');
    shade(x, y + 2, 36, 1);
  }

  // --- dumbbell ---
  {
    const [plateL, plateR, bar, gripL, gripR] = DUMBBELL_RECTS;
    R(...plateL, C.dgrey);
    R(...plateR, C.dgrey);
    R(...bar, C.lgrey);
    R(...gripL, C.grey);
    R(...gripR, C.grey);
    shade(138, 107, 12, 1);
  }

  // --- light: warm by day, dim and lamp-lit late at night ---
  if (s.time === 'day') {
    g.fillStyle = 'rgba(255,240,215,0.07)';
    g.fillRect(0, 0, ROOM_W, ROOM_H);
  } else if (s.time === 'sunset') {
    g.fillStyle = 'rgba(255,150,90,0.06)';
    g.fillRect(0, 0, ROOM_W, ROOM_H);
  } else {
    g.fillStyle = `rgba(10,15,40,${s.lightsOut ? 0.32 : 0.12})`;
    g.fillRect(0, 0, ROOM_W, ROOM_H);
    if (s.lightsOut) {
      glow(61, 62, 40, PAL.light, 0.18);
      glow(32, 60, 26, '#7fb8ff', 0.1);
    }
  }
  const vg = g.createRadialGradient(ROOM_W / 2, ROOM_H / 2, 30, ROOM_W / 2, ROOM_H / 2, 120);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = vg;
  g.fillRect(0, 0, ROOM_W, ROOM_H);

  if (s.retro) toPhosphor(g);
}

/** Recolour the whole canvas in green phosphor, with scanlines. */
function toPhosphor(g: Ctx): void {
  const img = g.getImageData(0, 0, ROOM_W, ROOM_H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.min(1, ((d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) / 255) * 1.5);
    d[i] = 10 + 40 * v;
    d[i + 1] = 30 + 225 * v;
    d[i + 2] = 20 + 60 * v;
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < ROOM_H; y += 2) g.fillRect(0, y, ROOM_W, 1);
}

/** The soccer ball, 7×7, in one of two spins: lit from the top left, shaded at the bottom right. */
export function drawSoccerBall(g: Ctx, spin: number): void {
  g.clearRect(0, 0, 7, 7);
  const frames = [
    ['..hww..', '.hwkww.', 'hwkkkwg', 'kwwkwgk', 'wwwwggg', '.kgggk.', '..ggg..'],
    ['..hkw..', '.hwwwg.', 'kwwwwgk', 'wwkkkgg', 'wwwkggg', '.wgggg.', '..gkg..'],
  ];
  const ink: Record<string, string> = { h: '#ffffff', w: C.white, g: C.lgrey, k: C.black };
  frames[spin % 2]!.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    g.fillStyle = ink[c]!;
    g.fillRect(x, y, 1, 1);
  }));
}

/** The tennis ball, 4×4 (in a 6×6 canvas, sitting on its bottom row): felt with a white seam, shaded at the bottom right. */
export function drawTennisBall(g: Ctx): void {
  g.clearRect(0, 0, 6, 6);
  const rows = ['.wy.', 'ywwy', 'yyyg', '.gg.'];
  const ink: Record<string, string> = { y: '#c8d93a', w: C.white, g: '#9fb02a' };
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    g.fillStyle = ink[c]!;
    g.fillRect(x + 1, y + 2, 1, 1);
  }));
}
