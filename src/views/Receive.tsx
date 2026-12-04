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
import { REGAL } from '../pixel/sprites';
import { Header, HowTo } from '../components/ui';

const HITS = 5;
const SAYS = ['Ai!', 'Més fort!', 'Ja ve, ja ve…', 'Gairebé!', 'Caga tió!'];
const ATE: Record<Food, string> = { mandarina: 'mandarines', torro: 'torró', cava: 'cava', llet: 'llet calenta', neules: 'neules' };

/** Botó en pixel art (cantonades esglaonades), vermell. */
function PixelButton({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    'inline-grid min-h-[52px] place-items-center bg-red px-6 font-pixel text-[18px] uppercase tracking-[0.02em] text-white transition-transform duration-100 active:scale-[0.97]';
  const style = { clipPath: 'polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))' };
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

/** El regal obert: el paper surt de la capsa amb un spring. */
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
    <motion.div className="fixed inset-0 z-50 overflow-y-auto bg-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="El teu regal">
      <button type="button" onClick={onClose} aria-label="Tanca" className="fixed right-3 top-[max(12px,env(safe-area-inset-top))] z-10 grid h-11 w-11 place-items-center text-[26px] text-muted hover:text-ink">
        ×
      </button>
      <div className="flex min-h-full items-center justify-center gap-6 px-5 py-16 sm:gap-10">
        {/* La capsa, a l'esquerra (a l'escriptori) */}
        <motion.svg
          viewBox="0 0 21 19"
          shapeRendering="crispEdges"
          className="hidden w-28 shrink-0 self-center sm:block"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: reduce ? 0 : -6 }}
          transition={{ type: 'spring', bounce: 0.35, duration: 0.5 }}
          aria-hidden
        >
          <Pix sprite={REGAL} />
        </motion.svg>

        {/* El paper */}
        <motion.article
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 80, scaleY: 0.7 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          transition={{ type: 'spring', bounce: 0.25, duration: 0.6, delay: reduce ? 0 : 0.15 }}
          style={{ originY: 1 }}
          className="relative w-full max-w-[380px]"
        >
          <div className="border-[6px] border-ink bg-white px-7 pb-10 pt-12 text-center sm:px-10">
            <h2 className="font-pixel text-[22px] uppercase leading-snug text-red sm:text-[24px]">Bon Nadal! Gaudeix del teu regal</h2>
            {g.message && <p className="mt-4 whitespace-pre-wrap font-pixel text-[17px] leading-snug">{g.message}</p>}
            {g.image && <img src={g.image} alt="La sorpresa" referrerPolicy="no-referrer" className="mx-auto mt-5 max-h-[38dvh] border-[3px] border-ink object-contain" />}
            <div className="mt-7 flex flex-col items-center gap-3">
              {g.code &&
                (showCode ? (
                  <div className="flex w-full flex-col items-center gap-2">
                    <span className="w-full break-all border-[3px] border-dashed border-ink px-4 py-3 font-mono text-[20px] font-medium tracking-[0.06em]">{g.code}</span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(g.code!).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1600)))}
                      className="h-10 text-[13px] text-muted hover:text-ink"
                    >
                      {copied ? 'Copiat ✓' : 'Copia el codi'}
                    </button>
                  </div>
                ) : (
                  <PixelButton onClick={() => setShowCode(true)}>Mostra el codi</PixelButton>
                ))}
              {g.url && (g.code ? (
                <a href={g.url} target="_blank" rel="noopener noreferrer" className="h-10 text-[14px] text-ink underline underline-offset-4 hover:text-red">
                  Obre el regal ↗
                </a>
              ) : (
                <PixelButton href={g.url}>Obre el regal ↗</PixelButton>
              ))}
              {g.url && <span className="max-w-full truncate font-mono text-[11px] text-muted">{new URL(g.url).hostname}</span>}
            </div>
          </div>
          {/* La part de baix enrotllada del paper */}
          <div className="relative -mt-[6px] ml-[-14px] mr-[-6px] h-7 border-[6px] border-ink bg-white">
            <span className="absolute -right-[6px] -top-[6px] h-7 w-7 border-[6px] border-ink bg-ink" />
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
    const d: Drop = last ? { id: Date.now(), kind: 'regal', to: 38 } : { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 48 + Math.random() * 12 };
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
