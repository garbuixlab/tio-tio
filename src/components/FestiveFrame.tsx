/*
 * Marc nadalenc, només blau i sobre la retícula (cel·les de `p` px), quadrat (1:1).
 * Vora de jersei de Nadal: línia · buit · sanefa de creus («+» i «×» alternades, «×» als cantons) · buit · línia.
 * La mida es tria perquè la sanefa quedi simètrica i tanqui justa a cada cantó.
 * `children` rep la mida interior (px) perquè el contingut s'hi pugui encaixar.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { runsPath, useSize } from './PixelArt';

const BLUE = '#A9D6EF';
const BORDER = 7; // gruix de la vora, en cel·les
const PAD = 1; // marge interior
export const FRAME_INSET = BORDER + PAD;

const PLUS = ['.#.', '###', '.#.'];
const CROSS = ['#.#', '.#.', '#.#'];

/** Costat (en cel·les) més gran que hi cap i que fa la sanefa simètrica: 15 + 8·m. */
export function frameSide(maxCells: number) {
  return maxCells < 15 ? 0 : 15 + 8 * Math.floor((maxCells - 15) / 8);
}

/** Les files del marc (n×n) com a sprite. */
function frameRows(n: number) {
  const g = Array.from({ length: n }, () => Array<string>(n).fill('.'));
  const set = (x: number, y: number) => (g[y][x] = '#');
  // Línies exterior (0) i interior (6)
  for (const o of [0, BORDER - 1])
    for (let i = o; i < n - o; i++) {
      set(i, o);
      set(i, n - 1 - o);
      set(o, i);
      set(n - 1 - o, i);
    }
  // Sanefa: motius de 3×3 cada 4 cel·les al llarg de l'anell (de 2 a n-3), alternant × i +; els cantons són ×.
  const stamp = (m: string[], x: number, y: number) => m.forEach((r, j) => [...r].forEach((c, i) => c === '#' && set(x + i, y + j)));
  const last = n - 5;
  for (let k = 0, x = 2; x <= last; k++, x += 4) {
    const m = k % 2 === 0 ? CROSS : PLUS;
    stamp(m, x, 2);
    stamp(m, x, last);
    stamp(m, 2, x);
    stamp(m, last, x);
  }
  return g.map((r) => r.join(''));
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
  const n = frameSide(Math.min(Math.floor(size.w / p), Math.floor(size.h / p)));
  const ok = n > 2 * FRAME_INSET;
  // El text de sobre pot deixar el marc a mig píxel: el desplacem fins al píxel sencer perquè la retícula quedi neta.
  const box = useRef<HTMLDivElement>(null);
  const [nudge, setNudge] = useState({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const fx = r.left - nudge.x;
    const fy = r.top - nudge.y;
    const d = { x: Math.round(fx) - fx, y: Math.round(fy) - fy };
    if (Math.abs(d.x - nudge.x) > 0.01 || Math.abs(d.y - nudge.y) > 0.01) setNudge(d);
  });
  const inner = (n - 2 * FRAME_INSET) * p;
  return (
    <div ref={ref} className={`flex items-start justify-center ${className}`}>
      {ok && (
        <div ref={box} className="relative" style={{ width: n * p, height: n * p, transform: `translate(${nudge.x}px, ${nudge.y}px)` }}>
          <svg viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <path d={runsPath(frameRows(n))} fill={BLUE} />
          </svg>
          <div className="absolute" style={{ inset: FRAME_INSET * p }}>
            {children({ w: inner, h: inner })}
          </div>
        </div>
      )}
    </div>
  );
}
