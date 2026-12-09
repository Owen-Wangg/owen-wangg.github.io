/**
 * Plays one of Coco's pixel animations on a canvas. With reduced motion the
 * first frame is shown and never advances.
 */
import { anims, drawGrid, fitCanvas, type AnimName, type Grid } from './coco-sprites';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Player {
  play: (name: AnimName, opts?: { once?: boolean; then?: AnimName }) => void;
  current: () => AnimName;
  setFlip: (flip: boolean) => void;
  redraw: () => void;
  stop: () => void;
}

/**
 * `box` is the size of the canvas in sprite pixels: every animation is drawn
 * bottom-centred inside it, so poses of different sizes share one floor line.
 */
export function createPlayer(canvas: HTMLCanvasElement, opts: { scale: number; box: [number, number]; hat?: boolean; start?: AnimName }): Player {
  const set = anims(opts.hat);
  const [bw, bh] = opts.box;
  const ctx = fitCanvas(canvas, bw, bh, opts.scale);
  let name: AnimName = opts.start ?? 'idle';
  let frame = 0;
  let flip = false;
  let once = false;
  let then: AnimName | undefined;
  let timer = 0;

  function draw(g: Grid) {
    ctx.clearRect(0, 0, bw * opts.scale, bh * opts.scale);
    const w = g[0]!.length;
    const h = g.length;
    drawGrid(ctx, g, { scale: opts.scale, flip, x: Math.floor((bw - w) / 2), y: bh - h - 1 });
  }
  function tick() {
    const a = set[name];
    draw(a.frames[frame % a.frames.length]!);
    if (reducedMotion()) {
      // No animation, but a one-off pose (like being petted) still ends.
      if (once && then) {
        const next = then;
        timer = window.setTimeout(() => {
          once = false;
          name = next;
          frame = 0;
          tick();
        }, a.ms * a.frames.length);
      }
      return;
    }
    timer = window.setTimeout(() => {
      frame++;
      if (once && frame >= a.frames.length) {
        once = false;
        frame = 0;
        if (then) name = then;
      }
      tick();
    }, a.ms);
  }
  function play(next: AnimName, o: { once?: boolean; then?: AnimName } = {}) {
    if (next === name && !o.once && !once) return;
    window.clearTimeout(timer);
    name = next;
    frame = 0;
    once = !!o.once;
    then = o.then;
    tick();
  }
  tick();
  // Re-draw when the theme changes so the palette follows.
  new MutationObserver(() => draw(set[name].frames[frame % set[name].frames.length]!)).observe(document.documentElement, { attributes: true });
  return {
    play,
    current: () => name,
    setFlip: (f) => {
      if (f === flip) return;
      flip = f;
      draw(set[name].frames[frame % set[name].frames.length]!);
    },
    redraw: () => draw(set[name].frames[frame % set[name].frames.length]!),
    stop: () => window.clearTimeout(timer),
  };
}
