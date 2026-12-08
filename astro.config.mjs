// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://owen-wangg.github.io',
  // Keep whitespace between inline elements predictable (Astro 7 defaults to 'jsx').
  compressHTML: true,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
