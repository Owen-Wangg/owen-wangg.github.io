import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** What I did on it. Required so every entry states ownership. */
      role: z.string(),
      /** One sentence with the result. Required: no project without an outcome. */
      outcome: z.string().min(20),
      /** Short, scannable proof points shown as badges (max 3). */
      metrics: z.array(z.string()).max(3).default([]),
      tech: z.array(z.string()).min(1),
      /** Extra skills the project uses, for the skill filter only (not shown in its tech line). */
      skills: z.array(z.string()).optional(),
      liveUrl: z.url().optional(),
      githubUrl: z.url().optional(),
      /** A demo video, e.g. a hackathon submission on YouTube. */
      videoUrl: z.url().optional(),
      featured: z.boolean().default(false),
      /** Start date; used for ordering and the year label. */
      date: z.coerce.date(),
      /** True while still being worked on. */
      ongoing: z.boolean().default(false),
      /** A real screenshot (path relative to the .md file). */
      cover: image().optional(),
      coverAlt: z.string().optional(),
      /** A hand-built diagram component, used when there's no screenshot. */
      diagram: z.enum(['arc4', 'edgeplay', 'f1tenth', 'fitness']).optional(),
      /** An animated architecture diagram shown after the write-up. */
      flow: z.enum(['agentvault']).optional(),
      /** An interactive in-browser demo shown after the write-up. */
      demo: z.enum(['allocator', 'arc4', 'shell', 'agentvault', 'cpu', 'circle', 'baccarat']).optional(),
    }),
});

export const collections = { projects };
