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
import { DROPS, GIFT } from '../lib/sprites';
import { sfxHit, sfxPlop, sfxTada, unlockAudio } from '../lib/sound';
import { Pix } from './Pix';
import { runsPath } from './PixelArt';
import { clipOut, rowFill, TIO_SILHOUETTES } from '../lib/pixelart';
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

/** Mode retícula: tot (tió, el que caga, regal i pal) a píxels enters de `px`, en una escena de `cols`×`rows` cel·les. */
export interface StageGrid {
  px: number;
  cols: number;
  rows: number;
}
/*
 * Mode retícula (el simulador de l'editor): el tió caga pel darrere, a terra al costat de la cua (no a sota),
 * perquè l'escena sigui baixa i sempre càpiga dins la manta.
 * Files: marge, tió (37) i marge. Columnes: marge, tió (55), espai, regal (17) i marge.
 */
export const STAGE_ROWS = 1 + 37 + 1;
export const STAGE_MIN_COLS = 1 + 55 + 1 + 17 + 1;
const DROP_N = 12; // els sprites del que caga fan 12×12
/** Cel·la (dins del tió de 55×37) d'on surt el que caga: la cua. */
const TAIL = { c: 44, r: 24 };

/** Al SVG del pal, cada píxel fa 6,52 unitats sobre 124 d'amplada. */
const STICK_PX = 6.52;
const STICK_VW = 124;
/** Punta del pal (on pica), en unitats del SVG des de l'esquerra. */
const STICK_TIP = 13;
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

/** Esborra de la silueta (55×37) la caixa [x, y, w, h] en unitats del SVG (6 per píxel). */
function clearBox(rows: readonly string[], [x, y, w, h]: readonly number[]) {
  const [c0, r0, c1, r1] = [x / 6, y / 6, (x + w) / 6, (y + h) / 6];
  return rows.map((r, i) => (i < r0 || i >= r1 ? r : r.slice(0, c0) + '.'.repeat(c1 - c0) + r.slice(c1)));
}

/**
 * Tió en repòs: parpelleja de tant en tant (a vegades dues vegades) i respira, pujant i baixant un píxel del dibuix.
 * El dormilega no obre els ulls: només respira.
 */
export function IdleTio({ tio, className = '' }: { tio: number; className?: string }) {
  const t = TIOS[tio] ?? TIOS[0];
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!(t.eyes as readonly unknown[]).length) return;
    let id = 0;
    const close = (then: () => void) => {
      setBlink(true);
      id = window.setTimeout(() => (setBlink(false), then()), 140);
    };
    const loop = () => {
      id = window.setTimeout(() => close(() => (Math.random() < 0.25 ? (id = window.setTimeout(() => close(loop), 160)) : loop())), 2200 + Math.random() * 2600);
    };
    loop();
    return () => clearTimeout(id);
  }, [t]);
  const px = `${100 / 37}%`; // un píxel del dibuix, en % de l'alçada del tió
  return (
    <motion.div
      className={`relative ${className}`}
      animate={reduce ? undefined : { y: ['0%', `-${px}`, '0%'] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: (v: number) => Math.round(v * 2) / 2 }}
    >
      <img src={t.src} alt={`Tió: ${t.label}`} draggable={false} className="pixelated block h-auto w-full" />
      {blink && <ClosedEyes tio={t} />}
    </motion.div>
  );
}

/** El dormilega es desperta: tapa les ZZZ i els ulls tancats i hi pinta els ulls oberts. */
function WakeUp({ tio, zzz = true }: { tio: Extract<(typeof TIOS)[number], { wake: unknown }>; zzz?: boolean }) {
  return (
    <svg viewBox={`0 0 ${tio.w} ${tio.h}`} className="pixelated pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      {tio.wake.hide.slice(zzz ? 0 : 1).map(([x, y, w, h], i) => (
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
  zzz = true,
  grid,
}: {
  tio: number;
  /** false: amaga les ZZZ del dormilega (retallades, sense taca de fons). */
  zzz?: boolean;
  /** Mode retícula (pixel-perfect): l'escena fa cols×rows cel·les de px. */
  grid?: StageGrid;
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
  const dropN = useRef(0);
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
  const sil = TIO_SILHOUETTES[tio] ?? TIO_SILHOUETTES[0];
  const zzzBox = !zzz && 'zzz' in t ? t.zzz : null;
  const g = grid
    ? (() => {
        // El tió i el regal, centrats junts; el regal just darrere la cua.
        const tioC = Math.max(1, Math.floor((grid.cols - (STAGE_MIN_COLS - 2)) / 2));
        const tioR = 1;
        const giftC = tioC + 55 + 1;
        const ground = tioR + 37; // fila just sota les potes
        const giftR = ground - GIFT.length;
        // Llocs a terra per al que caga: primer on anirà el regal (se'n retira quan surt) i després cap a la dreta.
        const giftSlot = giftC + Math.floor((GIFT[0].length - DROP_N) / 2);
        const slots = [giftSlot];
        for (let x = giftC + GIFT[0].length + 1; x + DROP_N <= grid.cols - 1; x += DROP_N + 1) slots.push(x);
        return { ...grid, tioC, tioR, giftC, giftR, ground, giftSlot, slots };
      })()
    : null;
  const gRef = useRef(g);
  gRef.current = g;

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
      const tioPx = gRef.current ? gRef.current.px : (el.clientWidth / t.w) * t.px;
      if (tioPx > 0) setStickW((tioPx * STICK_VW) / STICK_PX);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [t]);

  const stickWRef = useRef(stickW);
  stickWRef.current = stickW;
  /*
   * Posa la punta del pal just on és el punter (coordenades de pantalla), ajustada a la retícula del pal.
   * Si piques des de l'esquerra del tió, el pal apunta cap a la dreta (mirall); des de la dreta, cap a l'esquerra.
   */
  const [flip, setFlip] = useState(false);
  const flipRef = useRef(false);
  const place = (x: number, y: number) => {
    if (!stick.current) return;
    const k = stickWRef.current / STICK_VW;
    const cell = STICK_PX * k;
    const r = tioRef.current?.getBoundingClientRect();
    if (r) {
      // Histèresi: només canvia de costat quan el punter ha passat prou el mig del tió (sense pampallugues al centre).
      const mid = r.left + r.width / 2;
      const band = r.width * 0.12;
      const f = flipRef.current ? x < mid + band : x < mid - band;
      if (f !== flipRef.current) {
        flipRef.current = f;
        setFlip(f);
      }
    }
    const snap = (v: number) => Math.round(v / cell) * cell;
    // La punta (x = 13 del SVG) sempre sota el punter; el mirall gira al voltant de la punta.
    stick.current.style.transform = `translate3d(${snap(x - STICK_TIP * k)}px, ${snap(y - 16 * k)}px, 0)`;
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
    if (g) {
      void tioAnim.start({ y: [0, g.px * 2, -g.px, 0], transition: { duration: 0.32, times: [0, 0.3, 0.65, 1], ease: (v: number) => Math.round(v * 3) / 3 } });
    } else void tioAnim.start({
      scaleY: [1, 0.86, 1.05, 1],
      scaleX: [1, 1.08, 0.97, 1],
      rotate: reduce ? 0 : [0, -2, 1.5, 0],
      transition: { duration: 0.35, times: [0, 0.25, 0.6, 1] },
    });
    const res = onHit?.() ?? null;
    if (res === 'item') {
      sfxPlop();
      const G = gRef.current;
      const d: Drop = G
        ? (() => {
            // En cel·les: llocs fixos a banda i banda del regal, sense trepitjar-se.
            // Quan s'omplen, la nova ocupa el lloc de la més antiga (es retira de l'escena).
            const n = dropN.current++;
            const total = Math.max(1, G.slots.length);
            return {
              id: Date.now() + Math.random(),
              idx: Math.floor(Math.random() * DROPS.length),
              landX: G.slots[n % total] ?? 1,
              landY: G.ground - DROP_N,
              rot: 0,
            };
          })()
        : {
            id: Date.now() + Math.random(),
            idx: Math.floor(Math.random() * DROPS.length),
            landX: dropX(),
            landY: Math.random() * 9,
            rot: (Math.random() - 0.5) * 40,
          };
      const keep = G ? Math.max(1, G.slots.length) - 1 : 11;
      setDrops((ds) => [...ds.slice(ds.length - keep), d]);
    } else if (res === 'gift') {
      window.setTimeout(sfxTada, 120);
      navigator.vibrate?.([30, 40, 30, 40, 120]);
      setGift(true);
      // El regal cau on hi havia la primera cosa: la treu perquè el regal quedi sol i es vegi clar.
      const G = gRef.current;
      if (G) setDrops((ds) => ds.filter((d) => d.landX !== G.giftSlot));
    }
  }, [onHit, reduce, tioAnim]);

  const onTio = (x: number, y: number) => {
    const r = tioRef.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  /*
   * Amb ratolí, el pal fa de cursor només dins l'escena del tió (la classe `stick-zone` hi amaga el cursor del sistema).
   * Sobre el regal, en canvi, surt la mà de clicar i el pal s'amaga.
   */
  useEffect(() => {
    const inside = (e: PointerEvent) => {
      const z = zone.current?.getBoundingClientRect();
      if (!z) return false;
      const over = e.clientX >= z.left && e.clientX <= z.right && e.clientY >= z.top && e.clientY <= z.bottom;
      return over && !(e.target as Element | null)?.closest?.('[data-gift]');
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      place(e.clientX, e.clientY);
      setStickOn(inside(e));
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !inside(e)) return;
      place(e.clientX, e.clientY);
      doSwing();
    };
    const leave = () => setStickOn(false);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    document.documentElement.addEventListener('mouseleave', leave);
    return () => {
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
      style={g ? { ...style, width: g.cols * g.px, height: g.rows * g.px } : style}
      className={`stick-zone relative select-none touch-manipulation ${className}`}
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
        className={`absolute focus-visible:outline-offset-8 ${g ? '' : `left-[8%] w-[84%] ${withGround ? 'top-[2%]' : 'bottom-[4%]'}`}`}
        style={g ? { left: g.tioC * g.px, top: g.tioR * g.px, width: 55 * g.px } : undefined}
      >
        <motion.div animate={tioAnim} style={{ originY: 1 }} className="relative">
          {/* Silueta plena del color del fons: el tió és opac (no s'hi veu el bosc a través) */}
          <svg viewBox="0 0 55 37" shapeRendering="crispEdges" className="absolute inset-0 h-full w-full" aria-hidden>
            <path d={runsPath(rowFill(zzzBox ? clearBox(sil, zzzBox) : sil))} fill="#FFF8EB" />
          </svg>
          <img src={t.src} alt={`Tió: ${t.label}`} draggable={false} className="pixelated relative block h-auto w-full" style={zzzBox ? { clipPath: clipOut(zzzBox, t.w, t.h) } : undefined} />
          {ouch && ('wake' in t ? <WakeUp tio={t} zzz={!zzzBox} /> : <ClosedEyes tio={t} />)}
        </motion.div>
      </button>

      {/* El que caga: surt per la cua i cau a terra, darrere del tió */}
      {g &&
        drops.map((d) => {
          const D = DROPS[d.idx];
          // Surt de la cua del tió i cau fins a la seva cel·la, sempre en píxels sencers.
          const dx = (g.tioC + TAIL.c - DROP_N / 2 - d.landX) * g.px;
          const dy = (g.tioR + TAIL.r - d.landY) * g.px;
          const steps = (v: number) => Math.round(v * 8) / 8;
          return (
            <motion.div
              key={d.id}
              aria-hidden
              className="pointer-events-none absolute"
              style={{ left: d.landX * g.px, top: d.landY * g.px, width: DROP_N * g.px }}
              initial={reduce ? { opacity: 0 } : { x: dx, y: dy }}
              animate={reduce ? { opacity: 1 } : { x: [dx, dx / 2, 0, 0, 0], y: [dy, dy - 8 * g.px, 0, -2 * g.px, 0] }}
              transition={{ duration: 0.8, times: [0, 0.3, 0.7, 0.85, 1], ease: steps }}
            >
              <Pix sprite={D.sprite} className="block h-auto w-full" />
            </motion.div>
          );
        })}
      {!g && drops.map((d) => {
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

      {/* El regal: surt per la cua (al simulador cau darrere el tió; a qui rep, al mig, a sota) i batega */}
      <AnimatePresence>
        {gift && g && (
          <motion.button
            data-gift
            type="button"
            onClick={onGift}
            aria-label="Obre el regal"
            className="absolute z-10"
            style={{ left: g.giftC * g.px, top: g.giftR * g.px, width: GIFT[0].length * g.px }}
            initial={reduce ? { opacity: 0 } : { x: (g.tioC + TAIL.c - 8 - g.giftC) * g.px, y: (g.tioR + TAIL.r - 10 - g.giftR) * g.px }}
            animate={
              reduce
                ? { opacity: 1 }
                : {
                    x: [(g.tioC + TAIL.c - 8 - g.giftC) * g.px, ((g.tioC + TAIL.c - 8 - g.giftC) * g.px) / 2, 0, 0, 0],
                    y: [(g.tioR + TAIL.r - 10 - g.giftR) * g.px, (g.tioR + TAIL.r - 18 - g.giftR) * g.px, 0, -2 * g.px, 0],
                  }
            }
            transition={{ duration: 0.9, times: [0, 0.3, 0.7, 0.85, 1], ease: (v: number) => Math.round(v * 8) / 8 }}
          >
            <motion.div
              animate={reduce ? undefined : { y: [0, -g.px, 0] }}
              transition={{ delay: 1, duration: 0.5, repeat: Infinity, repeatDelay: 0.5, ease: (v: number) => Math.round(v * 2) / 2 }}
            >
              <Pix sprite={GIFT} className="block h-auto w-full" />
            </motion.div>
          </motion.button>
        )}
        {gift && !g && (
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
        {/* Mirall al voltant de la punta: en canviar de costat, el pal gira suaument sense moure la punta */}
        <div
          className="h-full w-full"
          style={{ transform: `scaleX(${flip ? -1 : 1})`, transformOrigin: `${(STICK_TIP / STICK_VW) * 100}% 0`, transition: 'transform 180ms cubic-bezier(.3,.7,.4,1)' }}
        >
          <Stick
            className="h-full w-full"
            style={{
              transform: `translateY(${swing ? Math.round((2 * stickW * STICK_PX) / STICK_VW) : 0}px)`,
              transition: swing ? 'transform 60ms steps(2)' : 'transform 160ms steps(2)',
            }}
          />
        </div>
      </div>,
        document.body,
      )}
    </div>
  );
}
