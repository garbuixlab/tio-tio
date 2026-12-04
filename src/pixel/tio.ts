/* Peces del tió compartides entre l'escena i el joc. */
import type { MantaId } from '../lib/model';
import { TIO_IDLE, TIO_LOG, TIO_STRIPES, type Sprite } from './sprites';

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


/** Canvia la boca del tió (línies de 2 px com el dibuix): seriosa, somriure (original) o somriure ample. */
function withMouth(base: Sprite, kind: 'flat' | 'big'): Sprite {
  const g = base.map((r) => [...r]);
  for (let y = 29; y < 36; y++) for (let x = 14; x < 27; x++) if (g[y]?.[x] === '#') g[y][x] = '.';
  const block = (x: number, y: number, w = 2, h = 2) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[y + j][x + i] = '#';
  };
  if (kind === 'flat') block(16, 32, 9, 2);
  else {
    block(14, 30);
    block(25, 30);
    block(15, 32);
    block(24, 32);
    block(16, 34, 10, 2);
  }
  return g.map((r) => r.join(''));
}

/** Cara segons la felicitat (0–4): 0 seriós, 1–2 somriure del dibuix, 3–4 somriure ample. */
export const FACES: Sprite[] = [withMouth(TIO_IDLE, 'flat'), TIO_IDLE, TIO_IDLE, withMouth(TIO_IDLE, 'big'), withMouth(TIO_IDLE, 'big')];
