import { getCollection, type CollectionEntry } from 'astro:content';

type Project = CollectionEntry<'projects'>;

// The newest solo builds lead, then software for SWE roles, then hardware. Projects listed here
// but not featured lead the "More projects" list.
const order = ['sonderastudio', 'edgeplay', 'nightshift', 'agentvault', 'fitness-tracker', 'arc4-decryption-engine', 'f1tenth-autonomous-car'];
const rank = (id: string) => (order.indexOf(id) === -1 ? order.length : order.indexOf(id));

/** Projects in the order the home page shows them: featured first, then the rest by rank and date. */
export async function orderedProjects(): Promise<{ all: Project[]; featured: Project[]; more: Project[] }> {
  const all = (await getCollection('projects')).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const featured = all.filter((p) => p.data.featured).sort((a, b) => rank(a.id) - rank(b.id));
  const more = all.filter((p) => !p.data.featured).sort((a, b) => rank(a.id) - rank(b.id));
  return { all, featured, more };
}
