/*
 * Escena del tió amb el pal.
 *  - Amb ratolí: el pal (SVG) fa de cursor dins l'escena i, en clicar, pica.
 *  - Amb el dit: en tocar, el pal apareix on has tocat i pica.
 *  - Quan el cop encerta el tió, aquest s'aixafa i (segons `onHit`) caga una cosa o el regal.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { GIFT_SRC, STICK_SRC, TIOS } from '../lib/model';
import { DROPS } from '../lib/sprites';
import { sfxHit, sfxPlop, sfxTada, unlockAudio } from '../lib/sound';
import { Pix } from './Pix';

export type HitResult = 'item' | 'gift' | null;

interface Drop {
  id: number;
  idx: number;
  /** On aterra (en % de l'amplada de l'escena) */
  landX: number;
  rot: number;
}

const STICK_W = 64; // px
const STICK_H = (STICK_W * 209) / 124;

export default function TioStage({
  tio,
  onHit,
  onGift,
  keepDrops = false,
  className = '',
  children,
}: {
  tio: number;
  /** Cada cop encertat: retorna què caga el tió. */
  onHit?: () => HitResult;
  /** Toc al regal un cop ha sortit. */
  onGift?: () => void;
  /** Les coses cagades es queden a terra (receptor) o desapareixen (portada). */
  keepDrops?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const zone = useRef<HTMLDivElement>(null);
  const tioRef = useRef<HTMLButtonElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const swingT = useRef<number[]>([]);
  const [stickOn, setStickOn] = useState(false);
  const [swing, setSwing] = useState(false);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [gift, setGift] = useState(false);
  const tioAnim = useAnimationControls();
  const t = TIOS[tio] ?? TIOS[0];

  useEffect(() => () => swingT.current.forEach(clearTimeout), []);

  const place = (x: number, y: number) => {
    const r = zone.current?.getBoundingClientRect();
    if (!r || !stick.current) return;
    // La punta del pal (cantonada superior esquerra) queda just on és el punter.
    stick.current.style.transform = `translate3d(${x - r.left - 6}px, ${y - r.top - 8}px, 0)`;
  };

  const doSwing = () => {
    swingT.current.forEach(clearTimeout);
    setSwing(true);
    swingT.current = [window.setTimeout(() => setSwing(false), 110)];
  };

  const strike = useCallback(() => {
    unlockAudio();
    sfxHit();
    navigator.vibrate?.(12);
    void tioAnim.start({
      scaleY: [1, 0.86, 1.05, 1],
      scaleX: [1, 1.08, 0.97, 1],
      rotate: reduce ? 0 : [0, -2, 1.5, 0],
      transition: { duration: 0.35, times: [0, 0.25, 0.6, 1] },
    });
    const res = onHit?.() ?? null;
    if (res === 'item') {
      sfxPlop();
      const d: Drop = { id: Date.now() + Math.random(), idx: Math.floor(Math.random() * DROPS.length), landX: 4 + Math.random() * 82, rot: (Math.random() - 0.5) * 50 };
      setDrops((ds) => [...ds.slice(keepDrops ? -14 : -4), d]);
      if (!keepDrops) window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1600);
    } else if (res === 'gift') {
      window.setTimeout(sfxTada, 120);
      navigator.vibrate?.([30, 40, 30, 40, 120]);
      setGift(true);
    }
  }, [onHit, keepDrops, reduce, tioAnim]);

  const onTio = (x: number, y: number) => {
    const r = tioRef.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-gift]')) return;
    place(e.clientX, e.clientY);
    if (e.pointerType !== 'mouse') {
      setStickOn(true);
      swingT.current.push(window.setTimeout(() => setStickOn(false), 520));
    }
    doSwing();
    if (onTio(e.clientX, e.clientY)) strike();
  };

  return (
    <div
      ref={zone}
      className={`stick-zone relative select-none touch-manipulation ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') {
          place(e.clientX, e.clientY);
          if (!stickOn) setStickOn(true);
        }
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setStickOn(false)}
    >
      {/* Terra */}
      <div aria-hidden className="absolute inset-x-[4%] bottom-[3%] h-[3px] bg-[repeating-linear-gradient(90deg,#FF716C_0_6px,transparent_6px_12px)] opacity-50" />

      {/* Tió */}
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
        className="absolute bottom-[15%] left-[3%] w-[80%] focus-visible:outline-offset-8"
      >
        <motion.img
          src={t.src}
          alt={`Tió: ${t.label}`}
          draggable={false}
          animate={tioAnim}
          style={{ originY: 1 }}
          className="pixelated block h-auto w-full"
        />
      </button>

      {/* El que caga */}
      {drops.map((d) => {
        const D = DROPS[d.idx];
        return (
          <motion.div
            key={d.id}
            aria-hidden
            className="pointer-events-none absolute bottom-[3%] w-[11%]"
            style={{ left: `${d.landX}%` }}
            initial={reduce ? { opacity: 0 } : { x: `${(72 - d.landX) * 9}%`, y: '-380%', scale: 0.4, rotate: 0, opacity: 1 }}
            animate={reduce ? { opacity: keepDrops ? 1 : [1, 1, 0] } : { x: '0%', y: ['-380%', '-560%', '0%', '-30%', '0%'], scale: 1, rotate: d.rot, opacity: keepDrops ? 1 : [1, 1, 1, 1, 0] }}
            transition={{ duration: keepDrops ? 0.75 : 1.5, times: keepDrops ? [0, 0.3, 0.7, 0.85, 1] : [0, 0.15, 0.4, 0.5, 1], ease: 'easeOut' }}
          >
            <Pix sprite={D.sprite} className="h-auto w-full" />
          </motion.div>
        );
      })}

      {/* El regal */}
      <AnimatePresence>
        {gift && (
          <motion.button
            data-gift
            type="button"
            onClick={onGift}
            aria-label="Obre el regal"
            className="absolute bottom-[3%] right-[2%] z-10 w-[24%]"
            initial={reduce ? { opacity: 0 } : { x: '-80%', y: '-140%', scale: 0.3, rotate: -30 }}
            animate={reduce ? { opacity: 1 } : { x: '0%', y: ['-140%', '-220%', '0%', '-12%', '0%'], scale: 1, rotate: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          >
            <motion.img
              src={GIFT_SRC}
              alt=""
              draggable={false}
              className="pixelated block h-auto w-full"
              animate={reduce ? undefined : { scale: [1, 1.08, 1], rotate: [0, -4, 4, 0] }}
              transition={{ delay: 1, duration: 0.9, repeat: Infinity, repeatDelay: 0.4 }}
            />
          </motion.button>
        )}
      </AnimatePresence>

      {children}

      {/* Pal */}
      <div
        ref={stick}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-20"
        style={{ width: STICK_W, height: STICK_H, opacity: stickOn ? 1 : 0, transition: 'opacity 120ms' }}
      >
        <img
          src={STICK_SRC}
          alt=""
          draggable={false}
          className="pixelated h-full w-full"
          style={{
            transformOrigin: '100% 100%',
            transform: `rotate(${swing ? -4 : 12}deg)`,
            transition: swing ? 'transform 70ms ease-in' : 'transform 220ms cubic-bezier(.2,.8,.3,1.2)',
          }}
        />
      </div>
    </div>
  );
}
