/*
 * Qui rep l'enllaç: pica el tió (tants cops com menjar li van donar); a l'últim cop caga el regal.
 * «Toca el regal!» → s'obre el paper amb el missatge, les imatges i l'enllaç.
 */
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { decodeTio } from '../lib/link';
import type { SharedTio } from '../lib/model';
import { Header, HowTo } from '../components/ui';
import { GiftPaper, RecipientStage } from './Recipient';
import Splash, { splashSeen } from '../components/Splash';

/** Regal obert a pantalla completa. */
function GiftReveal({ tio, onClose }: { tio: SharedTio; onClose: () => void }) {  useEffect(() => {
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
      <div className="flex min-h-full items-center justify-center px-5 py-14">
        <GiftPaper gift={tio.gift} />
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
  const [help, setHelp] = useState(false);
  const [open, setOpen] = useState(false);
  const scope = 't' + hash.slice(1, 25);
  const [splash, setSplash] = useState(() => !splashSeen(scope));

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
      <Header onHelp={() => setHelp(true)} />
      <main className="flex flex-1 flex-col px-5 pb-8 pt-2 sm:px-8 lg:min-h-0 lg:px-10 lg:pb-7">
        <div className="max-w-[640px]">
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[30px]">Algú t’ha amagat un regal.</h1>
          <p className="mt-1 text-[14px] text-muted">Dona-li uns bons cops de pal al tió… i que cagui!</p>
        </div>
        <RecipientStage tio={tio} onOpenGift={() => setOpen(true)} className="mt-4 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1" />
      </main>
      <AnimatePresence>{open && <GiftReveal tio={tio} onClose={() => setOpen(false)} />}</AnimatePresence>
      <HowTo open={help} onClose={() => setHelp(false)} />
      <Splash open={splash} onClose={() => setSplash(false)} cta="Fes cagar el tió" scope={scope} />
    </div>
  );
}
