// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://wangy.ca',
  // Keep whitespace between inline elements predictable (Astro 7 defaults to 'jsx').
  compressHTML: true,
  trailingSlash: 'ignore',
  // The app was renamed; keep old links working.
  redirects: { '/projects/sonorastudio': '/projects/sonderastudio' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
