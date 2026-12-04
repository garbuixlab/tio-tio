/*
 * Escena neta en pixel art: fons blanc, tió amb contorn negre i la manta triada, línia de terra.
 * S'adapta a l'espai: alçada lògica fixa (SCENE_H) i amplada estirada amb el contenidor (el tió queda centrat).
 * El pal és el cursor: segueix el punter, apunta sempre cap al tió i, en clicar, pica (gir ràpid + spring de tornada).
 * Quan cau el regal (receptor), es pot tocar: «Toca el regal!» a sobre (apple-design: indica què fer).
 */
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { MANTES, type TioLook } from '../lib/model';
import { Pix } from './Pix';
import {
  CACA,
  CARAMEL,
  ESTRELLA,
  PAL,
  REGAL,
  REGALET,
  TIO_BLINK,
  TIO_CHEW,
  TIO_FILL,
  TIO_HIT,
  TIO_IDLE,
  TIO_LOG,
  TIO_SLEEP,
  TIO_STRIPES,
  type Sprite,
} from './sprites';

/** Contingut central (píxels d'art) i alçada lògica. */
export const SCENE_W = 64;
export const SCENE_H = 42;
const FLOOR = 36;
/** El tió (70×52) es pinta a mitja mida: 35×26 unitats, centrat sobre el terra. */
const TIO_SCALE = 0.5;
const TIO_W = TIO_IDLE[0].length * TIO_SCALE;
const TIO_H = TIO_IDLE.length * TIO_SCALE;
const TX = Math.round((SCENE_W - TIO_W) / 2);
const TY = FLOOR - TIO_H + 0.5;
const INK = '#111111';

export type Mood = 'idle' | 'chew' | 'sleep';
export interface Drop {
  id: number;
  kind: 'estrella' | 'caramel' | 'regalet' | 'caca' | 'regal';
  /** Destí horitzontal (píxels del contingut central). */
  to: number;
}
const DROP: Record<Drop['kind'], Sprite> = { estrella: ESTRELLA, caramel: CARAMEL, regalet: REGALET, caca: CACA, regal: REGAL };
export const isDark = (scene: TioLook['scene']) => scene === 'nit';

/** Pi en silueta (1 bit). */
const PI: Sprite = ['...#...', '..###..', '.#####.', '...#...', '..###..', '.#####.', '#######', '...#...', '...#...'];

/** Fons del racó, en negre sobre blanc (Nit: a l'inrevés). `w` = amplada total; `ox` = inici del contingut. */
function Backdrop({ scene, w, ox }: { scene: TioLook['scene']; w: number; ox: number }) {
  const dots = (n: number, seed: number, fill: string, y1: number) =>
    Array.from({ length: n }, (_, i) => (
      <rect key={`${seed}-${i}`} x={(i * 37 + seed * 11) % Math.max(1, Math.floor(w))} y={2 + ((i * 23 + seed * 7) % y1)} width="0.8" height="0.8" fill={fill} />
    ));
  const n = Math.round(w / 3.5);
  return (
    <g>
      <rect width={w} height={SCENE_H} fill={scene === 'nit' ? INK : '#FFFFFF'} />
      {scene === 'casa' && (
        <g fill="none" stroke={INK} strokeWidth="0.9" transform={`translate(${Math.max(1, ox - 2)} 0)`}>
          <rect x={0} y={8} width={10} height={9} />
          <path d="M5 8v9M0 12.5h10" />
        </g>
      )}
      {scene === 'bosc' &&
        [ox - 10, ox - 2, ox + 58, ox + 66].map((x, i) => (
          <g key={i} transform={`translate(${x} ${FLOOR - 9 - (i % 2)})`}>
            <Pix sprite={PI} color={INK} />
          </g>
        ))}
      {scene === 'neu' && dots(n, 1, '#B9B9B9', FLOOR - 4)}
      {scene === 'nit' && dots(n, 3, '#FFFFFF', FLOOR - 8)}
      <rect x={0} y={FLOOR} width={w} height="1.2" fill={scene === 'nit' ? '#FFFFFF' : INK} />
    </g>
  );
}

function Tio({ look, mood, hit, blink }: { look: TioLook; mood: Mood; hit: boolean; blink: boolean }) {
  const m = MANTES[look.manta] ?? MANTES[0];
  const outline = mood === 'sleep' ? TIO_SLEEP : hit ? TIO_HIT : mood === 'chew' ? TIO_CHEW : blink ? TIO_BLINK : TIO_IDLE;
  // Quadrícula: ratlles + barres verticals de 2 px cada 6 dins la manta.
  const lattice = m.lattice ? TIO_LOG.map((row) => [...row].map((c, x) => (c === '#' && x % 6 < 2 ? '#' : '.')).join('')) : null;
  return (
    <g transform={`translate(${TX} ${TY}) scale(${TIO_SCALE})`}>
      <Pix sprite={TIO_FILL} color="#FFFFFF" />
      <Pix sprite={TIO_STRIPES} color={m.stripe} />
      {lattice && <Pix sprite={lattice} color={m.stripe} />}
      <Pix sprite={outline} color={INK} />
    </g>
  );
}

/** El pal com a cursor: la punta (13,2) és el punter; gira al voltant de l'empunyadura (1,14). */
const PAL_TIP = { x: 13, y: 2 };
const PAL_GRIP = { x: 1, y: 14 };

/** `flip`: sempre apunta cap al tió (a la dreta del tió, s'emmiralla). */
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
    const d = flip ? -1 : 1;
    swing.stop();
    swing.set({ rotate: -18 * d });
    swing
      .start({ rotate: 62 * d, transition: { duration: 0.07, ease: 'easeIn' } })
      .then(() => swing.start({ rotate: -18 * d, transition: { type: 'spring', bounce: 0.45, duration: 0.45 } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strikeKey, reduce, swing]);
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
      <motion.div animate={swing} initial={{ rotate: -18 }} style={{ width: size, height: size, originX: gripX / 16, originY: PAL_GRIP.y / 16 }}>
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
  hitKey?: number;
  drops?: Drop[];
  onHit?: () => void;
  /** Receptor: tocar el regal que ha caigut. */
  onGift?: () => void;
  children?: ReactNode;
  label: string;
  className?: string;
}

export default function Scene({ look, mood = 'idle', hitKey = 0, drops = [], onHit, onGift, children, label, className = '' }: Props) {
  const reduce = useReducedMotion();
  const body = useAnimationControls();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [blink, setBlink] = useState(false);
  const [hit, setHit] = useState(false);
  const [ptr, setPtr] = useState({ x: 0, y: 0, on: false, touch: false });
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

  // Alçada fixa, amplada estirada (mínim una mica menys que el contingut central).
  const aspect = size.h > 0 ? size.w / size.h : SCENE_W / SCENE_H;
  const vbW = Math.max(SCENE_W * 0.9, SCENE_H * aspect);
  const ox = (vbW - SCENE_W) / 2;
  const px = size.h > 0 ? size.h / SCENE_H : 6;
  const shiftX = (vbW * px - size.w) / 2; // retall lateral quan l'espai és més estret que el contingut
  const toScreen = (x: number, y: number) => ({ x: (ox + x) * px - shiftX, y: y * px });
  const tioCenter = toScreen(TX + TIO_W / 2, 0).x;

  const local = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onHit || e.button !== 0) return;
    setPtr({ ...local(e), on: true, touch: e.pointerType !== 'mouse' });
    setStrike((k) => k + 1);
    onHit();
  };
  useEffect(() => {
    if (!ptr.touch || !ptr.on) return;
    const t = window.setTimeout(() => setPtr((p) => ({ ...p, on: false })), 700);
    return () => window.clearTimeout(t);
  }, [ptr.touch, ptr.on, strike]);

  const gift = drops.find((d) => d.kind === 'regal');
  const giftBox = gift ? { ...toScreen(gift.to, FLOOR - REGAL.length), w: REGAL[0].length * px, h: REGAL.length * px } : null;

  return (
    <div
      ref={box}
      className={`relative h-full overflow-hidden ${className}`}
      style={{ cursor: onHit ? 'none' : undefined, touchAction: 'manipulation' }}
      onPointerDown={onDown}
      onPointerMove={(e) => onHit && e.pointerType === 'mouse' && setPtr({ ...local(e), on: true, touch: false })}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPtr((p) => ({ ...p, on: false }))}
    >
      <svg viewBox={`0 0 ${vbW} ${SCENE_H}`} preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="absolute inset-0 block h-full w-full select-none" role="img" aria-label={label}>
        <Backdrop scene={look.scene} w={vbW} ox={ox} />
        <g transform={`translate(${ox} 0)`}>
          <motion.g animate={body} style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}>
            <Tio look={look} mood={mood} hit={hit} blink={blink} />
          </motion.g>
          <AnimatePresence>
            {drops.map((d) => {
              const sp = DROP[d.kind];
              const big = d.kind === 'regal';
              const land = FLOOR - sp.length;
              return (
                <motion.g
                  key={d.id}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: TX + 26, y: TY + 13 }}
                  animate={reduce ? { opacity: 1, x: d.to, y: land } : { opacity: 1, x: [TX + 26, (TX + 26 + d.to) / 2, d.to], y: [TY + 13, big ? 0 : TY - 2, land] }}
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

      {/* El regal es pot tocar: «Toca el regal!» a sobre, amb un salt suau per indicar-ho */}
      {gift && onGift && giftBox && (
        <motion.button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onGift}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.85 }}
          aria-label="Obre el regal"
          className="absolute z-30 cursor-pointer outline-none"
          style={{ left: giftBox.x - 8, top: giftBox.y - 8, width: giftBox.w + 16, height: giftBox.h + 16 }}
        >
          <span className="absolute inset-x-0 bottom-full mb-1 flex justify-center">
            <motion.span
              className="whitespace-nowrap bg-red px-2.5 py-1 font-pixel text-[13px] text-white sm:text-[15px]"
              animate={reduce ? {} : { y: [0, -5, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              Toca el regal! ↓
            </motion.span>
          </span>
        </motion.button>
      )}

      {children}
      {onHit && <StickCursor x={ptr.x} y={ptr.y} px={px} strikeKey={strike} visible={ptr.on} flip={ptr.x > tioCenter} />}
    </div>
  );
}
