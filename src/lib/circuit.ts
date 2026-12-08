/**
 * Generative circuit-board hero.
 * - Octilinear (0°/45°/90°) traces with pads, vias and IC footprints, seeded so
 *   the layout is stable for a given size.
 * - Ambient signal pulses travel along traces.
 * - A "live wire" auto-routes from the nearest pad to the cursor; nearby traces
 *   light up in the accent colour.
 * - Reduced motion: static board, no pulses; the wire snaps without easing.
 * - Pauses when off-screen or the tab is hidden.
 */

type Pt = { x: number; y: number };
type Trace = { pts: Pt[]; cum: number[]; len: number; box: [number, number, number, number] };
type Pulse = { trace: Trace; d: number; speed: number; dir: 1 | -1 };
type Colors = { trace: string; pad: string; accent: string; bg: string };

const CELL = 22;
const DIRS: Pt[] = [
  { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: -1, y: 1 },
  { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
];
const HOVER_RADIUS = 90;
const MAX_PULSES = 18;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveColor(probe: HTMLElement, cssVar: string): string {
  probe.style.color = `var(${cssVar})`;
  return getComputedStyle(probe).color;
}

function makeTrace(pts: Pt[]): Trace {
  const cum = [0];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
    if (i > 0) {
      const q = pts[i - 1]!;
      cum.push(cum[i - 1]! + Math.hypot(p.x - q.x, p.y - q.y));
    }
  }
  return { pts, cum, len: cum[cum.length - 1]!, box: [minX, minY, maxX, maxY] };
}

function pointAt(t: Trace, d: number): Pt {
  const { pts, cum } = t;
  if (d <= 0) return pts[0]!;
  if (d >= t.len) return pts[pts.length - 1]!;
  let i = 1;
  while (cum[i]! < d) i++;
  const a = pts[i - 1]!, b = pts[i]!;
  const f = (d - cum[i - 1]!) / (cum[i]! - cum[i - 1]!);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

function distToTrace(t: Trace, p: Pt): number {
  const [x0, y0, x1, y1] = t.box;
  if (p.x < x0 - HOVER_RADIUS || p.x > x1 + HOVER_RADIUS || p.y < y0 - HOVER_RADIUS || p.y > y1 + HOVER_RADIUS) return Infinity;
  let best = Infinity;
  for (let i = 1; i < t.pts.length; i++) {
    const a = t.pts[i - 1]!, b = t.pts[i]!;
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy || 1;
    const f = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * f), p.y - (a.y + dy * f)));
  }
  return best;
}

/** Route octilinearly: diagonal first, then straight. Grid-snapped. */
function route(a: Pt, b: Pt): Pt[] {
  const dx = b.x - a.x, dy = b.y - a.y;
  const diag = Math.min(Math.abs(dx), Math.abs(dy));
  const mid = { x: a.x + Math.sign(dx) * diag, y: a.y + Math.sign(dy) * diag };
  return [a, mid, b];
}

function generate(w: number, h: number) {
  const cols = Math.ceil(w / CELL) + 1;
  const rows = Math.ceil(h / CELL) + 1;
  const occ = new Uint8Array(cols * rows);
  const rand = rng(20261207 + cols * 31 + rows);
  const traces: Trace[] = [];
  const pads: Pt[] = [];
  const chips: { x: number; y: number; w: number; h: number }[] = [];

  const free = (c: number, r: number) => c >= 0 && r >= 0 && c < cols && r < rows && !occ[r * cols + c];
  const mark = (c: number, r: number) => { if (c >= 0 && r >= 0 && c < cols && r < rows) occ[r * cols + c] = 1; };
  const px = (c: number, r: number): Pt => ({ x: c * CELL, y: r * CELL });

  function walk(c: number, r: number, dir: number, maxSteps: number): void {
    const cells: [number, number][] = [[c, r]];
    let steps = 0;
    let runLeft = 2 + Math.floor(rand() * 5);
    while (steps < maxSteps) {
      const d = DIRS[dir]!;
      const nc = c + d.x, nr = r + d.y;
      // Diagonal moves must not cut across occupied corners.
      const blocked = !free(nc, nr) || (d.x !== 0 && d.y !== 0 && (!free(c + d.x, r) && !free(c, r + d.y)));
      if (blocked) break;
      c = nc; r = nr;
      mark(c, r);
      cells.push([c, r]);
      steps++;
      if (--runLeft <= 0) {
        dir = (dir + (rand() < 0.5 ? 1 : 7)) % 8; // ±45°
        runLeft = 2 + Math.floor(rand() * 6);
      }
    }
    if (cells.length < 3) return;
    // Collapse collinear points.
    const pts: Pt[] = [px(cells[0]![0], cells[0]![1])];
    for (let i = 1; i < cells.length - 1; i++) {
      const [ac, ar] = cells[i - 1]!, [bc, br] = cells[i]!, [cc, cr] = cells[i + 1]!;
      if (bc - ac !== cc - bc || br - ar !== cr - br) pts.push(px(bc, br));
    }
    const last = cells[cells.length - 1]!;
    pts.push(px(last[0], last[1]));
    traces.push(makeTrace(pts));
    pads.push(pts[0]!, pts[pts.length - 1]!);
  }

  // IC footprints with traces fanning out of their pins.
  const chipSpots = w > 900 ? [0.1, 0.86] : [0.82];
  for (const fx of chipSpots) {
    const cw = 4, ch = 3;
    const c0 = Math.floor((w * fx) / CELL) - 2;
    const r0 = Math.max(2, Math.floor((h * (0.25 + rand() * 0.3)) / CELL));
    for (let c = c0 - 1; c <= c0 + cw + 1; c++) for (let r = r0 - 1; r <= r0 + ch + 1; r++) mark(c, r);
    chips.push({ x: c0 * CELL, y: r0 * CELL, w: cw * CELL, h: ch * CELL });
    for (let c = c0; c <= c0 + cw; c++) {
      walk(c, r0 - 1, 6, 10 + Math.floor(rand() * 14));
      walk(c, r0 + ch + 1, 2, 10 + Math.floor(rand() * 14));
    }
    for (let r = r0; r <= r0 + ch; r++) {
      walk(c0 - 1, r, 4, 10 + Math.floor(rand() * 14));
      walk(c0 + cw + 1, r, 0, 10 + Math.floor(rand() * 14));
    }
  }

  // Free-roaming traces.
  const n = Math.round((cols * rows) / 38);
  for (let i = 0; i < n; i++) {
    const c = Math.floor(rand() * cols), r = Math.floor(rand() * rows);
    if (!free(c, r)) continue;
    mark(c, r);
    walk(c, r, Math.floor(rand() * 8), 6 + Math.floor(rand() * 20));
  }

  return { traces, pads, chips };
}

export function initCircuit(canvas: HTMLCanvasElement, host: HTMLElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const probe = document.createElement('span');
  probe.style.display = 'none';
  canvas.after(probe);

  let w = 0, h = 0, dpr = 1;
  let board = { traces: [] as Trace[], pads: [] as Pt[], chips: [] as { x: number; y: number; w: number; h: number }[] };
  let staticLayer: HTMLCanvasElement | null = null;
  let colors: Colors = { trace: '#888', pad: '#888', accent: '#a0421d', bg: '#fff' };
  const pulses: Pulse[] = [];
  let pointer: Pt | null = null;
  let wireEnd: Pt | null = null;
  let visible = true;
  let raf = 0;
  let last = 0;
  let spawnTimer = 0;
  let sized = false;

  function readColors(): void {
    colors = {
      trace: resolveColor(probe, '--muted'),
      pad: resolveColor(probe, '--muted'),
      accent: resolveColor(probe, '--accent'),
      bg: resolveColor(probe, '--bg'),
    };
  }

  function strokePath(c: CanvasRenderingContext2D, pts: Pt[]): void {
    c.beginPath();
    c.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i]!.x, pts[i]!.y);
    c.stroke();
  }

  function buildStatic(): void {
    staticLayer = document.createElement('canvas');
    staticLayer.width = Math.round(w * dpr);
    staticLayer.height = Math.round(h * dpr);
    const s = staticLayer.getContext('2d')!;
    s.scale(dpr, dpr);
    s.lineCap = 'round';
    s.lineJoin = 'round';

    s.globalAlpha = 0.32;
    s.strokeStyle = colors.trace;
    s.lineWidth = 1.25;
    for (const t of board.traces) strokePath(s, t.pts);

    // Pads: filled at trace starts, rings (vias) at ends.
    s.globalAlpha = 0.45;
    s.fillStyle = colors.pad;
    s.strokeStyle = colors.pad;
    board.traces.forEach((t) => {
      const a = t.pts[0]!, b = t.pts[t.pts.length - 1]!;
      s.beginPath(); s.arc(a.x, a.y, 2.25, 0, Math.PI * 2); s.fill();
      s.beginPath(); s.arc(b.x, b.y, 3, 0, Math.PI * 2);
      s.fillStyle = colors.bg; s.fill(); s.stroke();
      s.fillStyle = colors.pad;
    });

    // IC footprints.
    for (const chip of board.chips) {
      s.globalAlpha = 0.5;
      s.lineWidth = 1.25;
      s.fillStyle = colors.bg;
      s.beginPath();
      s.roundRect(chip.x, chip.y, chip.w, chip.h, 3);
      s.fill();
      s.stroke();
      s.beginPath();
      s.arc(chip.x + 7, chip.y + 7, 2, 0, Math.PI * 2); // pin-1 marker
      s.fillStyle = colors.pad;
      s.fill();
    }
    s.globalAlpha = 1;
  }

  function resize(): void {
    const rect = host.getBoundingClientRect();
    w = Math.max(1, Math.round(canvas.clientWidth || rect.width));
    h = Math.max(1, Math.round(canvas.clientHeight || rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    board = generate(w, h);
    pulses.length = 0;
    readColors();
    buildStatic();
    draw(0);
  }

  function spawnPulse(trace?: Trace): void {
    if (pulses.length >= MAX_PULSES || board.traces.length === 0) return;
    const t = trace ?? board.traces[Math.floor(Math.random() * board.traces.length)]!;
    if (t.len < CELL * 3) return;
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    pulses.push({ trace: t, d: dir === 1 ? 0 : t.len, speed: 70 + Math.random() * 90, dir });
  }

  function nearestPad(p: Pt): Pt | null {
    let best: Pt | null = null, bd = Infinity;
    for (const q of board.pads) {
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < bd) { bd = d; best = q; }
    }
    return best;
  }

  function draw(dt: number): void {
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, w, h);
    if (staticLayer) ctx!.drawImage(staticLayer, 0, 0, w, h);
    ctx!.lineCap = 'round';
    ctx!.lineJoin = 'round';

    // Traces near the cursor light up.
    if (pointer) {
      ctx!.strokeStyle = colors.accent;
      ctx!.lineWidth = 1.5;
      for (const t of board.traces) {
        const d = distToTrace(t, pointer);
        if (d < HOVER_RADIUS) {
          ctx!.globalAlpha = 0.85 * (1 - d / HOVER_RADIUS);
          strokePath(ctx!, t.pts);
        }
      }
      ctx!.globalAlpha = 1;
    }

    // Pulses.
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]!;
      p.d += p.dir * p.speed * dt;
      if (p.d < -40 || p.d > p.trace.len + 40) { pulses.splice(i, 1); continue; }
      const tail = 44;
      ctx!.strokeStyle = colors.accent;
      ctx!.lineWidth = 2.25;
      const steps = 8;
      for (let k = 0; k < steps; k++) {
        const d0 = p.d - p.dir * (tail * k) / steps;
        const d1 = p.d - p.dir * (tail * (k + 1)) / steps;
        if ((d0 < 0 && d1 < 0) || (d0 > p.trace.len && d1 > p.trace.len)) continue;
        const a = pointAt(p.trace, d0), b = pointAt(p.trace, d1);
        ctx!.globalAlpha = 0.9 * (1 - k / steps);
        ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.stroke();
      }
      if (p.d >= 0 && p.d <= p.trace.len) {
        const head = pointAt(p.trace, p.d);
        ctx!.globalAlpha = 1;
        ctx!.fillStyle = colors.accent;
        ctx!.beginPath(); ctx!.arc(head.x, head.y, 2.75, 0, Math.PI * 2); ctx!.fill();
      }
    }
    ctx!.globalAlpha = 1;

    // Live wire from the nearest pad to the cursor.
    if (pointer && finePointer.matches) {
      const target = { x: Math.round(pointer.x / CELL) * CELL, y: Math.round(pointer.y / CELL) * CELL };
      const ease = reduced.matches || !wireEnd ? 1 : 1 - Math.pow(0.0001, dt);
      wireEnd = wireEnd
        ? { x: wireEnd.x + (target.x - wireEnd.x) * ease, y: wireEnd.y + (target.y - wireEnd.y) * ease }
        : target;
      const start = nearestPad(wireEnd);
      if (start) {
        ctx!.strokeStyle = colors.accent;
        ctx!.lineWidth = 1.75;
        ctx!.globalAlpha = 0.95;
        strokePath(ctx!, route(start, wireEnd));
        ctx!.fillStyle = colors.accent;
        ctx!.beginPath(); ctx!.arc(start.x, start.y, 3, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = colors.bg;
        ctx!.beginPath(); ctx!.arc(wireEnd.x, wireEnd.y, 4, 0, Math.PI * 2); ctx!.fill(); ctx!.stroke();
        ctx!.globalAlpha = 1;
      }
    }
  }

  function frame(now: number): void {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnPulse();
      spawnTimer = 0.25 + Math.random() * 0.45;
    }
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function start(): void {
    if (!sized || raf || reduced.matches || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop(): void {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  // Pointer tracking (canvas has pointer-events: none; listen on the host).
  host.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (Math.random() < 0.08) {
      const near = board.traces.filter((t) => distToTrace(t, pointer!) < HOVER_RADIUS);
      if (near.length) spawnPulse(near[Math.floor(Math.random() * near.length)]);
    }
    if (!raf) draw(0);
  });
  host.addEventListener('pointerleave', () => {
    pointer = null;
    wireEnd = null;
    if (!raf) draw(0);
  });

  // The first callback arrives after layout, so measuring there forces no
  // extra reflow; it builds the board once. Later resizes are debounced.
  let resizeTimer = 0;
  new ResizeObserver(() => {
    if (!sized) {
      sized = true;
      resize();
      canvas.dataset.ready = '';
      start();
      return;
    }
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 120);
  }).observe(host);

  new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) start(); else stop();
  }).observe(canvas);

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  reduced.addEventListener('change', () => {
    if (reduced.matches) { stop(); pulses.length = 0; draw(0); } else start();
  });

  const retheme = () => {
    if (!sized) return; // the first resize reads the colours anyway
    readColors();
    buildStatic();
    draw(0);
  };
  new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-retro'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

}
