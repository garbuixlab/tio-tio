/*
 * Escena del tió en punt de creu: fons ocre llis amb retícula i totes les il·lustracions fetes de creus,
 * sempre sobre una cel·la de la retícula (també el que es mou: el tió actiu, el que cau, els flocs i el pal).
 * Mateixa interfície que Scene.tsx; omple el contenidor afegint cel·les pels costats i per dalt (no retalla).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { MANTES, type TioLook } from '../lib/model';
import type { Drop, Mood } from './Scene';
import { PAL } from './sprites';
import type { Sprite } from './sprites';
import {
  AVET_X,
  CACA_X,
  CARAMEL_X,
  ESTEL_X,
  ESTRELLA_X,
  EYES_X_CLOSED,
  EYES_X_OPEN,
  EYES_X_OUCH,
  FINESTRA_X,
  FLOC_X,
  LLUNA_X,
  MANTA_X_DIAGONALS,
  MANTA_X_ESCOCES,
  MANTA_X_PUNTS,
  MANTA_X_QUADRES,
  MOUTH_X_BIG,
  MOUTH_X_CHEW,
  MOUTH_X_FLAT,
  MOUTH_X_SMILE,
  REGALET_X,
  REGAL_X,
  RELLOTGE_X,
  TIO_X_BODY,
  TIO_X_FILL,
  TIO_X_H,
  TIO_X_W,
} from './stitchSprites';

/** Dos tons de vermell: tela clara i fil fosc. */
export const OCRE = '#F2CDB4';
export const FIL = '#B8160F';

/** Bloc mínim que sempre es veu (cel·les): tió a l'esquerra, zona lliure a la dreta per al que cau. */
/** Postal horitzontal 4:3: retícula fixa de 176×132 cel·les. */
const BASE_W = 176;
const BASE_H = 132;
const TIO_OX = Math.floor((BASE_W - 64) / 2); // tió centrat
const DX_MAX = 6; // l'actiu es mou ±6 cel·les al voltant del centre
/** Vora de punt de creu (com les postals brodades): cadena de rombes entre dues files de punts. */
const BAND = ['#..#..', '..#...', '.#.#..', '#...#.', '.#.#..', '..#...', '#..#..'];
const INSET = 2;

/** Contorn del pal antic (només les cel·les «#»). */
const PAL_OUTLINE: Sprite = PAL.map((r) => r.replace(/[^#]/g, '.'));

const MANTA: Record<string, Sprite> = { diagonals: MANTA_X_DIAGONALS, punts: MANTA_X_PUNTS, escoces: MANTA_X_ESCOCES, quadres: MANTA_X_QUADRES };
const MOUTHS = [MOUTH_X_FLAT, MOUTH_X_SMILE, MOUTH_X_SMILE, MOUTH_X_BIG, MOUTH_X_BIG];
const DROP: Record<Drop['kind'], Sprite> = { estrella: ESTRELLA_X, caramel: CARAMEL_X, regalet: REGALET_X, caca: CACA_X, regal: REGAL_X };

/** Camí SVG de les creus d'un sprite (en cel·les, a l'origen). Es guarda per sprite. */
const cache = new WeakMap<Sprite, string>();
function crosses(sp: Sprite) {
  let d = cache.get(sp);
  if (d) return d;
  const p: string[] = [];
  sp.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] === '#') p.push(`M${i + 0.17} ${j + 0.17}L${i + 0.83} ${j + 0.83}M${i + 0.83} ${j + 0.17}L${i + 0.17} ${j + 0.83}`);
  });
  d = p.join('');
  cache.set(sp, d);
  return d;
}
const fillCache = new WeakMap<Sprite, string>();
function cellsPath(sp: Sprite) {
  let d = fillCache.get(sp);
  if (d) return d;
  const p: string[] = [];
  sp.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') p.push(`M${i} ${j}h1v1h-1z`);
  });
  d = p.join('');
  fillCache.set(sp, d);
  return d;
}

/** Sprite en creus a la cel·la (x, y). `flip`: mirall horitzontal. */
function X({ sp, x, y, flip = false, color = FIL }: { sp: Sprite; x: number; y: number; flip?: boolean; color?: string }) {
  const t = flip ? `translate(${x + sp[0].length} ${y}) scale(-1 1)` : `translate(${x} ${y})`;
  return <path transform={t} d={crosses(sp)} stroke={color} strokeWidth={0.2} strokeLinecap="round" fill="none" />;
}

/** Arbre de punt de creu (motiu de la referència): rombe a dalt, nivells de 5 files i tronc d'una creu. */
const TREE_TOP = ['.....#.....', '....#.#....', '.....#.....'];
const TREE_LEVEL = ['#.#..#..#.#', '.#..#.#..#.', '#.#..#..#.#', '...#...#...', '....#.#....'];
const treeCache = new Map<string, Sprite>();
function treeSprite(levels: number, trunk: number): Sprite {
  const k = `${levels}-${trunk}`;
  const hit = treeCache.get(k);
  if (hit) return hit;
  const rows: string[] = [...TREE_TOP];
  for (let i = 0; i < levels; i++) rows.push(...TREE_LEVEL);
  for (let i = 0; i < trunk; i++) rows.push('.....#.....');
  treeCache.set(k, rows);
  return rows;
}

const CSS = `
@keyframes x-fall { from { transform: translateY(-34px) } to { transform: none } }
@keyframes x-snow { from { transform: translateY(0) } to { transform: translateY(var(--fall)) } }
@keyframes x-blink { 0%, 55% { opacity: 1 } 56%, 100% { opacity: .2 } }
`;

function Backdrop({ scene, ox, g, cols, rows, busy, busyTop }: { scene: TioLook['scene']; ox: number; g: number; cols: number; rows: number; busy: [number, number]; busyTop: number }) {
  const reduce = useReducedMotion();
  if (scene === 'casa')
    return (
      <>
        <X sp={FINESTRA_X} x={cols - 32} y={g - 64} />
        <X sp={RELLOTGE_X} x={24} y={g - 62} />
      </>
    );
  if (scene === 'bosc') {
    // Fila d'arbres alineats per dalt. Els que queden sobre el tió (o on cau el regal) s'acaben abans per deixar-li espai.
    const top = 11;
    const out: { x: number; sp: Sprite }[] = [];
    const left = 10;
    const right = cols - 10;
    const n = Math.floor((right - left + 2) / 13);
    const start = left + Math.floor((right - left - (n * 13 - 2)) / 2);
    for (let i = 0; i < n; i++) {
      const x = start + i * 13;
      const blocked = x + 11 > busy[0] && x < busy[1];
      const bottom = blocked ? busyTop - 3 : g;
      const h = bottom - top;
      const trunkMin = blocked ? 4 : 10;
      const levels = Math.max(1, Math.floor((h - 3 - trunkMin) / 5));
      out.push({ x, sp: treeSprite(levels, h - 3 - levels * 5) });
    }
    return (
      <>
        {out.map(({ x, sp }) => (
          <X key={x} sp={sp} x={x} y={top} />
        ))}
      </>
    );
  }
  if (scene === 'neu') {
    const xs: number[] = [];
    for (let x = 14, i = 0; x < cols - 18; x += 13, i++) xs.push(x + (i % 3) * 2);
    return (
      <>
        {xs.map((x, i) => (
          <g
            key={x}
            style={
              reduce
                ? { transform: `translateY(${(i * 13) % (g - 6)}px)` }
                : ({ '--fall': `${rows - 22}px`, animation: `x-snow ${7 + (i % 4)}s steps(${rows - 22}) ${-i * 1.3}s infinite` } as CSSProperties)
            }
          >
            <X sp={FLOC_X} x={x} y={11} />
          </g>
        ))}
      </>
    );
  }
  return (
    <>
      <X sp={LLUNA_X} x={cols - 30} y={g - 66} />
      {[
        [cols - 50, g - 72],
        [cols - 24, g - 40],
        [18, g - 30],
        [Math.floor(cols / 2) - 2, g - 72],
        [28, g - 62],
      ].map(([x, y], i) => (
        <g key={i} style={reduce ? undefined : { animation: `x-blink ${1.7 + i * 0.35}s steps(1) infinite` }}>
          <X sp={ESTEL_X} x={x} y={y} />
        </g>
      ))}
    </>
  );
}

interface Props {
  look: TioLook;
  mood?: Mood;
  hitKey?: number;
  drops?: Drop[];
  onHit?: (onTio: boolean, dodged?: boolean) => void;
  happy?: number;
  onGift?: () => void;
  label: string;
  className?: string;
}

export default function StitchScene({ look, mood = 'idle', hitKey = 0, drops = [], onHit, onGift, label, className = '', happy = 2 }: Props) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Retícula: mida de cel·la perquè hi càpiga el bloc base; la resta de l'espai s'omple amb més cel·les.
  const cell = size.w && size.h ? Math.min(size.w / BASE_W, size.h / BASE_H) : 8;
  const cols = BASE_W;
  const rows = BASE_H;
  const ox = 0;
  const TY = Math.floor((rows - TIO_X_H) / 2); // tió centrat verticalment
  const g = TY + TIO_X_H; // fila on reposa
  const TX = ox + TIO_OX;

  // Tió actiu: salta de cel·la en cel·la; esquiva ~30 % dels cops que l'encerten (mai més de 2 seguits).
  const active = look.mode === 'actiu';
  const [dx, setDx] = useState(0);
  const [steps, setSteps] = useState(1);
  const dodges = useRef(0);
  const moveTo = (n: number) =>
    setDx((d) => {
      setSteps(Math.max(1, Math.abs(n - d)));
      return n;
    });
  useEffect(() => {
    if (!active) return void setDx(0);
    let t = 0;
    const move = () => {
      setDx((d) => {
        let n = Math.floor(Math.random() * (DX_MAX * 2 + 1)) - DX_MAX;
        if (Math.abs(n - d) < 3) n = d > 0 ? -DX_MAX : DX_MAX;
        setSteps(Math.max(1, Math.abs(n - d)));
        return n;
      });
      t = window.setTimeout(move, 800 + Math.random() * 700);
    };
    t = window.setTimeout(move, 500);
    return () => window.clearTimeout(t);
  }, [active]);

  // Parpelleig, mastegar i cop
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let t = 0;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 150);
        loop();
      }, 2600 + Math.random() * 2400);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);
  const [chewOpen, setChewOpen] = useState(false);
  useEffect(() => {
    if (mood !== 'chew') return void setChewOpen(false);
    const i = window.setInterval(() => setChewOpen((o) => !o), 180);
    return () => window.clearInterval(i);
  }, [mood]);
  const [hit, setHit] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    setHit(true);
    const t = window.setTimeout(() => setHit(false), 220);
    return () => window.clearTimeout(t);
  }, [hitKey]);

  // Pal que segueix el punter, sempre en una cel·la
  const [ptr, setPtr] = useState({ x: 0, y: 0, on: false });
  const [strike, setStrike] = useState(0);
  const [striking, setStriking] = useState(false);
  const toCell = (e: PointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: Math.floor(p.x), y: Math.floor(p.y) };
  };
  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!onHit || e.button !== 0) return;
    const c = toCell(e);
    const x0 = TX + dx;
    let onTio = !active || (c.x >= x0 - 2 && c.x <= x0 + TIO_X_W + 1 && c.y >= TY - 2 && c.y <= g);
    let dodged = false;
    if (active && onTio) {
      if (dodges.current < 2 && Math.random() < 0.3) {
        dodged = true;
        onTio = false;
        dodges.current += 1;
        moveTo(dx > 0 ? -DX_MAX : DX_MAX);
      } else dodges.current = 0;
    }
    setPtr({ ...c, on: true });
    setStrike((k) => k + 1);
    onHit(onTio, dodged);
  };
  useEffect(() => {
    if (!strike) return;
    setStriking(true);
    const a = window.setTimeout(() => setStriking(false), 140);
    const b = window.setTimeout(() => setPtr((p) => (window.matchMedia('(pointer: coarse)').matches ? { ...p, on: false } : p)), 700);
    return () => (window.clearTimeout(a), window.clearTimeout(b));
  }, [strike]);

  const eyes = hit ? EYES_X_OUCH : blink || mood === 'sleep' ? EYES_X_CLOSED : EYES_X_OPEN;
  const mouth = mood === 'chew' && chewOpen ? MOUTH_X_CHEW : hit ? MOUTH_X_FLAT : MOUTHS[happy] ?? MOUTH_X_SMILE;
  const manta = MANTA[MANTES[look.manta]?.id ?? 'diagonals'];
  // El que caga cau a l'espai buit de sota el tió: el regal al centre; la resta, repartida pels costats.
  const LAND = rows - 16; // fila on reposa (per sobre de la vora de baix)
  const dropX = (d: Drop, w: number) =>
    d.kind === 'regal' ? Math.round(cols / 2 - w / 2) : Math.round(cols / 2 - w / 2 + (Math.max(0, Math.min(1, (d.to - 48) / 12)) - 0.5) * 70);
  const gift = drops.find((d) => d.kind === 'regal');

  // Vora brodada: la banda es repeteix per dalt i per baix, i girada pels costats.
  const border = useMemo(() => {
    const p: string[] = [];
    const xx = (x: number, y: number) => p.push(`M${x + 0.17} ${y + 0.17}L${x + 0.83} ${y + 0.83}M${x + 0.83} ${y + 0.17}L${x + 0.17} ${y + 0.83}`);
    const n = BAND.length;
    for (let x = INSET + n; x < cols - INSET - n; x++)
      for (let j = 0; j < n; j++) {
        const c = BAND[j][(x - INSET - n) % BAND[0].length];
        if (c === '#') (xx(x, INSET + j), xx(x, rows - INSET - 1 - j));
      }
    for (let y = INSET + n; y < rows - INSET - n; y++)
      for (let j = 0; j < n; j++) {
        const c = BAND[j][(y - INSET - n) % BAND[0].length];
        if (c === '#') (xx(INSET + j, y), xx(cols - INSET - 1 - j, y));
      }
    // cantonades: rombe amb centre
    for (const [cx, cy] of [
      [INSET, INSET],
      [cols - INSET - n, INSET],
      [INSET, rows - INSET - n],
      [cols - INSET - n, rows - INSET - n],
    ])
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.abs(i - 3) + Math.abs(j - 3) === 3 || (i === 3 && j === 3)) xx(cx + i, cy + j);
    return p.join('');
  }, [cols, rows]);

  const pointTo = ptr.x < TX + dx + TIO_X_W / 2; // com abans: el pal es gira cap al tió
  // El nus del pal (cel·la 1,1 del dibuix) cau sobre la cel·la del punter.
  const palX = pointTo ? ptr.x - (PAL[0].length - 2) : ptr.x - 1;
  const palY = ptr.y - 1;
  const tioMove: CSSProperties = { transform: `translate(${TX + dx}px, ${TY + (hit && !reduce ? 1 : 0)}px)`, transition: reduce ? 'none' : `transform ${Math.min(600, steps * 60)}ms steps(${steps})` };

  return (
    <div ref={box} className={`relative h-full w-full ${className}`}>
      <style>{CSS}</style>
      {size.w > 0 && (
        <svg
          ref={svg}
          viewBox={`0 0 ${cols} ${rows}`}
          width={cols * cell}
          height={rows * cell}
          className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 select-none rounded-[14px]"
          style={{ cursor: onHit ? 'none' : undefined, touchAction: 'manipulation' }}
          role="img"
          aria-label={label}
          onPointerDown={onDown}
          onPointerMove={(e) => onHit && e.pointerType === 'mouse' && setPtr({ ...toCell(e), on: true })}
          onPointerLeave={() => setPtr((p) => ({ ...p, on: false }))}
        >
          <rect width={cols} height={rows} fill={OCRE} />
          <Backdrop scene={look.scene} ox={ox} g={g} cols={cols} rows={rows} busy={[TX - DX_MAX - 2, TX + TIO_X_W + DX_MAX + 1]} busyTop={TY - 2} />
          {/* Farcit del tió (amaga el que passa per darrere) i, per sobre, la retícula */}
          <g style={tioMove}>
            <path d={cellsPath(TIO_X_FILL)} fill={OCRE} />
          </g>
          <path d={border} stroke={FIL} strokeWidth={0.2} strokeLinecap="round" fill="none" />
          {/* Tió */}
          <g style={tioMove}>
            <X sp={manta} x={0} y={0} />
            <X sp={TIO_X_BODY} x={0} y={0} />
            <X sp={eyes} x={0} y={0} />
            <X sp={mouth} x={0} y={0} />
          </g>
          {/* El que cau */}
          {drops.map((d) => {
            const sp = DROP[d.kind];
            return (
              <g key={d.id} style={reduce ? undefined : { animation: 'x-fall 560ms steps(17) both' }}>
                <g style={d.kind === 'regal' && onGift && !reduce ? { animation: 'x-blink 0.9s steps(1) 0.7s infinite' } : undefined}>
                  <rect x={dropX(d, sp[0].length) - 1} y={LAND - sp.length - 1} width={sp[0].length + 2} height={sp.length + 1} fill={OCRE} />
                  <X sp={sp} x={dropX(d, sp[0].length)} y={LAND - sp.length} />
                </g>
              </g>
            );
          })}
          {gift && onGift && (
            <rect
              role="button"
              aria-label="Obre el regal"
              tabIndex={0}
              x={dropX(gift, REGAL_X[0].length) - 3}
              y={LAND - REGAL_X.length - 4}
              width={REGAL_X[0].length + 6}
              height={REGAL_X.length + 5}
              fill="transparent"
              style={{ cursor: 'pointer' }}
              onClick={onGift}
              onKeyDown={(e) => e.key === 'Enter' && onGift()}
            />
          )}
          {/* Pal (el dibuix d'abans, brodat): el nus a la cel·la del punter; en picar gira al voltant del mànec */}
          {onHit && ptr.on && (
            <g
              pointerEvents="none"
              style={{
                transformBox: 'view-box',
                transformOrigin: `${palX + (pointTo ? 1.5 : PAL[0].length - 1.5)}px ${palY + PAL.length - 1.5}px`,
                transform: striking && !reduce ? `rotate(${pointTo ? 48 : -48}deg)` : 'none',
                transition: striking ? 'transform 70ms ease-in' : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            >
              <path transform={pointTo ? `translate(${palX + PAL[0].length} ${palY}) scale(-1 1)` : `translate(${palX} ${palY})`} d={cellsPath(PAL.map((r) => r.replace(/#/g, '.')))} fill={OCRE} />
              <X sp={PAL_OUTLINE} x={palX} y={palY} flip={pointTo} />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
