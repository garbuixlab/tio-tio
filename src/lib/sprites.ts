/*
 * Coses que caga el tió, en pixel art 1-bit (coral). «#» = píxel ple, «o» = farcit blanc, «.» = buit.
 * Totes a 12×12 perquè caiguin igual.
 */
export type Sprite = readonly string[];

export const CACA: Sprite = [
  '.....##.....',
  '....#oo#....',
  '.....##.....',
  '...######...',
  '..#oooooo#..',
  '..########..',
  '.#oooooooo#.',
  '.##########.',
  '#oooooooooo#',
  '#oooooooooo#',
  '############',
  '............',
];

export const MANDARINA: Sprite = [
  '......#.....',
  '.....##.##..',
  '....####oo#.',
  '..########..',
  '.#oooooooo#.',
  '#oo#oooooo#.',
  '#oooooooooo#',
  '#oooooooooo#',
  '#oooooooo#o#',
  '.#oooooooo#.',
  '..########..',
  '............',
];

export const CARAMEL: Sprite = [
  '............',
  '............',
  '#.........#.',
  '##..####..##',
  '#o##oooo##o#',
  '#oo#o#o#o#o#',
  '#oo#oo#ooo##',
  '#o##o#o#o#o#',
  '##..####..##',
  '#.........#.',
  '............',
  '............',
];

export const MITJO: Sprite = [
  '...######...',
  '...#oooo#...',
  '...######...',
  '...#oooo#...',
  '...#o##o#...',
  '...#oooo#...',
  '...#oooo#...',
  '...#ooooo#..',
  '.###oooooo#.',
  '#ooooooooo#.',
  '#oooooooo#..',
  '.########...',
];

export const TORRO: Sprite = [
  '............',
  '............',
  '..#########.',
  '.#ooooooo##.',
  '###########.',
  '#o#o#o#o#o#.',
  '#ooooooooo#.',
  '#o#o#o#o#o#.',
  '###########.',
  '............',
  '............',
  '............',
];

export const NEULA: Sprite = [
  '..........##',
  '.........#o#',
  '........#o#.',
  '.......#o#..',
  '......#o#...',
  '.....#o#....',
  '....#o#.....',
  '...#o#......',
  '..#o#.......',
  '.#o#........',
  '###.........',
  '............',
];

export const ESTRELLA: Sprite = [
  '.....##.....',
  '.....##.....',
  '....#oo#....',
  '#####oo#####',
  '.#oooooooo#.',
  '..#oooooo#..',
  '...#oooo#...',
  '..#oo##oo#..',
  '..#o#..#o#..',
  '.##......##.',
  '............',
  '............',
];

export const CARBO: Sprite = [
  '............',
  '............',
  '....####....',
  '..##o###o#..',
  '.#####o####.',
  '.#o#######..',
  '.####o##o##.',
  '..#######...',
  '....###.....',
  '............',
  '............',
  '............',
];

export const DROPS = [
  { id: 'caca', sprite: CACA, says: 'Una caca!' },
  { id: 'mandarina', sprite: MANDARINA, says: 'Una mandarina!' },
  { id: 'caramel', sprite: CARAMEL, says: 'Un caramel!' },
  { id: 'mitjo', sprite: MITJO, says: 'Uns mitjons!' },
  { id: 'torro', sprite: TORRO, says: 'Torró!' },
  { id: 'neula', sprite: NEULA, says: 'Una neula!' },
  { id: 'estrella', sprite: ESTRELLA, says: 'Una estrella!' },
  { id: 'carbo', sprite: CARBO, says: 'Carbó!? Ups…' },
] as const;

/** El regal del disseny, redibuixat sobre la quadrícula (17×19): llaç, tapa i capsa amb la cinta al mig. «o» = farcit. */
export const GIFT: Sprite = [
  '...###.....###...',
  '..#...#...#...#..',
  '..#....#.#....#..',
  '...#...#.#...#...',
  '....###.#.###....',
  '#################',
  '#ooooooo#ooooooo#',
  '#ooooooo#ooooooo#',
  '#ooooooo#ooooooo#',
  '#################',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.#oooooo#oooooo#.',
  '.###############.',
];
