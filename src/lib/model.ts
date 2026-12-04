/** Model compartit entre l'editor i la pàgina de qui rep l'enllaç. */

export const SCENES = ['casa', 'bosc', 'neu', 'nit'] as const;
export type Scene = (typeof SCENES)[number];

/** Mantes: fons + color de les ratlles. */
export const MANTES = [
  { id: 'negra', base: '#FFFDF5', stripe: '#1E1E1A', label: 'Blanca i negra' },
  { id: 'vermella', base: '#B5362C', stripe: '#FFFDF5', label: 'Vermella' },
  { id: 'verda', base: '#5B7A4E', stripe: '#FFFDF5', label: 'Verda' },
  { id: 'mostassa', base: '#D9B26A', stripe: '#B5362C', label: 'Mostassa' },
] as const;

export const FOODS = ['mandarina', 'torro', 'cava', 'llet', 'neules'] as const;
export type Food = (typeof FOODS)[number];

/** Panxa plena: cops de menjar necessaris abans de poder-lo compartir. */
export const BELLY = 5;
export const MESSAGE_MAX = 280;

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
  gift: { url?: string; image?: string; message: string };
}

export const DEFAULT_LOOK: TioLook = { scene: 'casa', manta: 0, lights: true, rug: true };
