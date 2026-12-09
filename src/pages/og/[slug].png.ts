import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { site } from '../../site';

/** Dark-theme tokens (the site's default) converted to sRGB hex (satori does not parse OKLCH). */
const C = { bg: '#13110f', text: '#e6e4e0', muted: '#a7a49e', line: '#35332e', accent: '#eb9a75' };

const require = createRequire(import.meta.url);
const fontFile = (pkg: string, file: string) => readFile(require.resolve(`@fontsource/${pkg}/files/${file}`));

const fontsPromise = Promise.all([
  fontFile('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'),
  fontFile('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff'),
  fontFile('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff'),
]);

type Card = { kicker: string; title: string; body: string; footer: string };

export const getStaticPaths = (async () => {
  const projects = await getCollection('projects');
  const pages: { params: { slug: string }; props: Card }[] = [
    {
      params: { slug: 'index' },
      props: { kicker: site.location, title: site.name, body: site.tagline, footer: 'owen-wangg.github.io' },
    },
    {
      params: { slug: 'contact' },
      props: { kicker: 'Contact', title: site.name, body: 'Looking for software engineering internships. Email, LinkedIn, GitHub and resume.', footer: 'owen-wangg.github.io/contact' },
    },
    {
      params: { slug: 'about' },
      props: { kicker: 'About', title: site.name, body: 'Raised in Calgary, studying Computer Engineering at UBC. Former club swimmer, gym regular, and Coco the corgi’s human.', footer: 'owen-wangg.github.io/about' },
    },
    ...projects.map((p) => ({
      params: { slug: p.id },
      props: {
        kicker: p.data.metrics.slice(0, 2).join('  ·  ') || p.data.tech.slice(0, 3).join('  ·  '),
        title: p.data.title,
        body: p.data.outcome,
        footer: `${site.name}  ·  owen-wangg.github.io`,
      },
    })),
  ];
  return pages;
}) satisfies GetStaticPaths;

/** Shorten at a word boundary. */
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n)).replace(/[,.;:]$/, '')}…`);

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

export const GET: APIRoute = async ({ props }) => {
  const { kicker, title, body, footer } = props as Card;
  const [sans400, sans600, mono400] = await fontsPromise;

  const tree = h(
    'div',
    {
      width: 1200,
      height: 630,
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 80px',
      background: C.bg,
      color: C.text,
      fontFamily: 'Plex Sans',
    },
    [
      h('div', { display: 'flex', alignItems: 'center', gap: '16px', fontFamily: 'Plex Mono', fontSize: 26, color: C.muted }, [
        h('div', { width: 14, height: 14, borderRadius: 7, background: C.accent }),
        h('div', {}, kicker),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: '28px' }, [
        h('div', { fontSize: title.length > 24 ? 68 : 84, fontWeight: 600, lineHeight: 1.05, letterSpacing: '-0.02em' }, title),
        h('div', { fontSize: 34, lineHeight: 1.4, color: C.muted, maxWidth: 980 }, clip(body, 170)),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: '20px' }, [
        h('div', { display: 'flex', width: '100%', height: 2, background: C.line }),
        h('div', { display: 'flex', fontFamily: 'Plex Mono', fontSize: 24, color: C.muted }, footer),
      ]),
    ],
  );

  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Plex Sans', data: sans400, weight: 400, style: 'normal' },
      { name: 'Plex Sans', data: sans600, weight: 600, style: 'normal' },
      { name: 'Plex Mono', data: mono400, weight: 400, style: 'normal' },
    ],
  });

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
