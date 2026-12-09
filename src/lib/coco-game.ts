/**
 * Coco vs. Squirrel: a Snake-style game. Coco chases the squirrel around the
 * grid; every catch makes him one segment longer (and a little faster).
 * Running into a wall or into himself ends the run. Loaded on demand the
 * first time someone opens the game, so it costs nothing on page load.
 */
import { announce } from './keys';
import { drawGrid as drawSprite, faceGrid, squirrelGrid, type Grid } from './coco-sprites';

type Pt = { x: number; y: number };
type Dir = Pt;

const COLS = 20;
const ROWS = 14;
const CELL = 24;
const BEST_KEY = 'coco-best';
const SPRITE = 3; // device pixels per sprite pixel in the pre-rendered sprites

const UP: Dir = { x: 0, y: -1 };
const DOWN: Dir = { x: 0, y: 1 };
const LEFT: Dir = { x: -1, y: 0 };
const RIGHT: Dir = { x: 1, y: 0 };
const KEYS: Record<string, Dir> = {
  ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT,
  w: UP, s: DOWN, a: LEFT, d: RIGHT, W: UP, S: DOWN, A: LEFT, D: RIGHT,
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Resolve a CSS colour (custom properties, light-dark()) to something canvas accepts. */
function cssColor(probe: HTMLElement, value: string): string {
  probe.style.color = value;
  return getComputedStyle(probe).color;
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}
function saveBest(n: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* storage blocked: the best score just won't be remembered */
  }
}

export function initCocoGame(dialog: HTMLDialogElement): { open: () => void } {
  const $ = <T extends HTMLElement>(sel: string) => dialog.querySelector<T>(sel)!;
  const canvas = $<HTMLCanvasElement>('[data-game-canvas]');
  const overlay = $('[data-game-overlay]');
  const msg = $('[data-game-msg]');
  const startBtn = $<HTMLButtonElement>('[data-game-start]');
  const scoreEl = $('[data-game-score]');
  const bestEl = $('[data-game-best]');
  const ctx = canvas.getContext('2d')!;

  const probe = document.createElement('span');
  probe.hidden = true;
  dialog.append(probe);
  let colors = { bg: '', line: '', accent: '', muted: '', text: '', fur: '', furDark: '', cream: '' };
  let face: HTMLCanvasElement | null = null;
  let squirrels: HTMLCanvasElement[] = [];

  let snake: Pt[] = [];
  let dir: Dir = RIGHT;
  let queue: Dir[] = [];
  let squirrel: Pt = { x: 0, y: 0 };
  let score = 0;
  let best = readBest();
  let state: 'ready' | 'running' | 'paused' | 'over' = 'ready';
  let tickMs = 0;
  let acc = 0;
  let last = 0;
  let frame = 0;
  let catchFlash = 0;

  bestEl.textContent = String(best);

  function sizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = COLS * CELL * dpr;
    canvas.height = ROWS * CELL * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function readColors(): void {
    colors = {
      ...colors,
      bg: cssColor(probe, 'var(--bg)'),
      line: cssColor(probe, 'var(--line)'),
      accent: cssColor(probe, 'var(--accent)'),
      muted: cssColor(probe, 'var(--muted)'),
      text: cssColor(probe, 'var(--text)'),
      fur: cssColor(probe, 'var(--coco-fur)'),
      furDark: cssColor(probe, 'var(--coco-fur-dark)'),
      cream: cssColor(probe, 'var(--coco-cream)'),
    };
    face = sprite(faceGrid());
    squirrels = [sprite(squirrelGrid(false)), sprite(squirrelGrid(true))];
  }

  /** Pre-render a pixel grid (with its 1px outline) at 3 device pixels per sprite pixel. */
  function sprite(g: Grid): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = (g[0]!.length + 2) * SPRITE;
    c.height = (g.length + 2) * SPRITE;
    const sctx = c.getContext('2d')!;
    drawSprite(sctx, g, { scale: SPRITE, x: 1, y: 1 });
    return c;
  }
  /** Draw a pre-rendered sprite centred on a point, `px` CSS pixels per sprite pixel. */
  function blit(img: HTMLCanvasElement, cx: number, cy: number, px: number, flip = false): void {
    const w = (img.width / SPRITE) * px;
    const h = (img.height / SPRITE) * px;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(cx, cy);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  const baseTick = () => (reducedMotion() ? 190 : 140);
  const minTick = () => (reducedMotion() ? 130 : 75);

  function reset(): void {
    const y = Math.floor(ROWS / 2);
    snake = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
    dir = RIGHT;
    queue = [];
    score = 0;
    tickMs = baseTick();
    scoreEl.textContent = '0';
    placeSquirrel();
  }

  function placeSquirrel(): void {
    const free: Pt[] = [];
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++) if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
    squirrel = free[Math.floor(Math.random() * free.length)];
  }

  function turn(d: Dir): void {
    const lastDir = queue[queue.length - 1] ?? dir;
    // Ignore repeats and direct reversals (Coco can't run through himself).
    if ((d.x === lastDir.x && d.y === lastDir.y) || (d.x === -lastDir.x && d.y === -lastDir.y)) return;
    if (queue.length < 2) queue.push(d);
  }

  function step(): void {
    if (queue.length) dir = queue.shift()!;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    const ate = head.x === squirrel.x && head.y === squirrel.y;
    // The tail moves away this step unless Coco grows, so it isn't a collision.
    const body = ate ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS || body.some((s) => s.x === head.x && s.y === head.y)) {
      return gameOver(head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS ? 'wall' : 'self');
    }
    snake.unshift(head);
    if (ate) {
      score++;
      scoreEl.textContent = String(score);
      tickMs = Math.max(minTick(), tickMs - 4);
      catchFlash = 1;
      announce(`Caught one. ${score} squirrel${score === 1 ? '' : 's'}.`);
      if (snake.length === COLS * ROWS) return gameOver('won');
      placeSquirrel();
    } else {
      snake.pop();
    }
  }

  function gameOver(why: 'wall' | 'self' | 'won'): void {
    state = 'over';
    const newBest = score > best;
    if (newBest) {
      best = score;
      bestEl.textContent = String(best);
      saveBest(best);
    }
    const lead = why === 'won' ? 'Coco caught every squirrel in the park.' : why === 'wall' ? 'Coco ran into the fence.' : 'Coco tripped over himself.';
    const tally = `${score} squirrel${score === 1 ? '' : 's'}${newBest && score > 0 ? ', a new best' : ''}.`;
    showOverlay(`${lead} ${tally}`, 'Play again');
    announce(`Game over. ${lead} ${tally}`);
    draw(performance.now());
  }

  function showOverlay(text: string, button: string): void {
    msg.textContent = text;
    startBtn.textContent = button;
    overlay.hidden = false;
    startBtn.focus();
  }

  function start(): void {
    if (state === 'over' || state === 'ready') reset();
    state = 'running';
    overlay.hidden = true;
    canvas.focus();
    last = performance.now();
    acc = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }

  function pause(): void {
    if (state !== 'running') return;
    state = 'paused';
    cancelAnimationFrame(frame);
    showOverlay('Paused. Coco is sniffing a tree.', 'Resume');
  }

  function loop(now: number): void {
    if (state !== 'running') return;
    acc += Math.min(now - last, 250);
    last = now;
    while (acc >= tickMs && state === 'running') {
      acc -= tickMs;
      step();
    }
    draw(now);
    if (state === 'running') frame = requestAnimationFrame(loop);
  }

  // ---- drawing -------------------------------------------------------------

  function drawGrid(): void {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    ctx.fillStyle = colors.line;
    for (let x = 1; x < COLS; x++) for (let y = 1; y < ROWS; y++) ctx.fillRect(x * CELL - 1, y * CELL - 1, 2, 2);
  }

  function drawSquirrel(now: number): void {
    const wag = !reducedMotion() && Math.floor(now / 220) % 2 === 1;
    const img = squirrels[wag ? 1 : 0];
    // Face away from Coco's head, as if about to bolt.
    if (img) blit(img, squirrel.x * CELL + CELL / 2, squirrel.y * CELL + CELL / 2, 1.4, snake[0]!.x > squirrel.x);
  }

  /** A body segment: a block of fur with notched (pixel-rounded) corners. */
  function furBlock(x: number, y: number, w: number, h: number): void {
    ctx.fillRect(x + 2, y, w - 4, h);
    ctx.fillRect(x, y + 2, w, h - 4);
  }

  function drawCoco(): void {
    const pad = 3;
    const in_ = CELL - pad * 2;
    // Body, tail end first so the head draws on top.
    for (let i = snake.length - 1; i >= 1; i--) {
      const s = snake[i]!;
      const n = snake[i - 1]!;
      const across = n.x !== s.x;
      ctx.fillStyle = colors.fur;
      furBlock(s.x * CELL + pad, s.y * CELL + pad, in_, in_);
      // Bridge to the next segment so he reads as one long corgi.
      ctx.fillRect(
        Math.min(s.x, n.x) * CELL + (across ? CELL / 2 : pad),
        Math.min(s.y, n.y) * CELL + (across ? pad : CELL / 2),
        across ? CELL : in_,
        across ? in_ : CELL,
      );
      // A darker saddle stripe down his back.
      ctx.fillStyle = colors.furDark;
      ctx.fillRect(
        Math.min(s.x, n.x) * CELL + (across ? CELL / 2 : CELL / 2 - 2),
        Math.min(s.y, n.y) * CELL + (across ? CELL / 2 - 2 : CELL / 2),
        across ? CELL : 4,
        across ? 4 : CELL,
      );
    }
    // The fluffy white corgi rump, with his nub, on the last segment.
    const tail = snake[snake.length - 1]!;
    const tx = tail.x * CELL + CELL / 2;
    const ty = tail.y * CELL + CELL / 2;
    ctx.fillStyle = colors.cream;
    furBlock(tx - 6, ty - 6, 12, 12);
    ctx.fillStyle = colors.furDark;
    ctx.fillRect(tx - 2, ty - 2, 4, 4);

    // Head: his pixel face, looking at you.
    const h = snake[0]!;
    if (face) blit(face, h.x * CELL + CELL / 2, h.y * CELL + CELL / 2 - 1, 1.6);
  }

  function draw(now: number): void {
    drawGrid();
    drawSquirrel(now);
    drawCoco();
    if (catchFlash > 0 && !reducedMotion()) {
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = catchFlash * 0.12;
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      ctx.globalAlpha = 1;
      catchFlash = Math.max(0, catchFlash - 0.08);
    }
  }

  // ---- input ---------------------------------------------------------------

  dialog.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const d = KEYS[e.key];
    if (d) {
      e.preventDefault();
      if (state !== 'running') start();
      turn(d);
      return;
    }
    if ((e.key === ' ' || e.key === 'p' || e.key === 'P') && document.activeElement !== startBtn) {
      e.preventDefault();
      if (state === 'running') pause();
      else start();
    }
  });

  // Swipes on the board.
  let touchStart: Pt | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    touchStart = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!touchStart) return;
    const dx = e.clientX - touchStart.x;
    const dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? RIGHT : LEFT) : dy > 0 ? DOWN : UP;
    if (state === 'running') turn(d);
  });
  dialog.querySelectorAll<HTMLButtonElement>('[data-game-dir]').forEach((b) => {
    b.addEventListener('click', () => {
      const d = { up: UP, down: DOWN, left: LEFT, right: RIGHT }[b.dataset.gameDir as 'up'];
      if (state !== 'running') start();
      turn(d);
    });
  });

  startBtn.addEventListener('click', start);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  dialog.addEventListener('close', () => {
    if (state === 'running') pause();
  });

  return {
    open() {
      readColors();
      sizeCanvas();
      if (state === 'ready') {
        reset();
        showOverlay('Help Coco catch the squirrel. Arrow keys or WASD to run, Space to pause.', 'Start');
      }
      draw(performance.now());
      if (!dialog.open) dialog.showModal();
      startBtn.focus();
    },
  };
}
