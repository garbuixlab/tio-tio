/** Model compartit: el que configura qui envia i el que viatja dins l'enllaç. */

const svg = (name: string) => `/SVG/${encodeURIComponent(name)}.svg`;

/** Tions disponibles. L'ordre és l'índex que viatja a l'enllaç: no el canviïs, afegeix al final. */
export const TIOS = [
  { id: 'classic', label: 'El clàssic', src: svg('Group 20'), w: 198, h: 137 },
  { id: 'barba', label: 'El barbut', src: svg('tio-barba'), w: 195, h: 141 },
  { id: 'ulleres', label: 'L’ulleres', src: svg('tio-ulleres'), w: 190, h: 133 },
  { id: 'quadres', label: 'El de quadres', src: svg('tio-quadres'), w: 190, h: 140 },
  { id: 'nadal', label: 'El de Nadal', src: svg('tio-nadal'), w: 191, h: 141 },
] as const;

export const STICK_SRC = svg('wooden-stick');
export const FLAKE_SRC = svg('Group 59');
export const GIFT_SRC = svg('Group 82');

export const TITLE_MAX = 54;
export const MESSAGE_MAX = 240;
export const NAME_MAX = 40;
export const HITS_MIN = 1;
export const HITS_MAX = 50;
export const HITS_DEFAULT = 10;
export const SCALE_MIN = 0.6;
export const SCALE_MAX = 1.4;

export interface Gift {
  title: string;
  message: string;
  from: string;
  hits: number;
  tio: number;
  /** Mida del títol (multiplicador sobre la mida automàtica). */
  scale: number;
}

export const EMPTY_GIFT: Gift = { title: '', message: '', from: '', hits: HITS_DEFAULT, tio: 0, scale: 1 };

export const PLACEHOLDER_TITLE = 'Escriu aquí el teu títol pel seu regal';
export const PLACEHOLDER_MESSAGE = 'Escriu aquí el text que vulguis per acompanyar el val de regal';

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
