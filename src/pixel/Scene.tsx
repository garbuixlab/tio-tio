/*
 * Escena en pixel art (96×54): racó, llums, catifa i el tió amb la manta del color triat.
 * Moviment (apple-design): el cop aixafa el tió a l'instant i rebota amb spring; els premis
 * surten de sota la manta amb un salt (spring) i s'esvaeixen. Moviment reduït: sense salts.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { MANTES, type TioLook } from '../lib/model';
import { Pix, spriteCursor } from './Pix';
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

export const SCENE_W = 96;
export const SCENE_H = 54;
const TX = 28;
const TY = 20;
const FLOOR = 44;

const CURSOR = spriteCursor(PAL, 4, 28);

export type Mood = 'idle' | 'chew' | 'sleep';
export interface Drop {
  id: number;
  kind: 'estrella' | 'caramel' | 'regalet' | 'caca' | 'regal';
  /** Destí horitzontal (píxels d'escena). */
  to: number;
}
const DROP: Record<Drop['kind'], Sprite> = { estrella: ESTRELLA, caramel: CARAMEL, regalet: REGALET, caca: CACA, regal: REGAL };

const SKY: Record<TioLook['scene'], { wall: string; floor: string; ink: string }> = {
  casa: { wall: '#E6E1D3', floor: '#D6CCB4', ink: '#C4B99C' },
  bosc: { wall: '#DCE6D6', floor: '#E9E6DA', ink: '#CFCBB9' },
  neu: { wall: '#E3E9EC', floor: '#FBFBF8', ink: '#DDE3E6' },
  nit: { wall: '#2B3236', floor: '#3A4246', ink: '#4A5357' },
};

export function Backdrop({ scene }: { scene: TioLook['scene'] }) {
  const c = SKY[scene];
  const dots = (n: number, seed: number, y0: number, y1: number, fill: string) =>
    Array.from({ length: n }, (_, i) => {
      const x = (i * 37 + seed * 13) % SCENE_W;
      const y = y0 + ((i * 23 + seed * 7) % (y1 - y0));
      return <rect key={`${seed}-${i}`} x={x} y={y} width="1" height="1" fill={fill} />;
    });
  return (
    <g>
      <rect width={SCENE_W} height={FLOOR} fill={c.wall} />
      <rect y={FLOOR} width={SCENE_W} height={SCENE_H - FLOOR} fill={c.floor} />
      {scene === 'casa' && (
        <>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={0} y={FLOOR + 3 + i * 3} width={SCENE_W} height="0.6" fill={c.ink} />
          ))}
          {[12, 34, 58, 80].map((x, i) => (
            <rect key={x} x={x + (i % 2) * 6} y={FLOOR} width="0.6" height={SCENE_H - FLOOR} fill={c.ink} />
          ))}
          <Pix sprite={FINESTRA} x={9} y={10} />
        </>
      )}
      {scene === 'bosc' && (
        <>
          <Pix sprite={AVET} x={3} y={FLOOR - 16} />
          <Pix sprite={AVET} x={14} y={FLOOR - 13} />
          <Pix sprite={AVET} x={70} y={FLOOR - 15} />
          <Pix sprite={AVET} x={82} y={FLOOR - 16} />
        </>
      )}
      {scene === 'neu' && (
        <>
          {dots(26, 1, 2, FLOOR - 2, '#FFFFFF')}
          <ellipse cx="12" cy={FLOOR + 1} rx="16" ry="4" fill="#FFFFFF" />
          <ellipse cx="86" cy={FLOOR + 1} rx="18" ry="5" fill="#FFFFFF" />
        </>
      )}
      {scene === 'nit' && (
        <>
          {dots(22, 3, 2, FLOOR - 8, '#F5EFD8')}
          <circle cx="82" cy="12" r="5" fill="#F5EFD8" />
          <circle cx="84" cy="11" r="4.2" fill={c.wall} />
        </>
      )}
    </g>
  );
}

/** Garlanda de llums de Nadal (sota les etiquetes de dalt). */
const LY = 7;
function Lights() {
  const pts = Array.from({ length: 11 }, (_, i) => i * 10);
  return (
    <g>
      <polyline points={pts.map((x, i) => `${x},${LY + (i % 2) * 1.5}`).join(' ') + ` ${SCENE_W},${LY}`} fill="none" stroke="#1E1E1A" strokeWidth="0.5" />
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
      <rect x={TX - 4} y={FLOOR + 1} width={48} height={5} fill="#B5362C" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={TX - 1 + i * 6} y={FLOOR + 3} width="3" height="0.7" fill="#F2C9C0" />
      ))}
    </g>
  );
}

export function Tio({ look, mood, hit, blink }: { look: TioLook; mood: Mood; hit: boolean; blink: boolean }) {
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

interface Props {
  look: TioLook;
  mood?: Mood;
  /** Canvia a cada cop (dispara l'aixafada). */
  hitKey?: number;
  drops?: Drop[];
  onHit?: () => void;
  /** Elements HTML a sobre (globus, etiquetes). Coordenades en %. */
  children?: ReactNode;
  label: string;
}

export default function Scene({ look, mood = 'idle', hitKey = 0, drops = [], onHit, children, label }: Props) {
  const reduce = useReducedMotion();
  const body = useAnimationControls();
  const [blink, setBlink] = useState(false);
  const [hit, setHit] = useState(false);
  const first = useRef(true);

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
    if (first.current) {
      first.current = false;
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

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        shapeRendering="crispEdges"
        className="block h-auto w-full select-none"
        style={{ cursor: onHit ? CURSOR : undefined, touchAction: 'manipulation' }}
        onPointerDown={(e) => e.button === 0 && onHit?.()}
        role="img"
        aria-label={label}
      >
        <Backdrop scene={look.scene} />
        {look.lights && <Lights />}
        {look.rug && <Rug />}
        <motion.g animate={body} style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}>
          <Tio look={look} mood={mood} hit={hit} blink={blink} />
        </motion.g>
        {/* El pal, a punt (també és el cursor) */}
        {onHit && (
          <motion.g
            animate={hit && !reduce ? { rotate: -35, x: -4, y: 4 } : { rotate: 0, x: 0, y: 0 }}
            transition={{ type: 'spring', bounce: 0.3, duration: 0.3 }}
            style={{ originX: 0, originY: 1, transformBox: 'fill-box' }}
          >
            <Pix sprite={PAL} x={TX + 40} y={TY - 4} />
          </motion.g>
        )}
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
                    : { opacity: 1, x: [TX + 26, (TX + 26 + d.to) / 2, d.to], y: [TY + 12, big ? 0 : TY - 2, FLOOR - sp.length + 2] }
                }
                exit={{ opacity: 0, transition: { duration: 0.4 } }}
                transition={reduce ? { duration: 0.25 } : { duration: big ? 0.8 : 0.55, ease: [0.25, 0.1, 0.25, 1] }}
              >
                <Pix sprite={sp} />
              </motion.g>
            );
          })}
        </AnimatePresence>
      </svg>
      {children}
    </div>
  );
}
