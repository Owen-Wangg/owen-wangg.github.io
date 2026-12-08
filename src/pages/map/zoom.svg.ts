import type { APIRoute } from 'astro';
import { levels, levelSvg } from '../../lib/map';

/** Levels 1 and up of the home-page map, fetched the first time someone zooms in. */
export const GET: APIRoute = async () => {
  const groups = await Promise.all(levels.slice(1).map(async (_, i) => `<g data-level="${i + 1}">${await levelSvg(i + 1)}</g>`));
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg">${groups.join('')}</svg>`, {
    headers: { 'content-type': 'image/svg+xml' },
  });
};
