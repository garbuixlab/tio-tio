/*
 * Marc nadalenc (la «manta» del tió), d'un sol color i sobre la retícula (cel·les de `p` px): fa tota l'amplada i és quadrat (1:1) si hi cap.
 * Vora de jersei de Nadal: línia · buit · sanefa de motius alternats (el primer, als cantons) · buit · línia.
 * Cada manta (FRAMES) té el seu color i la seva parella de motius.
 * Els motius es reparteixen igual a cada costat perquè la sanefa sigui simètrica i tanqui amb × a cada cantó.
 * `children` rep la mida interior (px) perquè el contingut s'hi pugui encaixar.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { runsPath, useSize } from './PixelArt';
import { FRAMES } from '../lib/model';
const BORDER = 7; // gruix de la vora, en cel·les
const PAD = 1; // marge interior
export const FRAME_INSET = BORDER + PAD;

const PLUS = ['.#.', '###', '.#.'];
const CROSS = ['#.#', '.#.', '#.#'];
const DIAMOND = ['.#.', '#.#', '.#.'];
const DOT = ['...', '.#.', '...'];
const RING = ['###', '#.#', '###'];
const CORNERS = ['#.#', '...', '#.#'];
/** Parella de motius de cada manta (el primer va als cantons), en el mateix ordre que FRAMES. */
const MOTIFS: [string[], string[]][] = [
  [CROSS, PLUS], // blau cel: creus
  [DIAMOND, DOT], // verd: rombes i punts, com una garlanda
  [RING, PLUS], // mandarina: quadres i creus
  [CORNERS, DIAMOND], // lila: estrelles de punts i rombes
];
export const frameColor = (v = 0) => (FRAMES[v] ?? FRAMES[0]).color;

/** Posicions dels motius al llarg d'un costat de n cel·les: de 2 a n-5, en nombre senar (× als dos extrems), repartits igual. */
function motifPos(n: number) {
  const span = n - 7;
  let k = Math.floor(span / 4) + 1;
  if (k % 2 === 0) k -= 1;
  if (k < 2) return [2];
  return Array.from({ length: k }, (_, i) => 2 + Math.round((i * span) / (k - 1)));
}

/** Les files del marc (cols×rows) com a sprite. */
export function frameRows(cols: number, rows: number, variant = 0) {
  const [A, B] = MOTIFS[variant] ?? MOTIFS[0];
  const g = Array.from({ length: rows }, () => Array<string>(cols).fill('.'));
  const set = (x: number, y: number) => (g[y][x] = '#');
  // Línies exterior (0) i interior (6)
  for (const o of [0, BORDER - 1]) {
    for (let x = o; x < cols - o; x++) (set(x, o), set(x, rows - 1 - o));
    for (let y = o; y < rows - o; y++) (set(o, y), set(cols - 1 - o, y));
  }
  // Sanefa de 3×3 alternant × i +; els cantons són ×.
  const stamp = (m: string[], x: number, y: number) => m.forEach((r, j) => [...r].forEach((c, i) => c === '#' && set(x + i, y + j)));
  motifPos(cols).forEach((x, k) => {
    const m = k % 2 === 0 ? A : B;
    stamp(m, x, 2);
    stamp(m, x, rows - 5);
  });
  motifPos(rows).forEach((y, k) => {
    const m = k % 2 === 0 ? A : B;
    stamp(m, 2, y);
    stamp(m, cols - 5, y);
  });
  return g.map((r) => r.join(''));
}

/** Una tira de la sanefa (7 files: línia · buit · motius · buit · línia), per a les mostres del selector de mantes. */
export function bandRows(cols: number, variant = 0) {
  const [A, B] = MOTIFS[variant] ?? MOTIFS[0];
  const g = Array.from({ length: BORDER }, () => Array<string>(cols).fill('.'));
  for (let x = 0; x < cols; x++) (g[0][x] = '#'), (g[BORDER - 1][x] = '#');
  // Motius cada 4 cel·les, centrats a la tira.
  const n = Math.max(1, Math.floor((cols - 1) / 4));
  const x0 = Math.floor((cols - (n * 4 - 1)) / 2);
  for (let k = 0, x = x0; k < n; k++, x += 4) {
    (k % 2 === 0 ? A : B).forEach((r, j) => [...r].forEach((c, i) => c === '#' && (g[2 + j][x + i] = '#')));
  }
  return g.map((r) => r.join(''));
}

export default function FestiveFrame({
  children,
  p = 4,
  className = '',
  ratio,
  variant = 0,
  style,
}: {
  children: (inner: { w: number; h: number }) => ReactNode;
  style?: CSSProperties;
  p?: number;
  className?: string;
  /** Proporció fixa de l'interior (alçada / amplada), p. ex. 16/9 per a una pantalla de mòbil: el marc s'hi ajusta sencer. */
  ratio?: number;
  /** Manta: índex de FRAMES. */
  variant?: number;
}) {
  const [ref, size] = useSize<HTMLDivElement>();
  let cols: number;
  let rows: number;
  if (ratio) {
    // L'interior més gran amb aquesta proporció que hi cap.
    const I2 = 2 * FRAME_INSET;
    const ic = Math.max(0, Math.min(Math.floor(size.w / p) - I2, Math.floor((Math.floor(size.h / p) - I2) / ratio)));
    cols = ic + I2;
    rows = Math.round(ic * ratio) + I2;
  } else {
    // Tota l'amplada de la retícula; quadrat (1:1) si l'alçada ho permet.
    cols = Math.floor(size.w / p);
    rows = Math.min(cols, Math.floor(size.h / p));
  }
  const ok = cols > 2 * FRAME_INSET + 4 && rows > 2 * FRAME_INSET + 4;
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
  return (
    // El marc no empeny l'alçada del contenidor (va en absolut): així el contenidor pot créixer o encongir-se sense bucles.
    <div ref={ref} className={`relative ${className}`} style={style}>
      {ok && (
        <div
          ref={box}
          className="absolute top-0"
          style={{ left: Math.floor((size.w - cols * p) / 2), width: cols * p, height: rows * p, transform: `translate(${nudge.x}px, ${nudge.y}px)` }}
        >
          <svg viewBox={`0 0 ${cols} ${rows}`} shapeRendering="crispEdges" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            <path d={runsPath(frameRows(cols, rows, variant))} fill={frameColor(variant)} />
          </svg>
          <div className="absolute" style={{ inset: FRAME_INSET * p }}>
            {children({ w: (cols - 2 * FRAME_INSET) * p, h: (rows - 2 * FRAME_INSET) * p })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Marc de pàgina: el mateix marc, a sang a tota la finestra i sobre la retícula de la pàgina.
 * El contingut va a dins (amb la seva alçada a `--fh`, perquè les pàgines s'hi ajustin sense scroll).
 */
export function PageFrame({ children, p, variant = 0 }: { children: ReactNode; p: number; variant?: number }) {
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);
  useLayoutEffect(() => {
    const on = () => (setVw(window.innerWidth), setVh(window.innerHeight));
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const cols = Math.floor(vw / p);
  const rows = Math.floor(vh / p);
  const ox = Math.floor((vw - cols * p) / 2);
  const oy = Math.floor((vh - rows * p) / 2);
  const inset = FRAME_INSET * p;
  const innerH = rows * p - 2 * inset;
  return (
    <div className="fixed inset-0">
      <svg viewBox={`0 0 ${cols} ${rows}`} shapeRendering="crispEdges" className="pointer-events-none absolute" style={{ left: ox, top: oy, width: cols * p, height: rows * p }} aria-hidden>
        <path d={runsPath(frameRows(cols, rows, variant))} fill={frameColor(variant)} />
      </svg>
      <div
        className="absolute overflow-y-auto overflow-x-hidden"
        style={{ left: ox + inset, top: oy + inset, width: cols * p - 2 * inset, height: innerH, ['--fh' as string]: `${innerH}px` }}
      >
        {children}
      </div>
    </div>
  );
}
