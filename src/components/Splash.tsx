/*
 * Pantalla d'entrada («Caga el tió de Nadal digital»): títol en píxels, el tió, el pal i un regal.
 * El regal s'obre sol (o en passar-hi el ratolí / tocar-lo) i deixa veure el botó per entrar.
 * Composició en un marc de 1440×760 unitats que s'escala amb el contenidor (cqw).
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Pix } from '../pixel/Pix';
import { PAL, TIO_FILL, TIO_IDLE, TIO_STRIPES } from '../pixel/sprites';

/** Dues composicions: horitzontal (com el dibuix) i vertical (mòbil). Unitats del marc. */
interface Layout {
  w: number;
  h: number;
  font: number;
  words: { t: string; x: number; y: number; green?: boolean }[];
  tio: { x: number; y: number; w: number };
  pal: { x: number; y: number; w: number };
  gift: { x: number; y: number; w: number };
  btn: number;
}
const WIDE: Layout = {
  w: 1440,
  h: 760,
  font: 192,
  words: [
    { t: 'CAGA', x: 70, y: 70 },
    { t: 'EL', x: 640, y: 70, green: true },
    { t: 'TIÓ', x: 930, y: 70 },
    { t: 'DE', x: 70, y: 295, green: true },
    { t: 'NADAL', x: 760, y: 295 },
    { t: 'DIGITAL', x: 70, y: 520 },
  ],
  tio: { x: 290, y: 200, w: 490 },
  pal: { x: 842, y: 40, w: 145 },
  gift: { x: 895, y: 392, w: 365 }, // base de la capsa = base de «DIGITAL»
  btn: 26,
};
const TALL: Layout = {
  w: 800,
  h: 1170,
  font: 168,
  words: [
    { t: 'CAGA', x: 30, y: 40 },
    { t: 'EL', x: 560, y: 40, green: true },
    { t: 'TIÓ', x: 30, y: 250 },
    { t: 'DE', x: 470, y: 250, green: true },
    { t: 'NADAL', x: 30, y: 830 },
    { t: 'DIGITAL', x: 30, y: 1000 },
  ],
  tio: { x: 20, y: 470, w: 440 },
  pal: { x: 380, y: 200, w: 90 },
  gift: { x: 480, y: 570, w: 300 },
  btn: 26,
};
let FW = WIDE.w;
const u = (v: number) => `${(v / FW) * 100}cqw`;

/** Paraula del títol, posada a (x, y) en unitats del marc. */
function Word({ x, y, children, green = false, delay = 0 }: { x: number; y: number; children: string; green?: boolean; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`absolute whitespace-nowrap font-display leading-none ${green ? 'text-pine' : 'text-red'}`}
      style={{ left: u(x), top: u(y), fontSize: u(FONT), letterSpacing: '-0.13em' }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.5, delay }}
    >
      {children}
    </motion.span>
  );
}

/** Regal del dibuix: tapa amb llaç i capsa amb punts. La tapa s'aixeca quan `open`. */
function Gift({ open, label, onEnter, onOpen, at, btn }: { open: boolean; label: string; onEnter: () => void; onOpen: () => void; at: Layout['gift']; btn: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="absolute"
      style={{ left: u(at.x), top: u(at.y), width: u(at.w), height: u(at.w * 0.82), originX: 0.5, originY: 1 }}
      onPointerEnter={onOpen}
      onPointerDown={onOpen}
      // Tancat: tremola a cops (vol que l'obris). Obert: quiet.
      animate={!open && !reduce ? { rotate: [0, -3, 3, -2.5, 2.5, -1, 0], y: [0, -2, 0, -1, 0, 0, 0] } : { rotate: 0, y: 0 }}
      transition={!open && !reduce ? { duration: 0.6, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.9 } : { type: 'spring', bounce: 0, duration: 0.3 }}
    >
      {/* Capsa */}
      <svg viewBox="0 0 36 12" shapeRendering="crispEdges" className="absolute bottom-0 left-[2%] w-[96%]" aria-hidden>
        <rect x="0.5" y="0.5" width="35" height="11" fill="#FFFFFF" stroke="#111111" strokeWidth="1" />
        {[3, 6, 9].flatMap((y) => Array.from({ length: 11 }, (_, i) => <rect key={`${i}-${y}`} x={2.5 + i * 3} y={y - 0.5} width="1" height="1" fill="#111111" />))}
      </svg>
      {/* Botó per entrar (surt de dins la capsa) */}
      <AnimatePresence>
        {open && (
          <motion.button
            type="button"
            onClick={onEnter}
            className="absolute left-1/2 flex items-center gap-[0.6em] whitespace-nowrap bg-pine px-[1.1em] py-[0.7em] font-display uppercase leading-none text-white transition-[filter] hover:brightness-110 active:brightness-95"
            style={{ bottom: '43%', fontSize: `clamp(11px, ${u(btn)}, 22px)`, x: '-50%', clipPath: 'polygon(0 12%,3% 12%,3% 0,97% 0,97% 12%,100% 12%,100% 88%,97% 88%,97% 100%,3% 100%,3% 88%,0 88%)' }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.5, delay: reduce ? 0 : 0.12 }}
          >
            {label} <span aria-hidden>›</span>
          </motion.button>
        )}
      </AnimatePresence>
      {/* Tapa amb llaç */}
      <motion.svg
        viewBox="0 0 38 10"
        shapeRendering="crispEdges"
        className="pointer-events-none absolute left-0 w-full"
        style={{ bottom: '36%', originX: 0.5, originY: 1 }}
        animate={open && !reduce ? { y: '-120%', rotate: -4 } : open ? { y: '-120%' } : { y: 0, rotate: 0 }}
        transition={{ type: 'spring', bounce: 0.3, duration: 0.6 }}
        aria-hidden
      >
        {/* llaç: dues anelles */}
        <path d="M13 0h4v1h1v1h1v1h-1v1h-1v1h-4v-1h-1v-1h-1v-1h1v-1h1zM21 0h4v1h1v1h1v1h-1v1h-1v1h-4v-1h-1v-1h-1v-1h1v-1h1z" fill="#111111" />
        <path d="M13 1h4v1h1v1h-1v1h-4v-1h-1v-1h1zM21 1h4v1h1v1h-1v1h-4v-1h-1v-1h1z" fill="#FFFFFF" />
        <rect x="0.5" y="5.5" width="37" height="4" fill="#FFFFFF" stroke="#111111" strokeWidth="1" />
        <rect x="1" y="7" width="36" height="1" fill="#111111" />
      </motion.svg>
    </motion.div>
  );
}

let FONT = WIDE.font;
const KEY = 'tio.splash.v1:';
export const splashSeen = (scope: string) => {
  try {
    return window.sessionStorage.getItem(KEY + scope) === '1';
  } catch {
    return false;
  }
};

/** `scope`: identifica l'entrada (una per sessió i per pàgina/enllaç). `cta`: text del botó. */
export default function Splash({ open, onClose, cta, scope }: { open: boolean; onClose: () => void; cta: string; scope: string }) {
  const reduce = useReducedMotion();
  const [gift, setGift] = useState(false);
  const [tall, setTall] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-aspect-ratio: 1/1)');
    const on = () => setTall(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const L = tall ? TALL : WIDE;
  FW = L.w;
  FONT = L.font;
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setGift(true), 4000); // si no l'han obert passant-hi el cursor, s'obre sol
    return () => window.clearTimeout(t);
  }, [open, reduce]);
  const enter = () => {
    try {
      window.sessionStorage.setItem(KEY + scope, '1');
    } catch {
      /* tornarà a sortir */
    }
    onClose();
  };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Enter' && enter();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-white"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label="Caga el tió de Nadal digital"
        >
          <div className="relative [container-type:inline-size]" style={{ aspectRatio: `${L.w} / ${L.h}`, width: `min(94vw, calc(92dvh * ${L.w} / ${L.h}))` }}>
            {L.words.map((w, i) => (
              <Word key={w.t} x={w.x} y={w.y} green={w.green} delay={i * 0.05}>
                {w.t}
              </Word>
            ))}

            {/* Tió i terra */}
            <motion.svg
              viewBox="0 0 70 54"
              shapeRendering="crispEdges"
              className="absolute"
              style={{ left: u(L.tio.x), top: u(L.tio.y), width: u(L.tio.w) }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.3, duration: 0.6, delay: 0.3 }}
              aria-hidden
            >
              <Pix sprite={TIO_FILL} color="#FFFFFF" />
              <Pix sprite={TIO_STRIPES} color="#111111" />
              <Pix sprite={TIO_IDLE} color="#111111" />
              <rect x="0" y="52" width="70" height="1" fill="#111111" />
            </motion.svg>

            {/* Pal, inclinat cap al tió */}
            <motion.svg
              viewBox="0 0 17 27"
              shapeRendering="crispEdges"
              className="absolute"
              style={{ left: u(L.pal.x), top: u(L.pal.y), width: u(L.pal.w), originX: 0.2, originY: 1 }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: 18 }}
              animate={{ opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', bounce: 0.45, duration: 0.7, delay: 0.45 }}
              aria-hidden
            >
              <g transform="translate(17 0) scale(-1 1)">
                <Pix sprite={PAL} color="#111111" fill="#FFFFFF" />
              </g>
            </motion.svg>

            <Gift open={gift} label={cta} onEnter={enter} onOpen={() => setGift(true)} at={L.gift} btn={L.btn} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
