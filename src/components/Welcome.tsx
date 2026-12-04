/*
 * Benvinguda: com funciona en dues targetes (1 prepares el tió · 2 l'envies i el fan cagar).
 * Surt la primera visita (es recorda al navegador) i es torna a obrir amb «Com funciona?».
 */
import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Pix } from '../pixel/Pix';
import { MANDARINA, PAL, REGAL, TIO_FILL, TIO_IDLE, TIO_STRIPES, TORRO } from '../pixel/sprites';

const SEEN = 'tio.welcome.v1';
export const welcomeSeen = () => {
  try {
    return window.localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    window.localStorage.setItem(SEEN, '1');
  } catch {
    /* sense desar: tornarà a sortir */
  }
};

const Tio = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) scale(0.5)`}>
    <Pix sprite={TIO_FILL} color="#FFFFFF" />
    <Pix sprite={TIO_STRIPES} color="#111111" />
    <Pix sprite={TIO_IDLE} color="#111111" />
  </g>
);

/** 1 · El tió i el menjar que li dones. */
const ArtPrepare = () => (
  <svg viewBox="0 0 68 34" shapeRendering="crispEdges" className="h-full w-full" aria-hidden>
    <Tio x={4} y={4} />
    <Pix sprite={TORRO} x={41} y={21} />
    <Pix sprite={MANDARINA} x={55} y={19} />
    <rect x={2} y={30} width={64} height={1} fill="#111111" />
  </svg>
);

/** 2 · El pal i el regal que ha cagat. */
const ArtSend = () => (
  <svg viewBox="0 0 68 34" shapeRendering="crispEdges" className="h-full w-full" aria-hidden>
    <Tio x={4} y={4} />
    <g transform="translate(40 3) scale(0.7)">
      <Pix sprite={PAL} color="#111111" fill="#FFFFFF" />
    </g>
    <Pix sprite={REGAL} x={48} y={17} color="#111111" fill="#FFFFFF" />
    <rect x={2} y={30} width={64} height={1} fill="#111111" />
  </svg>
);

const CARDS = [
  {
    n: 1,
    title: 'Prepara el teu tió',
    text: 'Tria l’escenari, la manta i el caràcter. Dona-li menjar: cada aliment és un cop de pal que caldrà per fer-lo cagar.',
    Art: ArtPrepare,
  },
  {
    n: 2,
    title: 'Amaga-hi un regal i envia’l',
    text: 'Escriu un títol i un missatge, i afegeix-hi fotos si vols. Comparteix l’enllaç: qui el rebi haurà de picar el tió fins que cagui el regal.',
    Art: ArtSend,
  },
];

export default function Welcome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const close = () => {
    markSeen();
    onClose();
  };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter') && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 overflow-y-auto bg-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label="Benvinguda"
        >
          <div className="mx-auto flex min-h-full max-w-[920px] flex-col justify-center px-5 py-5 sm:px-8 sm:py-10">
            <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.5 }}>
              <h1 className="font-display text-[34px] leading-none text-red sm:text-[56px]">El tió de Nadal</h1>
              <p className="mt-3 max-w-[520px] text-[16px] leading-snug text-muted sm:text-[19px]">
                Amaga un regal dins d’un tió i envia’l a qui vulguis. <span className="text-ink">Funciona així:</span>
              </p>
            </motion.div>

            <ol className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4">
              {CARDS.map(({ n, title, text, Art }, i) => (
                <motion.li
                  key={n}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.55, delay: reduce ? 0 : 0.08 + i * 0.08 }}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-line"
                >
                  <div className="aspect-[3/1] bg-soft px-8 pt-3 sm:aspect-[2/1] sm:pt-6">
                    <Art />
                  </div>
                  <div className="flex flex-1 gap-3 p-4 sm:p-6">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-red text-[13px] font-semibold text-white">{n}</span>
                    <div>
                      <h2 className="text-[18px] font-semibold leading-tight tracking-[-0.01em]">{title}</h2>
                      <p className="mt-1.5 text-[14px] leading-snug text-muted">{text}</p>
                    </div>
                  </div>
                </motion.li>
              ))}
            </ol>

            <motion.div
              className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-8"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.5, delay: reduce ? 0 : 0.24 }}
            >
              <button
                type="button"
                onClick={close}
                className="flex h-12 min-w-[220px] items-center justify-between gap-6 rounded-[14px] bg-red px-5 text-[15px] font-medium text-white transition-transform duration-100 active:scale-[0.98]"
              >
                Comença <span aria-hidden>→</span>
              </button>
              <span className="text-[13px] text-muted">Sense registre. Tot viatja dins l’enllaç.</span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
