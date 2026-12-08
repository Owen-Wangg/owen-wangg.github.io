# owen-wangg.github.io

Personal portfolio. Astro 7 + TypeScript (strict), static, deployed to GitHub Pages.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321
npm run check      # type check (astro check)
npm run build      # static output in dist/
npm run contrast   # verify colour contrast of the design tokens
npm run map-data   # re-download the Vancouver and UBC map close-ups from OpenStreetMap
```

## Editing content

| What | Where |
|---|---|
| Name, tagline, "Now" line, links, email | `src/site.ts` |
| Experience, publication, skills | `src/data/experience.ts` |
| Projects (one Markdown file each) | `src/content/projects/*.md` |
| Resume | `public/resume.pdf`: replace the file and push |
| Colours, type, spacing | `src/styles/global.css` (then run `npm run contrast`) |

Project frontmatter is validated by the Zod schema in `src/content.config.ts`. `title`, `role`, `outcome`, `tech` and `date` are required, and the build fails if `outcome` is missing. `featured: true` puts a project in "Selected projects", `metrics` (max 3) become badges, and `liveUrl`, `githubUrl` and `videoUrl` add Live demo, Code and Video links.

External links open in a new tab. In Markdown, write one as HTML (`<a href="…" target="_blank" rel="noopener noreferrer">`) to get the same behaviour.

Share images (`/og/*.png`) are generated at build time for every page.

The home-page map zooms from Canada to the UBC campus. Canada and southwest BC use Natural Earth data; the Vancouver and campus levels use OpenStreetMap data (© OpenStreetMap contributors, ODbL), stored in `src/data/map-zoom.json`.

## Deploy

1. Create a public GitHub repo named **`owen-wangg.github.io`** and push this folder to `main`.
2. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`: resume check, `npm ci`, type check, build, deploy.

The workflow fails on purpose if `public/resume.pdf` is missing, so the Resume link is never broken.

