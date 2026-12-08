/**
 * Site-wide facts. Edit here; everything else reads from this file.
 * Never add a phone number.
 */
export const site = {
  name: 'Owen Wang',
  url: 'https://owen-wangg.github.io',
  location: 'Vancouver, BC',
  email: 'owenwang26@gmail.com',
  /** Drop a new PDF at public/resume.pdf to update it. */
  resume: '/resume.pdf',
  github: 'https://github.com/owen-wangg',
  linkedin: 'https://www.linkedin.com/in/owenwangg',
  /** One line, shown under the name and used as the meta description. */
  tagline:
    'Computer Engineering student at UBC. I build backend and cloud software, most recently secure generative AI apps on AWS.',
  /** The "Now" line. Keep it short and true; update it when it changes. */
  now: 'Software Developer Intern at the UBC Cloud Innovation Centre, working with AWS Solutions Architects.',
  jobTitle: 'Software Developer Intern',
  school: 'University of British Columbia',
} as const;
