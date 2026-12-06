/** Model compartit: el que configura qui envia i el que viatja dins l'enllaç. */

const svg = (name: string) => `/SVG/${encodeURIComponent(name)}.svg`;

/** Tions disponibles. L'ordre és l'índex que viatja a l'enllaç: no el canviïs, afegeix al final. */
/** `px`: mida d'un píxel del dibuix, en unitats del SVG. `eyes`: caixes dels ulls [x, y, amplada, alçada] en unitats del SVG, per tancar-los quan el piquen.
 *  `wake` (opcional): en lloc de tancar els ulls, tapa `hide` i pinta `draw` (caixes en unitats del SVG). */
export const TIOS = [
  { id: 'classic', px: 6, label: 'El clàssic', src: svg('tio-classic'), w: 330, h: 222, eyes: [[54, 90, 6, 12], [84, 102, 6, 12]] },
  { id: 'parenoel', px: 6, label: 'El Pare Noel', src: svg('tio-parenoel'), w: 330, h: 222, eyes: [[36, 102, 6, 6], [72, 102, 6, 6]] },
  { id: 'ulleres', px: 6, label: 'L’ulleres', src: svg('tio-ulleres'), w: 330, h: 222, eyes: [[36, 96, 12, 12], [84, 96, 12, 12]] },
  // Ja dorm: quan el piques es desperta (treu les ZZZ i obre els ulls) en lloc de tancar-los.
  {
    id: 'dormit',
    px: 6,
    label: 'El dormilega',
    src: svg('tio-dormit'),
    w: 330,
    h: 222,
    eyes: [],
    zzz: [132, 0, 78, 42], // caixa de les ZZZ (unitats del SVG)
    wake: {
      hide: [[132, 0, 78, 42], [42, 102, 18, 6], [78, 108, 18, 6]], // ZZZ i els ulls tancats
      draw: [[48, 96, 6, 12], [84, 102, 6, 12]], // ulls oberts
    },
  },
] as const;

export const STICK_SRC = svg('wooden-stick');
export const FLAKE_SRC = svg('Group 59');
export const GIFT_SRC = svg('Group 82');
/** Logo de Garbuix en coral, per signar la postal. */
export const GARBUIX_SRC = '/garbuix.png';
export const GARBUIX_RATIO = 632 / 134;

export const TITLE_MAX = 54;
export const MESSAGE_MAX = 240;
/** Màxim de línies del text de detall (salts de línia), perquè la postal sempre es pugui compondre. */
export const MESSAGE_LINES = 6;
/** Retalla a MESSAGE_LINES línies i treu les línies buides repetides. */
export const limitLines = (s: string) =>
  s
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .slice(0, MESSAGE_LINES)
    .join('\n');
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
