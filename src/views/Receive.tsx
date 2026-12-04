/* 03 Fes-lo cagar: qui rep l'enllaç pica el tió fins que caga la sorpresa. */
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { decodeTio } from '../lib/link';
import type { Food } from '../lib/model';
import Scene, { type Drop } from '../pixel/Scene';
import { Footer, Header, HowTo, Panel } from '../components/ui';
import { Bubble } from './Editor';

const HITS = 5;
const SAYS = ['Ai!', 'Més fort!', 'Ja ve, ja ve…', 'Gairebé!', 'Caga tió!'];
const ATE: Record<Food, string> = { mandarina: 'mandarines', torro: 'torró', cava: 'cava', llet: 'llet calenta', neules: 'neules' };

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
  const done = hits >= HITS;

  const menu = tio ? [...new Set(tio.ate)].map((f) => ATE[f]) : [];
  // Frase curta (cap al globus també al mòbil): com a molt dos menjars.
  const intro = menu.length === 0 ? 'Tinc la panxa plena…' : menu.length === 1 ? `M’han donat ${menu[0]}…` : `M’han donat ${menu[0]}, ${menu[1]}${menu.length > 2 ? ' i més' : ''}…`;
  const says = hits === 0 ? intro : SAYS[Math.min(hits, HITS) - 1];

  const hit = () => {
    if (done) return;
    const n = hits + 1;
    setHits(n);
    const last = n >= HITS;
    navigator.vibrate?.(last ? [40, 50, 40, 50, 160] : 15);
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'caca', 'regalet'];
    const d: Drop = last ? { id: Date.now(), kind: 'regal', to: 64 } : { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 66 + Math.random() * 20 };
    setDrops((ds) => [...ds, d]);
    if (!last) window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1500);
  };

  if (!tio)
    return (
      <div className="min-h-dvh bg-paper text-ink">
        <Header onHelp={() => setHelp(true)} />
        <main className="mx-auto max-w-[640px] px-4 py-16 text-center">
          <h1 className="font-pixel text-[32px] leading-tight">Aquest tió s’ha perdut pel bosc.</h1>
          <p className="mt-3 font-mono text-[14px] text-muted">L’enllaç no és complet o no és vàlid. Demana a qui te l’ha enviat que te’l torni a passar.</p>
          <a href="/" className="mt-8 inline-grid h-12 place-items-center border-2 border-ink bg-red px-6 font-pixel text-[18px] text-card shadow-[4px_4px_0_#1E1E1A]">
            Fes el teu tió →
          </a>
        </main>
        <HowTo open={help} onClose={() => setHelp(false)} />
      </div>
    );

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <Header step={2} onStep={(i) => i === 0 && (window.location.href = '/')} onHelp={() => setHelp(true)} />
      <main className="mx-auto max-w-[920px] px-4 pt-6 sm:px-6 sm:pt-8">
        <h1 className="font-pixel text-[30px] leading-[1.1] sm:text-[40px]">Algú t’ha amagat una sorpresa.</h1>
        <p className="mt-2 font-mono text-[13px] text-muted sm:text-[14px]">Dona-li uns bons cops de pal al tió… i que cagui!</p>

        <div className="mt-6 border-2 border-ink bg-card">
          <Scene look={tio} hitKey={hits} drops={drops} onHit={done ? undefined : hit} label={says}>
            <Bubble text={says} reduce={!!reduce} />
          </Scene>
          <div className="flex items-center justify-between gap-3 border-t-2 border-ink px-4 py-3">
            <span className="font-pixel text-[18px] sm:text-[20px]">{done ? 'Ha cagat!' : 'Clica el tió… que cagui!'}</span>
            <span className="flex gap-1.5" aria-label={`${Math.min(hits, HITS)} de ${HITS} cops`}>
              {Array.from({ length: HITS }, (_, i) => (
                <span key={i} className={`h-3 w-3 border-2 border-red ${i < hits ? 'bg-red' : ''}`} />
              ))}
            </span>
          </div>
        </div>

        {/* La sorpresa: apareix just després que caigui el regal */}
        <AnimatePresence>
          {done && (
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', bounce: 0.2, duration: 0.5, delay: reduce ? 0 : 0.7 }}
              className="mt-5"
            >
              <Panel title="La teva sorpresa">
                {tio.gift.message && <p className="whitespace-pre-wrap font-mono text-[15px] leading-relaxed">{tio.gift.message}</p>}
                {tio.gift.image && (
                  <img src={tio.gift.image} alt="La sorpresa" referrerPolicy="no-referrer" className="mt-4 max-h-[60dvh] w-full border-2 border-line object-contain" />
                )}
                {tio.gift.url && (
                  <a
                    href={tio.gift.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 grid h-14 place-items-center border-2 border-ink bg-red font-pixel text-[20px] text-card shadow-[4px_4px_0_#1E1E1A] transition-[transform,box-shadow] duration-100 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1E1E1A]"
                  >
                    Obre el regal →
                  </a>
                )}
                {tio.gift.url && <p className="mt-2 truncate text-center font-mono text-[11px] text-muted">{new URL(tio.gift.url).hostname}</p>}
              </Panel>
              <div className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
                <a href="/" className="grid h-12 place-items-center border-2 border-ink bg-card px-5 font-mono text-[13px] transition-transform active:scale-[0.98]">
                  Fes el teu tió →
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <Footer />
      <HowTo open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
