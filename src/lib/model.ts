/** Model compartit entre l'editor i la pàgina de qui rep l'enllaç. */

export const SCENES = ['casa', 'bosc', 'neu', 'nit'] as const;
export type Scene = (typeof SCENES)[number];

/** Mantes: estampats en blanc i negre (no colors). L'ordre és l'índex que viatja a l'enllaç. */
export const MANTES = [
  { id: 'diagonals', label: 'Ratlles diagonals' },
  { id: 'rectes', label: 'Ratlles rectes' },
  { id: 'punts', label: 'Punts' },
  { id: 'quadres', label: 'Quadres' },
] as const;
export type MantaId = (typeof MANTES)[number]['id'];

export const FOODS = ['mandarina', 'torro', 'cava', 'llet', 'neules'] as const;
export type Food = (typeof FOODS)[number];

/** Panxa plena: cops de menjar necessaris abans de poder-lo compartir. */
export const BELLY = 5;
export const MESSAGE_MAX = 280;
export const CODE_MAX = 40;
/** Imatge pujada: es redueix i viatja dins l'enllaç (sense servidor). */
export const IMAGE_MAX_SIDE = 360;
export const IMAGE_MAX_CHARS = 60_000;

export interface TioLook {
  scene: Scene;
  manta: number;
  lights: boolean;
  rug: boolean;
}

/** El que viatja dins l'enllaç. */
export interface SharedTio extends TioLook {
  /** Què ha menjat (per a les frases del tió). */
  ate: Food[];
  gift: { url?: string; image?: string; code?: string; message: string };
}

export const DEFAULT_LOOK: TioLook = { scene: 'casa', manta: 0, lights: false, rug: false };
