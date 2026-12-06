import { memo } from 'react';
import type { Sprite } from '../lib/sprites';

/** Pinta un sprite 1-bit com a SVG (coral + farcit blanc). */
export const Pix = memo(function Pix({ sprite, className = '', color = '#FF716C', fill = '#FFF8EB' }: { sprite: Sprite; className?: string; color?: string; fill?: string }) {
  const w = sprite[0].length;
  const h = sprite.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" className={`pixelated ${className}`} aria-hidden>
      {sprite.flatMap((row, j) =>
        [...row].map((c, i) => (c === '.' ? null : <rect key={`${i},${j}`} x={i} y={j} width="1.01" height="1.01" fill={c === '#' ? color : fill} />)),
      )}
    </svg>
  );
});
