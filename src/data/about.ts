/**
 * Personal facts for the About page. Owen confirmed each of these; add to
 * `places` as more come to mind (the map and the count update themselves).
 */

/** Coco's birthday (month is 1-based). */
export const cocoBirthday = { year: 2021, month: 10, day: 7 } as const;

export type IconName =
  | 'paw'
  | 'mountains'
  | 'swim'
  | 'soccer'
  | 'dumbbell'
  | 'plane'
  | 'music'
  | 'controller'
  | 'chart'
  | 'food';

/** Chapters for the scroll walk ("The story so far"), oldest first. */
export const lifeStops: { when: string; title: string; text: string; icon: IconName }[] = [
  { when: 'The start', title: 'Calgary', text: 'Born and raised, with the Rockies an hour away.', icon: 'mountains' },
  { when: 'As a kid', title: 'Soccer', text: 'My first sport, before the pool took over.', icon: 'soccer' },
  { when: 'Ages 12–15', title: 'Club swimming', text: 'Early mornings, long sets, chlorine everywhere.', icon: 'swim' },
  { when: 'Oct 7, 2021', title: 'Coco', text: 'A corgi joined the family and took over the couch.', icon: 'paw' },
  { when: '2023', title: 'Vancouver', text: 'Moved west for Computer Engineering at UBC.', icon: 'plane' },
  { when: 'Now', title: 'The gym', text: 'Traded the pool for the weight room.', icon: 'dumbbell' },
];

/** Home, where the map's flight paths start: Calgary, [longitude, latitude]. */
export const home: [number, number] = [-114.07, 51.05];

/**
 * Places visited, one dot each. `at` is [longitude, latitude], a point inside
 * the place; `id` is the ISO 3166 numeric code used by world-atlas, when the
 * place has its own shape on the 110m map (Hong Kong does not).
 */
export const places: { name: string; at: [number, number]; id?: string }[] = [
  { name: 'Canada', at: [-106.3, 56.1], id: '124' },
  { name: 'United States', at: [-98.6, 39.8], id: '840' },
  { name: 'Mexico', at: [-102.5, 23.6], id: '484' },
  { name: 'Japan', at: [138.3, 36.2], id: '392' },
  { name: 'China', at: [103.8, 35.9], id: '156' },
  { name: 'Hong Kong', at: [114.17, 22.32] },
  { name: 'Taiwan', at: [120.96, 23.7], id: '158' },
  { name: 'France', at: [2.4, 46.6], id: '250' },
  { name: 'Spain', at: [-3.7, 40.2], id: '724' },
  { name: 'Italy', at: [12.6, 42.8], id: '380' },
  { name: 'Jamaica', at: [-77.3, 18.1], id: '388' },
  { name: 'Cayman Islands', at: [-81.25, 19.31] },
  { name: 'Bahamas', at: [-77.35, 25.06], id: '044' },
];

/**
 * Games Owen used to play, grouped by the device he played them on, in
 * roughly the order he got each device. A game can sit under more than one.
 */
export const gameShelf: { device: string; games: string[] }[] = [
  { device: 'Nintendo 3DS', games: ['Mario Kart 7', 'Luigi’s Mansion', 'Super Mario 3D Land'] },
  { device: 'Kinect', games: ['Kinect Adventures', 'Just Dance'] },
  {
    device: 'iPad mini',
    games: [
      'Roblox',
      'Minecraft: Pocket Edition',
      'Terraria',
      'Pixel Gun 3D',
      'Temple Run',
      'Jetpack Joyride',
      'Angry Birds',
      'Where’s My Water?',
      'Bad Piggies',
      'Clash of Clans',
      'Clash Royale',
      'Hay Day',
      'Minion Rush',
    ],
  },
  { device: 'PlayStation', games: ['Plants vs. Zombies: Garden Warfare', 'Rocket League', 'Minecraft', 'Fortnite', 'GTA V'] },
  {
    device: 'Laptop',
    games: ['Fortnite', 'Valorant', 'GTA V', 'Roblox', 'Minecraft', 'The Forest', 'Phasmophobia', 'Devour', 'Lethal Company'],
  },
];
