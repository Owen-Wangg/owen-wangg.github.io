#!/usr/bin/env node
/**
 * Builds the close-up levels of the home-page map (Vancouver and the UBC
 * campus) from OpenStreetMap data and writes them to src/data/map-zoom.json
 * as ready-to-draw SVG paths in the map's 320 x 200 view box.
 *
 *   node scripts/build-map-data.mjs            # download, then build
 *   node scripts/build-map-data.mjs --cached   # rebuild from .map-cache/
 *
 * Map data © OpenStreetMap contributors (ODbL); the site credits it on the map.
 * The Canada and southwest-BC levels use Natural Earth (world-atlas) and are
 * drawn at build time in LocationMap.astro.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const cache = `${root}.map-cache/`;
const W = 320;
const H = 200;

const QUERIES = {
  region:
    '[out:json][timeout:170];(way["natural"="coastline"](49.05,-123.45,49.45,-122.75);' +
    'way["highway"~"^(motorway|trunk|primary)$"](49.15,-123.32,49.38,-122.95););out geom;',
  campus:
    '[out:json][timeout:170];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|pedestrian)$"](49.240,-123.27,49.285,-123.21);' +
    'way["building"](49.245,-123.265,49.28,-123.22););out geom;',
};

/** Shared with LocationMap.astro: each level is a Mercator view, centre + width in degrees. */
export const LEVELS = {
  vancouver: { center: [-123.172, 49.268], span: 0.25 },
  campus: { center: [-123.2475, 49.2628], span: 0.05 },
};

async function download(name) {
  let wait = 15_000;
  for (let i = 0; i < 8; i++) {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'user-agent': 'portfolio-map-build' },
      body: new URLSearchParams({ data: QUERIES[name] }),
    }).catch(() => null);
    const text = res?.ok ? await res.text() : '';
    if (text.startsWith('{')) return text;
    console.log(`${name}: Overpass busy, retrying in ${wait / 1000}s`);
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(wait * 2, 240_000);
  }
  throw new Error(`could not download ${name}`);
}

async function load(name) {
  const file = `${cache}${name}.json`;
  if (!process.argv.includes('--cached') || !existsSync(file)) {
    mkdirSync(cache, { recursive: true });
    writeFileSync(file, await download(name));
  }
  return JSON.parse(readFileSync(file, 'utf8')).elements;
}

// Planar Mercator, y up. Screen y is flipped only when a path is written.
const rad = Math.PI / 180;
const merc = ([lon, lat]) => [lon * rad, Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2))];

function viewOf({ center, span }) {
  const [cx, cy] = merc(center);
  const k = W / (span * rad);
  const toPx = (p) => {
    const [x, y] = merc(p);
    return [W / 2 + k * (x - cx), H / 2 + k * (y - cy)]; // y up
  };
  return { toPx };
}

/** Douglas-Peucker on pixel coordinates. */
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let max = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Simplifies a closed ring (given without its repeated last point). */
function simplifyRing(pts, tol) {
  if (pts.length < 4) return pts;
  // Split at the point farthest from the first, so both halves have distinct ends.
  let far = 1;
  for (let i = 1; i < pts.length; i++)
    if (Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]) > Math.hypot(pts[far][0] - pts[0][0], pts[far][1] - pts[0][1])) far = i;
  const a = simplify(pts.slice(0, far + 1), tol);
  const b = simplify([...pts.slice(far), pts[0]], tol);
  return [...a, ...b.slice(1, -1)];
}

/** Clips a polyline to the view box; returns the inside pieces. */
function clipLine(pts) {
  const pieces = [];
  let cur = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = clipSegment(pts[i], pts[i + 1]);
    if (!seg) { if (cur) { pieces.push(cur); cur = null; } continue; }
    const [p, q, enters, leaves] = seg;
    if (!cur || enters) { if (cur) pieces.push(cur); cur = { pts: [p], start: enters ? p : null, end: null }; }
    cur.pts.push(q);
    if (leaves) { cur.end = q; pieces.push(cur); cur = null; }
  }
  if (cur) pieces.push(cur);
  return pieces;
}

// Liang-Barsky. enters/leaves say whether the segment crosses the border.
function clipSegment([x0, y0], [x1, y1]) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [[-dx, x0], [dx, W - x0], [-dy, y0], [dy, H - y0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
    else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [[x0 + t0 * dx, y0 + t0 * dy], [x0 + t1 * dx, y0 + t1 * dy], t0 > 0, t1 < 1];
}

/** Position along the border, counter-clockwise (y up) from the bottom-left corner. */
function perim([x, y]) {
  const e = 1e-6;
  if (Math.abs(y) < e) return x;
  if (Math.abs(x - W) < e) return W + y;
  if (Math.abs(y - H) < e) return W + H + (W - x);
  return 2 * W + H + (H - y);
}
const CORNERS = [[W, 0], [W, H], [0, H], [0, 0]].map((p) => [perim(p) || 2 * (W + H), p]);

/** Joins OSM coastline ways (land on the left) into closed land rings inside the box. */
function landRings(ways, toPx) {
  const chains = mergeWays(ways).map((c) => c.map(toPx));
  const rings = [];
  const pieces = [];
  for (const chain of chains) {
    const closed = chain.length > 2 && chain[0][0] === chain.at(-1)[0] && chain[0][1] === chain.at(-1)[1];
    const inside = chain.every(([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H);
    if (closed && inside) { rings.push(chain); continue; }
    for (const p of clipLine(chain)) if (p.start && p.end) pieces.push(p);
  }
  const used = new Set();
  const total = 2 * (W + H);
  for (const first of pieces) {
    if (used.has(first)) continue;
    const ring = [];
    let piece = first;
    while (piece && !used.has(piece)) {
      used.add(piece);
      ring.push(...piece.pts);
      // Walk the border counter-clockwise from this exit to the nearest entry.
      const from = perim(piece.end);
      let next = null;
      let best = Infinity;
      for (const p of pieces) {
        const d = (perim(p.start) - from + total) % total;
        if (d < best && (!used.has(p) || p === first)) { best = d; next = p; }
      }
      for (const [at, corner] of CORNERS.map(([a, c]) => [(a - from + total) % total, c]).sort((a, b) => a[0] - b[0]))
        if (at > 0 && at < best) ring.push(corner);
      piece = next === first ? null : next;
    }
    rings.push(ring);
  }
  return rings;
}

function mergeWays(ways) {
  const chains = ways.map((w) => ({ ids: [...w.nodes], pts: w.geometry.map((g) => [g.lon, g.lat]) }));
  let merged = true;
  while (merged) {
    merged = false;
    for (const a of chains) {
      const b = chains.find((c) => c !== a && c.ids[0] === a.ids.at(-1));
      if (!b) continue;
      a.ids.push(...b.ids.slice(1));
      a.pts.push(...b.pts.slice(1));
      chains.splice(chains.indexOf(b), 1);
      merged = true;
      break;
    }
  }
  return chains.map((c) => c.pts);
}

const fmt = (n) => String(Math.round(n * 10) / 10);
const toD = (pts, close) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${fmt(x)},${fmt(H - y)}`).join('') + (close ? 'Z' : '');

function lines(ways, toPx, tol) {
  return ways
    .flatMap((w) => clipLine(w.geometry.map((g) => toPx([g.lon, g.lat]))))
    .map((p) => simplify(p.pts, tol))
    .filter((p) => p.length > 1)
    .map((p) => toD(p, false))
    .join('');
}

const region = await load('region');
const campus = await load('campus');
const coast = region.filter((e) => e.tags?.natural === 'coastline');

const out = {};
for (const [name, level] of Object.entries(LEVELS)) {
  const { toPx } = viewOf(level);
  const tol = 0.25;
  const land = landRings(coast, toPx).map((r) => toD(simplifyRing(r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1] ? r.slice(0, -1) : r, tol), true)).join('');
  // Land is fill only; the coast is drawn as lines so the view-box edges never get an outline.
  const level_out = { ...level, land, coast: lines(coast, toPx, tol) };
  if (name === 'vancouver') {
    level_out.roads = lines(region.filter((e) => e.tags?.highway), toPx, tol);
  } else {
    const inBox = (pts) => pts.some(([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H);
    level_out.roads = lines(campus.filter((e) => e.tags?.highway), toPx, 0.4);
    level_out.buildings = campus
      .filter((e) => e.tags?.building && e.geometry)
      .map((e) => e.geometry.map((g) => toPx([g.lon, g.lat])))
      .filter(inBox)
      // Sheds and kiosks under ~3 square pixels vanish at this size anyway.
      .filter((pts) => Math.abs(pts.reduce((a, [x, y], i) => a + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0)) / 2 > 3)
      // A ring's first and last points match, which the simplifier can't anchor on.
      .map((pts) => simplifyRing(pts.slice(0, -1), 0.35))
      .filter((pts) => pts.length > 2)
      .map((pts) => toD(pts, true))
      .join('');
  }
  out[name] = level_out;
}

writeFileSync(`${root}src/data/map-zoom.json`, JSON.stringify(out));
for (const [k, v] of Object.entries(out))
  console.log(k, Object.entries(v).filter(([, s]) => typeof s === 'string').map(([f, s]) => `${f} ${(s.length / 1024).toFixed(1)} KB`).join(', '));
