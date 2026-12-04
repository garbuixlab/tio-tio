/* Peces del tió compartides entre l'escena i el joc. */
import type { MantaId } from '../lib/model';
import { TIO_LOG, TIO_STRIPES, type Sprite } from './sprites';

/**
 * Estampats de la manta, generats dins la forma de la manta del dibuix (TIO_LOG), amb línies de 2 px
 * com el contorn: diagonals (les originals), rectes, punts i quadres.
 */
const pattern = (test: (x: number, y: number) => boolean): Sprite => TIO_LOG.map((row, y) => [...row].map((c, x) => (c === '#' && test(x, y) ? '#' : '.')).join(''));
export const PATTERNS: Record<MantaId, Sprite> = {
  diagonals: TIO_STRIPES,
  rectes: pattern((_, y) => y % 6 < 2),
  punts: pattern((x, y) => y % 6 < 2 && (x + (Math.floor(y / 6) % 2) * 3) % 6 < 2),
  quadres: pattern((x, y) => x % 6 < 2 || y % 6 < 2),
};

