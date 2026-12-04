/*
 * Escena en pixel art: racó, llums, catifa i el tió amb la manta del color triat.
 * S'adapta a l'espai: l'alçada lògica és fixa (H) i l'amplada s'estira amb el contenidor;
 * el contingut (tió, catifa, premis) queda centrat i el fons (paret, terra, garlanda, neu) omple tota l'amplada.
 * El pal és el cursor: segueix el punter i, en clicar, gira i pica (apple-design: resposta en prémer, spring de tornada).
 * Moviment reduït: sense salts ni girs.
 */
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { MANTES, type TioLook } from '../lib/model';
import { Pix } from './Pix';
import {
  AVET,
  CACA,
  CARAMEL,
  ESTRELLA,
  FINESTRA,
  PAL,
  REGAL,
  REGALET,
  TIO_BLINK,
  TIO_CHEW,
  TIO_FACE,
  TIO_HAT,
  TIO_HIT,
  TIO_IDLE,
  TIO_LOG,
  TIO_SLEEP,
  TIO_STRIPES,
  type Sprite,
} from './sprites';

/** Amplada del contingut central i alçada lògica de l'escena (píxels d'art). */
export const SCENE_W = 96;
export const SCENE_H = 56;
const FLOOR = 40;
const TX = 28;
const TY = FLOOR - 25;
/** On va el globus del tió (fracció d'alçada). */
export const BUBBLE_TOP = (TY - 8) / SCENE_H;

export type Mood = 'idle' | 'chew' | 'sleep';
export interface Drop {
  id: number;
  kind: 'estrella' | 'caramel' | 'regalet' | 'caca' | 'regal';
  /** Destí horitzontal (píxels del contingut central). */
  to: number;
}
const DROP: Record<Drop['kind'], Sprite> = { estrella: ESTRELLA, caramel: CARAMEL, regalet: REGALET, caca: CACA, regal: REGAL };

const SKY: Record<TioLook['scene'], { wall: string; floor: string; ink: string }> = {
  casa: { wall: '#E6E1D3', floor: '#D6CCB4', ink: '#C4B99C' },
  bosc: { wall: '#DCE6D6', floor: '#E9E6DA', ink: '#CFCBB9' },
  neu: { wall: '#E3E9EC', floor: '#FBFBF8', ink: '#DDE3E6' },
  nit: { wall: '#2B3236', floor: '#3A4246', ink: '#4A5357' },
};
export const isDark = (scene: TioLook['scene']) => scene === 'nit';

/** Fons a tota l'amplada `w`; `ox` = on comença el contingut central. */
export function Backdrop({ scene, w = SCENE_W, h = SCENE_H, ox = 0 }: { scene: TioLook['scene']; w?: number; h?: number; ox?: number }) {
  const c = SKY[scene];
  const floor = (FLOOR / SCENE_H) * h;
  const dots = (n: number, seed: number, y0: number, y1: number, fill: string) =>
    Array.from({ length: n }, (_, i) => {
      const x = (i * 37 + seed * 13) % Math.max(1, Math.floor(w));
      const y = y0 + ((i * 23 + seed * 7) % Math.max(1, Math.floor(y1 - y0)));
      return <rect key={`${seed}-${i}`} x={x} y={y} width="1" height="1" fill={fill} />;
    });
  const n = Math.round(w / 4);
  return (
    <g>
      <rect width={w} height={floor} fill={c.wall} />
      <rect y={floor} width={w} height={h - floor} fill={c.floor} />
      {scene === 'casa' && (
        <>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={0} y={floor + 3 + i * 3} width={w} height="0.6" fill={c.ink} />
          ))}
          {Array.from({ length: Math.ceil(w / 22) }, (_, i) => (
            <rect key={i} x={6 + i * 22 + (i % 2) * 6} y={floor} width="0.6" height={h - floor} fill={c.ink} />
          ))}
          <Pix sprite={FINESTRA} x={Math.max(3, ox + 6)} y={floor - 30} />
        </>
      )}
      {scene === 'bosc' && (
        <>
          <Pix sprite={AVET} x={ox + 2} y={floor - 16} />
          <Pix sprite={AVET} x={ox + 13} y={floor - 13} />
          <Pix sprite={AVET} x={ox + 72} y={floor - 15} />
          <Pix sprite={AVET} x={ox + 83} y={floor - 16} />
          {ox > 14 && <Pix sprite={AVET} x={ox - 14} y={floor - 14} />}
          {ox > 14 && <Pix sprite={AVET} x={ox + 98} y={floor - 13} />}
        </>
      )}
      {scene === 'neu' && (
        <>
          {dots(n, 1, 2, floor - 2, '#FFFFFF')}
          <ellipse cx={ox + 10} cy={floor + 1} rx="18" ry="4" fill="#FFFFFF" />
          <ellipse cx={ox + 88} cy={floor + 1} rx="20" ry="5" fill="#FFFFFF" />
        </>
      )}
      {scene === 'nit' && (
        <>
          {dots(n, 3, 2, floor - 8, '#F5EFD8')}
          <circle cx={ox + 84} cy="12" r="5" fill="#F5EFD8" />
          <circle cx={ox + 86} cy="11" r="4.2" fill={c.wall} />
        </>
      )}
    </g>
  );
}

/** Garlanda de llums de Nadal, de cantó a cantó (sota les etiquetes de dalt). */
const LY = 8;
function Lights({ w }: { w: number }) {
  const pts = Array.from({ length: Math.ceil(w / 10) + 1 }, (_, i) => i * 10);
  return (
    <g>
      <polyline points={pts.map((x, i) => `${x},${LY + (i % 2) * 1.5}`).join(' ')} fill="none" stroke="#1E1E1A" strokeWidth="0.5" />
      {pts.slice(1).map((x, i) => (
        <g key={x}>
          <rect x={x - 0.5} y={LY + 0.5 + (i % 2 ? 0 : 1.5)} width="1" height="1" fill="#1E1E1A" />
          <rect x={x - 1} y={LY + 1.5 + (i % 2 ? 0 : 1.5)} width="2" height="2" fill={i % 2 ? '#D9B26A' : '#B5362C'} />
        </g>
      ))}
    </g>
  );
}

function Rug() {
  return (
    <g>
      <rect x={TX - 6} y={FLOOR + 1} width={52} height={5} fill="#B5362C" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={TX - 2 + i * 6} y={FLOOR + 3} width="3" height="0.7" fill="#F2C9C0" />
      ))}
    </g>
  );
}

function Tio({ look, mood, hit, blink }: { look: TioLook; mood: Mood; hit: boolean; blink: boolean }) {
  const m = MANTES[look.manta] ?? MANTES[0];
  const outline = mood === 'sleep' ? TIO_SLEEP : hit ? TIO_HIT : mood === 'chew' ? TIO_CHEW : blink ? TIO_BLINK : TIO_IDLE;
  return (
    <>
      <Pix sprite={TIO_LOG} x={TX} y={TY} color={m.base} />
      <Pix sprite={TIO_STRIPES} x={TX} y={TY} color={m.stripe} />
      <Pix sprite={TIO_FACE} x={TX} y={TY} color="#FFFDF5" />
      <Pix sprite={TIO_HAT} x={TX} y={TY} color="#FFFDF5" />
      <Pix sprite={outline} x={TX} y={TY} color="#1E1E1A" />
    </>
  );
}

/** El pal com a cursor: la punta (13,2) és el punt del punter; gira al voltant de l'empunyadura (1,14). */
const PAL_TIP = { x: 13, y: 2 };
const PAL_GRIP = { x: 1, y: 14 };

/**
 * `flip`: el pal sempre apunta cap al tió. A l'esquerra del tió, la punta mira a la dreta (sprite tal qual);
 * a la dreta, es fa el mirall i la punta mira a l'esquerra. El cop gira cap avall en el sentit que toca.
 */
function StickCursor({ x, y, px, strikeKey, visible, flip }: { x: number; y: number; px: number; strikeKey: number; visible: boolean; flip: boolean }) {
  const reduce = useReducedMotion();
  const swing = useAnimationControls();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) return;
    // Pica: canvia de direcció cap avall (ràpid) i torna amb spring.
    const d = flip ? -1 : 1;
    swing.stop();
    swing.set({ rotate: -18 * d });
    swing
      .start({ rotate: 62 * d, transition: { duration: 0.07, ease: 'easeIn' } })
      .then(() => swing.start({ rotate: -18 * d, transition: { type: 'spring', bounce: 0.45, duration: 0.45 } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strikeKey, reduce, swing]);

  // En canviar de costat, el repòs també s'emmiralla.
  useEffect(() => {
    swing.start({ rotate: flip ? 18 : -18, transition: { type: 'spring', bounce: 0, duration: 0.25 } });
  }, [flip, swing]);

  const size = 16 * px;
  const tipX = flip ? 16 - PAL_TIP.x : PAL_TIP.x;
  const gripX = flip ? 16 - PAL_GRIP.x : PAL_GRIP.x;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-20 transition-opacity duration-150"
      style={{ transform: `translate(${x - tipX * px}px, ${y - PAL_TIP.y * px}px)`, opacity: visible ? 1 : 0 }}
    >
      <motion.div
        animate={swing}
        initial={{ rotate: -18 }}
        style={{ width: size, height: size, originX: gripX / 16, originY: PAL_GRIP.y / 16 }}
      >
        <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
          <Pix sprite={PAL} />
        </svg>
      </motion.div>
    </div>
  );
}

interface Props {
  look: TioLook;
  mood?: Mood;
  /** Canvia a cada cop (dispara l'aixafada). */
  hitKey?: number;
  drops?: Drop[];
  onHit?: () => void;
  /** Elements HTML a sobre (globus, etiquetes). */
  children?: ReactNode;
  label: string;
  /** true: omple l'alçada del contenidor (escriptori); false: proporció fixa. */
  fill?: boolean;
  className?: string;
}

export default function Scene({ look, mood = 'idle', hitKey = 0, drops = [], onHit, children, label, fill = false, className = '' }: Props) {
  const reduce = useReducedMotion();
  const body = useAnimationControls();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [blink, setBlink] = useState(false);
  const [hit, setHit] = useState(false);
  const [ptr, setPtr] = useState<{ x: number; y: number; on: boolean; touch: boolean }>({ x: 0, y: 0, on: false, touch: false });
  const [strike, setStrike] = useState(0);
  const firstHit = useRef(true);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 140);
        loop();
      }, 2800 + Math.random() * 2200);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (firstHit.current) {
      firstHit.current = false;
      return;
    }
    setHit(true);
    const t = window.setTimeout(() => setHit(false), 260);
    if (!reduce) {
      body.set({ scaleY: 0.85, scaleX: 1.06 });
      body.start({ scaleY: 1, scaleX: 1, transition: { type: 'spring', bounce: 0.5, duration: 0.45 } });
    }
    return () => window.clearTimeout(t);
  }, [hitKey, reduce, body]);

  // Amplada lògica segons l'espai: alçada fixa, amplada estirada (mínim el contingut central).
  const aspect = fill && size.h > 0 ? size.w / size.h : SCENE_W / SCENE_H;
  const vbW = Math.max(SCENE_W * 0.82, SCENE_H * aspect);
  const ox = (vbW - SCENE_W) / 2;
  const px = size.h > 0 ? size.h / SCENE_H : 4; // píxels de pantalla per píxel d'art
  /** Centre del tió en píxels de pantalla (el pal hi apunta). */
  const tioCenter = (ox + TX + 20) * px - (vbW * px - size.w) / 2;

  const local = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onHit || e.button !== 0) return;
    const p = local(e);
    setPtr({ ...p, on: true, touch: e.pointerType !== 'mouse' });
    setStrike((k) => k + 1);
    onHit();
  };

  // Tàctil: el pal apareix on toques, pica i s'esvaeix.
  useEffect(() => {
    if (!ptr.touch || !ptr.on) return;
    const t = window.setTimeout(() => setPtr((p) => ({ ...p, on: false })), 700);
    return () => window.clearTimeout(t);
  }, [ptr.touch, ptr.on, strike]);

  return (
    <div
      ref={box}
      className={`relative overflow-hidden ${fill ? 'h-full' : ''} ${className}`}
      style={{ cursor: onHit ? 'none' : undefined, touchAction: 'manipulation', aspectRatio: fill ? undefined : `${SCENE_W} / ${SCENE_H}` }}
      onPointerDown={onDown}
      onPointerMove={(e) => onHit && e.pointerType === 'mouse' && setPtr({ ...local(e), on: true, touch: false })}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPtr((p) => ({ ...p, on: false }))}
    >
      <svg
        viewBox={`0 0 ${vbW} ${SCENE_H}`}
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        className="absolute inset-0 block h-full w-full select-none"
        role="img"
        aria-label={label}
      >
        <Backdrop scene={look.scene} w={vbW} ox={ox} />
        {look.lights && <Lights w={vbW} />}
        <g transform={`translate(${ox} 0)`}>
          {look.rug && <Rug />}
          <motion.g animate={body} style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}>
            <Tio look={look} mood={mood} hit={hit} blink={blink} />
          </motion.g>
          <AnimatePresence>
            {drops.map((d) => {
              const sp = DROP[d.kind];
              const big = d.kind === 'regal';
              return (
                <motion.g
                  key={d.id}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: TX + 26, y: TY + 12 }}
                  animate={
                    reduce
                      ? { opacity: 1, x: d.to, y: FLOOR - sp.length + 2 }
                      : { opacity: 1, x: [TX + 26, (TX + 26 + d.to) / 2, d.to], y: [TY + 12, big ? 2 : TY - 2, FLOOR - sp.length + 2] }
                  }
                  exit={{ opacity: 0, transition: { duration: 0.4 } }}
                  transition={reduce ? { duration: 0.25 } : { duration: big ? 0.8 : 0.55, ease: [0.25, 0.1, 0.25, 1] }}
                >
                  <Pix sprite={sp} />
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>
      {children}
      {onHit && <StickCursor x={ptr.x} y={ptr.y} px={px} strikeKey={strike} visible={ptr.on} flip={ptr.x > tioCenter} />}
    </div>
  );
}
