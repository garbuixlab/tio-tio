/** Model compartit entre l'editor i la pàgina de qui rep l'enllaç. */

export const SCENES = ['casa', 'bosc', 'neu', 'nit'] as const;
export type Scene = (typeof SCENES)[number];

/** Mantes: estampats en blanc i negre. L'ordre és l'índex que viatja a l'enllaç. */
export const MANTES = [
  { id: 'diagonals', label: 'Ratlles' },
  { id: 'punts', label: 'Punts' },
  { id: 'escoces', label: 'Escocès' },
  { id: 'quadres', label: 'Quadres' },
] as const;
export type MantaId = (typeof MANTES)[number]['id'];

/** Caràcter del tió: el tranquil es queda quiet; l'actiu s'escapa i s'ha d'encertar. */
export const MODES = ['tranquil', 'actiu'] as const;
export type Mode = (typeof MODES)[number];

export const FOODS = ['mandarina', 'torro', 'cava', 'llet', 'neules'] as const;
export type Food = (typeof FOODS)[number];

/** Cada aliment = un cop que haurà de fer qui rebi el tió. */
export const FOOD_MIN = 1;
export const FOOD_MAX = 10;
export const MESSAGE_MAX = 280;
export const TITLE_MAX = 40;
export const DEFAULT_TITLE = 'Bon Nadal!';
/** Imatges pujades: es redueixen i viatgen dins l'enllaç (sense servidor). */
export const IMAGES_MAX = 3;
export const IMAGE_MAX_SIDE = 320;
export const IMAGE_MAX_CHARS = 40_000;

export interface TioLook {
  scene: Scene;
  manta: number;
  mode: Mode;
}

/** El que viatja dins l'enllaç. */
export interface SharedTio extends TioLook {
  /** Què ha menjat: la quantitat són els cops que caldran. */
  ate: Food[];
  gift: { title?: string; url?: string; images: string[]; message: string };
}

export const DEFAULT_LOOK: TioLook = { scene: 'casa', manta: 0, mode: 'tranquil' };

/** Felicitat (0–4) segons el menjar: més menjar, més content. */
export const happiness = (ate: number) => (ate <= 0 ? 0 : ate <= 2 ? 1 : ate <= 5 ? 2 : ate <= 8 ? 3 : 4);
export const HAPPY_LABEL = ['Té gana', 'Content', 'Feliç', 'Molt feliç', 'Feliç com un tió'] as const;

/** Cops que caldran (com a mínim 1). */
export const hitsFor = (ate: number) => Math.max(FOOD_MIN, Math.min(FOOD_MAX, ate));
