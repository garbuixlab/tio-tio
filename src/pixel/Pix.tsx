import { memo } from 'react';
import { PALETTE, type Sprite } from './sprites';

/**
 * Pinta un sprite dins un <svg> (coordenades en píxels de l'escena).
 * `color`: per als sprites 1-bit («#»); si no, cada caràcter és un color de PALETTE.
 */
/** `fill`: color del farcit «w» (per defecte blanc; a la nit, negre). */
export const Pix = memo(function Pix({ sprite, x = 0, y = 0, color, fill }: { sprite: Sprite; x?: number; y?: number; color?: string; fill?: string }) {
  return (
    <>
      {sprite.flatMap((row, j) =>
        [...row].map((c, i) => {
          if (c === '.') return null;
          const f = c === '#' ? color : c === 'w' && fill ? fill : PALETTE[c];
          return f ? <rect key={`${i},${j}`} x={x + i} y={y + j} width="1.02" height="1.02" fill={f} /> : null;
        }),
      )}
    </>
  );
});

/** Cursor en forma de pal (SVG en data URL, a 2×). */
export function spriteCursor(sprite: Sprite, hotX: number, hotY: number): string {
  const rects = sprite
    .flatMap((row, j) => [...row].map((c, i) => (c === '.' ? '' : `<rect x='${i * 2}' y='${j * 2}' width='2' height='2' fill='${PALETTE[c]}'/>`)))
    .join('');
  const w = sprite[0].length * 2;
  const h = sprite.length * 2;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' shape-rendering='crispEdges'>${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hotX} ${hotY}, pointer`;
}
