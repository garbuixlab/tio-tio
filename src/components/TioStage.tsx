/*
 * Escena del tió amb el pal.
 *  - Amb ratolí: el pal fa de cursor dins l'escena i, en clicar, pica.
 *  - Amb el dit: en tocar, el pal apareix on has tocat i pica.
 *  - Quan el cop encerta el tió, aquest s'aixafa i tanca els ulls; segons `onHit` caga una cosa o el regal,
 *    que cauen a terra, a sota del tió.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { TIOS } from '../lib/model';
import { DROPS } from '../lib/sprites';
import { sfxHit, sfxPlop, sfxTada, unlockAudio } from '../lib/sound';
import { Pix } from './Pix';
import { runsPath } from './PixelArt';
import { rowFill, TIO_SILHOUETTES } from '../lib/pixelart';
import Stick from './Stick';
import GiftBox from './GiftBox';

export type HitResult = 'item' | 'gift' | null;

interface Drop {
  id: number;
  idx: number;
  /** On aterra: esquerra i alçada des de terra (en % de l'escena). */
  landX: number;
  landY: number;
  rot: number;
}

/** Al SVG del pal, cada píxel fa 6,52 unitats sobre 124 d'amplada. */
const STICK_PX = 6.52;
const STICK_VW = 124;
const DROP_W = 17; // % de l'amplada de l'escena
const CREAM = '#FFF8EB';
/** Lloc del regal final (centre, a terra): les coses que caga no hi cauen mai, perquè el regal quedi sol i es vegi clar. */
const GIFT_LEFT = 36;
const GIFT_W = 28;
const GAP = 4;
/** Posició d'una cosa que cau: a l'esquerra o a la dreta del lloc del regal. */
const dropX = () => {
  const leftMax = GIFT_LEFT - GAP - DROP_W; // fins aquí pot començar per l'esquerra
  const rightMin = GIFT_LEFT + GIFT_W + GAP;
  const rightMax = 100 - DROP_W - 1;
  return Math.random() < 0.5 ? 1 + Math.random() * (leftMax - 1) : rightMin + Math.random() * (rightMax - rightMin);
};

/**
 * Ulls tancats: tapa cada ull i hi dibuixa una ratlla corbada cap avall (com un somriure), en la quadrícula de píxels del tió.
 * Caixa de l'ull [x, y, w, h] en unitats del SVG; `px` és la mida d'un píxel.
 */
function ClosedEyes({ tio }: { tio: (typeof TIOS)[number] }) {
  const p = tio.px;
  return (
    <svg viewBox={`0 0 ${tio.w} ${tio.h}`} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      {(tio.eyes as readonly (readonly number[])[]).map(([x, y, w, h], i) => {
        const base = y + h - p; // fila de baix de l'ull
        return (
          <g key={i} fill="#FF716C">
            <rect x={x - 0.5} y={y - 0.5} width={w + 1} height={h + 1} fill={CREAM} />
            <rect x={x - p} y={base - p} width={p} height={p} />
            <rect x={x} y={base} width={w} height={p} />
            <rect x={x + w} y={base - p} width={p} height={p} />
          </g>
        );
      })}
    </svg>
  );
}

/** El dormilega es desperta: tapa les ZZZ i els ulls tancats i hi pinta els ulls oberts. */
function WakeUp({ tio }: { tio: Extract<(typeof TIOS)[number], { wake: unknown }> }) {
  return (
    <svg viewBox={`0 0 ${tio.w} ${tio.h}`} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      {tio.wake.hide.map(([x, y, w, h], i) => (
        <rect key={`h${i}`} x={x - 0.5} y={y - 0.5} width={w + 1} height={h + 1} fill={CREAM} />
      ))}
      {tio.wake.draw.map(([x, y, w, h], i) => (
        <rect key={`d${i}`} x={x} y={y} width={w} height={h} fill="#FF716C" />
      ))}
    </svg>
  );
}

export default function TioStage({
  tio,
  onHit,
  onGift,
  className = '',
  style,
  children,
}: {
  tio: number;
  /** Cada cop encertat: retorna què caga el tió (null = només es mou). */
  onHit?: () => HitResult;
  /** Toc al regal un cop ha sortit. */
  onGift?: () => void;
  className?: string;
  style?: React.CSSProperties;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const zone = useRef<HTMLDivElement>(null);
  const tioRef = useRef<HTMLButtonElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const eyesT = useRef<number>(0);
  const [stickOn, setStickOn] = useState(false);
  const [swing, setSwing] = useState(false);
  const [ouch, setOuch] = useState(false);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [gift, setGift] = useState(false);
  const [stickW, setStickW] = useState(96);
  const tioAnim = useAnimationControls();
  const t = TIOS[tio] ?? TIOS[0];
  // Si el tió caga, es deixa espai a sota perquè hi caiguin les coses.
  const withGround = !!onGift;

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      clearTimeout(eyesT.current);
    },
    [],
  );

  // El pal s'escala perquè el seu píxel faci el mateix que el del tió en pantalla.
  useEffect(() => {
    const el = tioRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const tioPx = (el.clientWidth / t.w) * t.px;
      if (tioPx > 0) setStickW((tioPx * STICK_VW) / STICK_PX);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [t]);

  const stickWRef = useRef(stickW);
  stickWRef.current = stickW;
  /** Posa la punta del pal (cantonada superior esquerra) just on és el punter. Coordenades de pantalla. */
  const place = (x: number, y: number) => {
    if (!stick.current) return;
    const k = stickWRef.current / STICK_VW;
    stick.current.style.transform = `translate3d(${x - 13 * k}px, ${y - 16 * k}px, 0)`;
  };

  const doSwing = () => {
    setSwing(true);
    timers.current.push(window.setTimeout(() => setSwing(false), 110));
  };

  const strike = useCallback(() => {
    unlockAudio();
    sfxHit();
    navigator.vibrate?.(12);
    setOuch(true);
    clearTimeout(eyesT.current);
    eyesT.current = window.setTimeout(() => setOuch(false), 380);
    void tioAnim.start({
      scaleY: [1, 0.86, 1.05, 1],
      scaleX: [1, 1.08, 0.97, 1],
      rotate: reduce ? 0 : [0, -2, 1.5, 0],
      transition: { duration: 0.35, times: [0, 0.25, 0.6, 1] },
    });
    const res = onHit?.() ?? null;
    if (res === 'item') {
      sfxPlop();
      const d: Drop = {
        id: Date.now() + Math.random(),
        idx: Math.floor(Math.random() * DROPS.length),
        landX: dropX(),
        landY: Math.random() * 9,
        rot: (Math.random() - 0.5) * 40,
      };
      setDrops((ds) => [...ds.slice(-11), d]);
    } else if (res === 'gift') {
      window.setTimeout(sfxTada, 120);
      navigator.vibrate?.([30, 40, 30, 40, 120]);
      setGift(true);
    }
  }, [onHit, reduce, tioAnim]);

  const onTio = (x: number, y: number) => {
    const r = tioRef.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  /*
   * Amb ratolí, el pal és el cursor de tota la pàgina mentre l'escena és a la pantalla
   * (la classe `stick-page` amaga el cursor del sistema). Clicar a qualsevol lloc fa el gest de picar.
   */
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('stick-page');
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      place(e.clientX, e.clientY);
      setStickOn(true);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      place(e.clientX, e.clientY);
      doSwing();
    };
    const leave = () => setStickOn(false);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    document.documentElement.addEventListener('mouseleave', leave);
    return () => {
      root.classList.remove('stick-page');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.documentElement.removeEventListener('mouseleave', leave);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-gift]')) return;
    // Amb el dit: el pal apareix on has tocat i pica (amb ratolí ja ho fa el cursor).
    if (e.pointerType !== 'mouse') {
      place(e.clientX, e.clientY);
      setStickOn(true);
      timers.current.push(window.setTimeout(() => setStickOn(false), 520));
      doSwing();
    }
    if (onTio(e.clientX, e.clientY)) strike();
  };

  return (
    <div
      ref={zone}
      style={style}
      className={`relative select-none touch-manipulation ${className}`}
      onPointerDown={onPointerDown}
    >
      {/* Tió, centrat */}
      <button
        ref={tioRef}
        type="button"
        aria-label="Pica el tió"
        onClick={(e) => {
          // Teclat (detail 0): Enter o espai també piquen.
          if (e.detail === 0) {
            doSwing();
            strike();
          }
        }}
        className={`absolute left-[8%] w-[84%] focus-visible:outline-offset-8 ${withGround ? 'top-[2%]' : 'bottom-[4%]'}`}
      >
        <motion.div animate={tioAnim} style={{ originY: 1 }} className="relative">
          {/* Silueta plena del color del fons: el tió és opac (no s'hi veu el bosc a través) */}
          <svg viewBox="0 0 55 37" shapeRendering="crispEdges" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d={runsPath(rowFill(TIO_SILHOUETTES[tio] ?? TIO_SILHOUETTES[0]))} fill="#FFF8EB" />
          </svg>
          <img src={t.src} alt={`Tió: ${t.label}`} draggable={false} className="pixelated relative block h-auto w-full" />
          {ouch && ('wake' in t ? <WakeUp tio={t} /> : <ClosedEyes tio={t} />)}
        </motion.div>
      </button>

      {/* El que caga: surt pel darrere i cau a terra, a sota del tió */}
      {drops.map((d) => {
        const D = DROPS[d.idx];
        // Sortida: la cua del tió (≈ 82 % d'amplada, a l'alçada de les potes).
        const fromX = ((82 - d.landX - DROP_W / 2) / DROP_W) * 100;
        return (
          <motion.div
            key={d.id}
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: `${d.landX}%`, bottom: `${2 + d.landY}%`, width: `${DROP_W}%` }}
            initial={reduce ? { opacity: 0 } : { x: `${fromX}%`, y: '-190%', scale: 0.35, rotate: 0 }}
            animate={reduce ? { opacity: 1 } : { x: '0%', y: ['-190%', '-260%', '0%', '-18%', '0%'], scale: 1, rotate: d.rot }}
            transition={{ duration: 0.8, times: [0, 0.25, 0.7, 0.85, 1], ease: 'easeOut' }}
          >
            <Pix sprite={D.sprite} className="h-auto w-full" />
          </motion.div>
        );
      })}

      {/* El regal: cau al mig, a sota del tió, i batega */}
      <AnimatePresence>
        {gift && (
          <motion.button
            data-gift
            type="button"
            onClick={onGift}
            aria-label="Obre el regal"
            className="absolute bottom-[3%] z-10"
            style={{ left: `${GIFT_LEFT}%`, width: `${GIFT_W}%` }}
            initial={reduce ? { opacity: 0 } : { x: '60%', y: '-120%', scale: 0.3, rotate: -30 }}
            animate={reduce ? { opacity: 1 } : { x: '0%', y: ['-120%', '-170%', '0%', '-10%', '0%'], scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          >
            <motion.div
              animate={reduce ? undefined : { scale: [1, 1.08, 1], rotate: [0, -4, 4, 0] }}
              transition={{ delay: 1, duration: 0.9, repeat: Infinity, repeatDelay: 0.4 }}
            >
              {/* Amb farcit, perquè tapi el que hi ha a terra */}
              <GiftBox open={false} tight className="block h-auto w-full" />
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>

      {children}

      {/* Pal (farcit del color del fons perquè tapi el tió), per sobre de tota la pàgina */}
      {createPortal(
<div
        ref={stick}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[60]"
        style={{ width: stickW, height: (stickW * 209) / STICK_VW, opacity: stickOn ? 1 : 0, transition: 'opacity 120ms' }}
      >
        <Stick
          className="h-full w-full"
          style={{
            transformOrigin: '100% 100%',
            transform: `rotate(${swing ? -4 : 12}deg)`,
            transition: swing ? 'transform 70ms ease-in' : 'transform 220ms cubic-bezier(.2,.8,.3,1.2)',
          }}
        />
      </div>,
        document.body,
      )}
    </div>
  );
}
