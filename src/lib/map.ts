/**
 * The home-page map's four levels: Canada, southwest BC, Vancouver and the UBC
 * campus. Each level is drawn in the same 320 x 200 view box with its own
 * projection; `steps` describes where each level sits inside the one before it,
 * which is all the zoom animation needs.
 *
 * Canada and southwest BC come from Natural Earth (world-atlas). Vancouver and
 * the campus come from OpenStreetMap via scripts/build-map-data.mjs.
 */
import { geoConicConformal, geoMercator, geoPath, geoGraticule10, type GeoProjection } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology, GeometryCollection } from 'topojson-specification';
import world110 from 'world-atlas/countries-110m.json';
import zoom from '../data/map-zoom.json';

export const W = 320;
export const H = 200;

type Pt = [number, number];
type Label = { text: string; at: Pt; pin?: boolean; dx?: number; dy?: number; cls?: string; anchor?: 'start' | 'middle' };
export type Level = { name: string; title: string; projection: GeoProjection; labels: Label[]; osm?: boolean };

const countriesOf = (t: unknown) => {
  const topo = t as Topology<{ countries: GeometryCollection }>;
  return { topo, fc: feature(topo, topo.objects.countries) as FeatureCollection<Geometry> };
};
const pick = (fc: FeatureCollection<Geometry>, id: string) => fc.features.find((f) => f.id === id) as Feature<Geometry>;

const c110 = countriesOf(world110);
const canada110 = pick(c110.fc, '124');

const mercator = ({ center, span }: { center: number[]; span: number }) =>
  geoMercator()
    .center(center as Pt)
    .scale(W / ((span * Math.PI) / 180))
    .translate([W / 2, H / 2]);

const VANCOUVER: Pt = [-123.1207, 49.2827];
const UBC: Pt = [-123.246, 49.2606];

export const levels: Level[] = [
  {
    name: 'Vancouver, BC',
    title: 'Map of Canada with Vancouver, British Columbia marked on the west coast',
    projection: geoConicConformal()
      .parallels([49, 77])
      .rotate([96, 0])
      .fitExtent([[10, 10], [W - 10, H - 14]], canada110),
    labels: [{ text: 'Vancouver', at: VANCOUVER, pin: true }],
  },
  {
    name: 'Southwest BC',
    title: 'Map of southwest British Columbia: Vancouver on the mainland, across the Strait of Georgia from Vancouver Island',
    projection: mercator({ center: [-123.55, 49.3], span: 3 }),
    labels: [
      { text: 'Vancouver', at: VANCOUVER, pin: true },
      { text: 'Vancouver Island', at: [-125.0, 49.74], cls: 'area', anchor: 'start', dx: 6 },
      { text: 'Strait of Georgia', at: [-123.95, 49.2], cls: 'water' },
      { text: 'USA', at: [-122.55, 48.82], cls: 'area' },
    ],
  },
  {
    name: 'Vancouver',
    title: 'Street map of Vancouver with the University of British Columbia marked on the Point Grey peninsula, west of downtown',
    projection: mercator(zoom.vancouver),
    labels: [
      { text: 'UBC', at: UBC, pin: true },
      { text: 'Downtown', at: [-123.118, 49.2835], cls: 'area', dy: 0 },
      { text: 'English Bay', at: [-123.18, 49.2935], cls: 'water' },
    ],
    osm: true,
  },
  {
    name: 'UBC campus',
    title: 'Map of the University of British Columbia’s Vancouver campus, with its buildings and roads',
    projection: mercator(zoom.campus),
    labels: [
      { text: 'UBC', at: [-123.2475, 49.2628], cls: 'area big' },
    ],
    osm: true,
  },
];

/** Where level i+1's view sits inside level i: its centre, rotation and zoom factor. */
export const steps = levels.slice(0, -1).map((lvl, i) => {
  const next = levels[i + 1].projection;
  const at = (p: Pt) => lvl.projection(next.invert!(p)!)!;
  const [tl, tr, c] = [at([0, 0]), at([W, 0]), at([W / 2, H / 2])];
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    cx: round(c[0]),
    cy: round(c[1]),
    theta: round(Math.atan2(tr[1] - tl[1], tr[0] - tl[0])),
    scale: round(W / Math.hypot(tr[0] - tl[0], tr[1] - tl[1])),
  };
});

const f1 = (n: number) => Math.round(n * 10) / 10;

function labelsSvg(lvl: Level) {
  return lvl.labels
    .map(({ text, at, pin, cls, dx, dy, anchor = 'middle' }) => {
      const [x, y] = lvl.projection(at)!;
      if (pin)
        return (
          `<circle class="ring" cx="${f1(x)}" cy="${f1(y)}" r="5"/><circle class="pin" cx="${f1(x)}" cy="${f1(y)}" r="4"/>` +
          `<text class="pin-label" x="${f1(x + (dx ?? 10))}" y="${f1(y + (dy ?? -8))}">${text}</text>`
        );
      return `<text class="place ${cls ?? ''}" x="${f1(x + (dx ?? 0))}" y="${f1(y + (dy ?? 0))}" text-anchor="${anchor}">${text}</text>`;
    })
    .join('');
}

/** The SVG inside each level's <g>. Level 0 is inlined in the page; the rest load on first zoom. */
export async function levelSvg(i: number): Promise<string> {
  const lvl = levels[i];
  const path = geoPath(lvl.projection).digits(1);
  const d = (f: Parameters<typeof path>[0]) => path(f) ?? '';
  let body = '';
  if (i === 0) {
    // The graticule spans the globe, and this projection throws southern latitudes
    // far off-canvas, so clip its lines to the view box before writing them out.
    const clipped = geoPath(
      geoConicConformal().parallels([49, 77]).rotate([96, 0]).fitExtent([[10, 10], [W - 10, H - 14]], canada110).clipExtent([[0, 0], [W, H]]),
    ).digits(1);
    body =
      `<path class="grat" d="${clipped(geoGraticule10()) ?? ''}"/>` +
      `<path class="usa" d="${d(pick(c110.fc, '840'))}"/><path class="can" d="${d(canada110)}"/>`;
  } else if (i === 1) {
    // 1:10M data only for this level, and only at build time.
    const { default: world10 } = await import('world-atlas/countries-10m.json');
    const c10 = countriesOf(world10);
    const clipPath = geoPath(lvl.projection.clipExtent([[-2, -2], [W + 2, H + 2]])).digits(1);
    const arcs = (keep: (a: { id?: unknown }, b: { id?: unknown }) => boolean) =>
      clipPath(mesh(c10.topo, c10.topo.objects.countries, keep)) ?? '';
    // Clipping a polygon adds edges along the view box; drawing coasts and borders
    // as separate lines keeps those edges out of sight while the level zooms.
    body =
      `<path class="land" d="${clipPath(pick(c10.fc, '124')) ?? ''}"/>` +
      `<path class="usa" d="${arcs((a, b) => a === b && a.id === '840')}"/>` +
      `<path class="coast" d="${arcs((a, b) => a === b && a.id === '124')}"/>` +
      `<path class="border" d="${arcs((a, b) => a !== b && [a.id, b.id].includes('124') && [a.id, b.id].includes('840'))}"/>`;
    lvl.projection.clipExtent(null);
  } else {
    const z = i === 2 ? zoom.vancouver : zoom.campus;
    body =
      `<path class="land" d="${z.land}"/>` +
      `<path class="coast" d="${z.coast}"/>` +
      ('buildings' in z ? `<path class="bldg" d="${z.buildings}"/>` : '') +
      `<path class="road" d="${z.roads}"/>`;
  }
  return body + labelsSvg(lvl);
}
