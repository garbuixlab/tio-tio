/*
 * 03 Fes-lo cagar: qui rep l'enllaç pica el tió; a l'últim cop caga el regal.
 * «Toca el regal!» → s'obre: surt un paper (spring) amb el missatge, la imatge, el codi i l'enllaç.
 */
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { decodeTio } from '../lib/link';
import type { Food, SharedTio } from '../lib/model';
import Scene, { type Drop } from '../pixel/Scene';
import { Pix } from '../pixel/Pix';
import { CAPSA } from '../pixel/sprites';
import { Header, HowTo } from '../components/ui';

const HITS = 5;
const SAYS = ['Ai!', 'Més fort!', 'Ja ve, ja ve…', 'Gairebé!', 'Caga tió!'];
const ATE: Record<Food, string> = { mandarina: 'mandarines', torro: 'torró', cava: 'cava', llet: 'llet calenta', neules: 'neules' };

/** Cantonades esglaonades (1 unitat de píxel): botons i rotllo del paper. */
const notch = (u: string) =>
  `polygon(0 ${u},${u} ${u},${u} 0,calc(100% - ${u}) 0,calc(100% - ${u}) ${u},100% ${u},100% calc(100% - ${u}),calc(100% - ${u}) calc(100% - ${u}),calc(100% - ${u}) 100%,${u} 100%,${u} calc(100% - ${u}),0 calc(100% - ${u}))`;

/** Botó vermell en pixel art (esbós): majúscules, cantonades esglaonades. */
function PixelButton({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    'inline-grid min-h-[calc(var(--u)*7)] place-items-center bg-red px-[calc(var(--u)*3)] font-pixel text-[calc(var(--u)*2.6)] uppercase leading-none text-white transition-transform duration-100 active:scale-[0.97]';
  const style = { clipPath: notch('var(--u)') };
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

/**
 * El regal obert (esbós): capsa oberta a l'esquerra i el paper amb la vora gruixuda i el rotllo a baix.
 * Tot es mesura en `--u` (un píxel de l'esbós), que s'adapta a la pantalla.
 * El paper surt de la capsa (apple-design §7: neix d'on ve) amb un spring.
 */
function GiftReveal({ tio, onClose }: { tio: SharedTio; onClose: () => void }) {
  const reduce = useReducedMotion();
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const g = tio.gift;
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-y-auto bg-white [--u:clamp(4px,min(1.9vw,1.15vh),8px)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="El teu regal"
    >
      <button type="button" onClick={onClose} aria-label="Tanca" className="fixed right-3 top-[max(12px,env(safe-area-inset-top))] z-10 grid h-11 w-11 place-items-center text-[26px] text-muted hover:text-ink">
        ×
      </button>
      <div className="flex min-h-full flex-col items-center justify-center gap-[calc(var(--u)*4)] px-5 py-14 sm:flex-row sm:items-end">
        {/* La capsa oberta */}
        <motion.svg
          viewBox={`0 0 ${CAPSA[0].length} ${CAPSA.length}`}
          shapeRendering="crispEdges"
          className="w-[calc(var(--u)*27)] shrink-0 sm:mb-[calc(var(--u)*13)]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0.35, duration: 0.5 }}
          aria-hidden
        >
          <Pix sprite={CAPSA} color="#111111" />
        </motion.svg>

        {/* El paper */}
        <motion.article
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: -40, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.6, delay: reduce ? 0 : 0.18 }}
          style={{ originX: 0, originY: 1 }}
          className="relative w-[min(calc(var(--u)*44),100%)]"
        >
          <div className="flex min-h-[calc(var(--u)*56)] flex-col items-center justify-center border-[length:var(--u)] border-ink bg-white px-[calc(var(--u)*4)] pb-[calc(var(--u)*7)] pt-[calc(var(--u)*7)] text-center">
            <h2 className="font-pixel text-[calc(var(--u)*3)] uppercase leading-[1.25] text-red">Bon Nadal! Gaudeix del teu regal</h2>
            {g.message && <p className="mt-[calc(var(--u)*2.5)] whitespace-pre-wrap font-pixel text-[calc(var(--u)*2.4)] leading-[1.3]">{g.message}</p>}
            {g.image && <img src={g.image} alt="La sorpresa" referrerPolicy="no-referrer" className="mt-[calc(var(--u)*3)] max-h-[36dvh] border-[length:calc(var(--u)*0.6)] border-ink object-contain" />}
            <div className="mt-[calc(var(--u)*4)] flex w-full flex-col items-center gap-[calc(var(--u)*1.5)]">
              {g.code &&
                (showCode ? (
                  <>
                    <motion.span
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', bounce: 0.3, duration: 0.35 }}
                      className="w-full break-all border-[length:calc(var(--u)*0.6)] border-dashed border-ink px-3 py-[calc(var(--u)*1.5)] font-pixel text-[calc(var(--u)*3)] tracking-[0.06em]"
                    >
                      {g.code}
                    </motion.span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(g.code!).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1600)))}
                      className="h-10 font-pixel text-[calc(var(--u)*2.2)] text-muted hover:text-ink"
                    >
                      {copied ? 'Copiat ✓' : 'Copia el codi'}
                    </button>
                  </>
                ) : (
                  <PixelButton onClick={() => setShowCode(true)}>Mostra el codi</PixelButton>
                ))}
              {g.url &&
                (g.code ? (
                  <a href={g.url} target="_blank" rel="noopener noreferrer" className="h-10 font-pixel text-[calc(var(--u)*2.3)] uppercase text-ink underline underline-offset-4 hover:text-red">
                    Obre el regal ↗
                  </a>
                ) : (
                  <PixelButton href={g.url}>Obre el regal ↗</PixelButton>
                ))}
            </div>
          </div>
          {/* Rotllo de baix: sobresurt per l'esquerra, cantonades esglaonades i el plec negre a la dreta */}
          <div className="relative -mt-[var(--u)] ml-[calc(var(--u)*-3)] h-[calc(var(--u)*7)] bg-ink" style={{ clipPath: notch('var(--u)') }}>
            <div className="absolute inset-[var(--u)] right-[calc(var(--u)*5)] bg-white" style={{ clipPath: notch('var(--u)') }} />
            <div className="absolute bottom-[var(--u)] right-[var(--u)] top-[var(--u)] w-[calc(var(--u)*3)] bg-white" />
            <div className="absolute bottom-[calc(var(--u)*1)] right-[calc(var(--u)*1)] h-[calc(var(--u)*3)] w-[calc(var(--u)*3)] bg-ink" style={{ clipPath: 'polygon(0 0,100% 0,100% 100%,33% 100%,33% 66%,0 66%)' }} />
          </div>
        </motion.article>
      </div>
    </motion.div>
  );
}

export default function Receive() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const tio = useMemo(() => decodeTio(hash), [hash]);
  const reduce = useReducedMotion();
  const [help, setHelp] = useState(false);
  const [hits, setHits] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [open, setOpen] = useState(false);
  const done = hits >= HITS;

  const menu = tio ? [...new Set(tio.ate)].map((f) => ATE[f]) : [];
  const intro = menu.length === 0 ? 'Tinc la panxa plena…' : menu.length === 1 ? `M’han donat ${menu[0]}…` : `M’han donat ${menu[0]}, ${menu[1]}${menu.length > 2 ? ' i més' : ''}…`;
  const says = done ? 'He cagat un regal! Toca’l.' : hits === 0 ? intro : SAYS[hits - 1];

  const hit = () => {
    if (done) return;
    const n = hits + 1;
    setHits(n);
    const last = n >= HITS;
    navigator.vibrate?.(last ? [40, 50, 40, 50, 160] : 15);
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'caca', 'regalet'];
    const d: Drop = last ? { id: Date.now(), kind: 'regal', to: 52 } : { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 48 + Math.random() * 12 };
    setDrops((ds) => [...ds, d]);
    if (!last) window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1500);
  };

  if (!tio)
    return (
      <div className="flex min-h-dvh flex-col bg-white text-ink">
        <Header onHelp={() => setHelp(true)} />
        <main className="mx-auto max-w-[560px] px-5 py-16 text-center">
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em]">Aquest tió s’ha perdut pel bosc.</h1>
          <p className="mt-3 text-[15px] text-muted">L’enllaç no és complet o no és vàlid. Demana a qui te l’ha enviat que te’l torni a passar.</p>
          <a href="/" className="mt-8 inline-flex h-12 items-center gap-3 bg-red px-5 text-[14px] font-medium text-white">
            Fes el teu tió <span aria-hidden>↗</span>
          </a>
        </main>
        <HowTo open={help} onClose={() => setHelp(false)} />
      </div>
    );

  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink lg:h-dvh lg:overflow-hidden">
      <Header step={2} onStep={(i) => i === 0 && (window.location.href = '/')} onHelp={() => setHelp(true)} />
      <main className="flex flex-1 flex-col px-5 pb-8 pt-2 sm:px-8 lg:min-h-0 lg:px-10 lg:pb-7">
        <div className="max-w-[640px]">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[30px]">Algú t’ha amagat un regal.</h1>
          <p className="mt-1 text-[14px] text-muted">Dona-li uns bons cops de pal al tió… i que cagui!</p>
        </div>
        <div className="relative mt-4 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1">
          <Scene look={tio} hitKey={hits} drops={drops} onHit={done ? undefined : hit} onGift={() => setOpen(true)} label={says} />
        </div>
        <div className="flex items-center justify-between gap-3 pt-3">
          <motion.p key={says} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="font-pixel text-[16px] sm:text-[18px]" aria-live="polite">
            {says}
          </motion.p>
          <span className="flex shrink-0 gap-1.5" aria-label={`${Math.min(hits, HITS)} de ${HITS} cops`}>
            {Array.from({ length: HITS }, (_, i) => (
              <span key={i} className={`h-2.5 w-2.5 ${i < hits ? 'bg-red' : 'border border-ink/40'}`} />
            ))}
          </span>
        </div>
      </main>
      <AnimatePresence>{open && <GiftReveal tio={tio} onClose={() => setOpen(false)} />}</AnimatePresence>
      <HowTo open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
