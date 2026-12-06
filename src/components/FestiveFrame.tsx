/*
 * Marc nadalenc, només blau i sobre la retícula (cel·les de `p` px):
 * una franja de punt de creu (escacat de 2 files), una fila buida i una línia sòlida.
 * El marc ocupa l'espai que li donen i s'ajusta a un nombre sencer de cel·les.
 * `children` rep la mida interior (px) perquè el contingut s'hi pugui encaixar.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useSize } from './PixelArt';

const BLUE = '#A9D6EF';
/** Cel·les de vora: escacat (2) + buit (1) + línia (1); després, `PAD` de marge interior. */
const BAND = 2;
const LINE_AT = 3;
const BORDER = 4;
const PAD = 2;
export const FRAME_INSET = BORDER + PAD;

/** Camí de la vora en cel·les, per a un marc de cols×rows. */
function framePath(cols: number, rows: number) {
  let d = '';
  const cell = (x: number, y: number) => (d += `M${x} ${y}h1v1h-1z`);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const inBand = x < BAND || y < BAND || x >= cols - BAND || y >= rows - BAND;
      if (inBand && (x + y) % 2 === 0) cell(x, y);
    }
  // Línia sòlida (un rectangle d'1 cel·la de gruix)
  const a = LINE_AT;
  const w = cols - 2 * a;
  const h = rows - 2 * a;
  d += `M${a} ${a}h${w}v${h}h${-w}z M${a + 1} ${a + 1}v${h - 2}h${w - 2}v${2 - h}z`;
  return d;
}

export default function FestiveFrame({
  children,
  p = 4,
  className = '',
}: {
  children: (inner: { w: number; h: number }) => ReactNode;
  p?: number;
  className?: string;
}) {
  const [ref, size] = useSize<HTMLDivElement>();
  const cols = Math.floor(size.w / p);
  const rows = Math.floor(size.h / p);
  const ok = cols > 2 * FRAME_INSET && rows > 2 * FRAME_INSET;
  // El text de sobre pot deixar el marc a mig píxel: el desplacem fins al píxel sencer perquè la retícula quedi neta.
  const box = useRef<HTMLDivElement>(null);
  const [nudge, setNudge] = useState({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const fx = r.left - nudge.x;
    const fy = r.top - nudge.y;
    const n = { x: Math.round(fx) - fx, y: Math.round(fy) - fy };
    if (Math.abs(n.x - nudge.x) > 0.01 || Math.abs(n.y - nudge.y) > 0.01) setNudge(n);
  });
  return (
    <div ref={ref} className={`flex items-start justify-center ${className}`}>
      {ok && (
        <div ref={box} className="relative" style={{ width: cols * p, height: rows * p, transform: `translate(${nudge.x}px, ${nudge.y}px)` }}>
          <svg viewBox={`0 0 ${cols} ${rows}`} shapeRendering="crispEdges" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <path d={framePath(cols, rows)} fill={BLUE} fillRule="evenodd" />
          </svg>
          <div className="absolute" style={{ inset: FRAME_INSET * p }}>
            {children({ w: (cols - 2 * FRAME_INSET) * p, h: (rows - 2 * FRAME_INSET) * p })}
          </div>
        </div>
      )}
    </div>
  );
}
