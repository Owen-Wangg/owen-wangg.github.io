/**
 * Site-wide facts. Edit here; everything else reads from this file.
 * Never add a phone number.
 */
export const site = {
  name: 'Owen Wang',
  url: 'https://wangy.ca',
  location: 'Vancouver, BC',
  email: 'owenwang26@gmail.com',
  /** Drop a new PDF at public/resume.pdf to update it. */
  resume: '/resume.pdf',
  github: 'https://github.com/owen-wangg',
  linkedin: 'https://www.linkedin.com/in/owenwangg',
  /** Title used on the homepage tab, search results and link previews. */
  title: 'Owen Wang, Computer Engineering Portfolio',
  /** Meta description for search results and link previews (LinkedIn etc.). */
  description:
    'Projects and experience across secure generative AI on AWS, full-stack web apps, and FPGA hardware design.',
  /** One line, shown under the name on the homepage and on its preview image. */
  tagline:
    'Computer Engineering student at UBC. I build backend and cloud software, most recently secure generative AI apps on AWS.',
  /** The "Now" line. Keep it short and true; update it when it changes. */
  now: 'Software Developer Intern at the UBC Cloud Innovation Centre, working with AWS Solutions Architects.',
  /** Shown as a pill in the hero, linking to the contact page. Keep it true. */
  availability: 'Open to SWE internships',
  jobTitle: 'Software Developer Intern',
  school: 'University of British Columbia',
} as const;
