/* Portada: «Bon Nadal», el tió (es pot picar amb el pal), la frase i els dos botons. */
import { useState } from 'react';
import { motion } from 'framer-motion';
import TioStage from '../components/TioStage';
import { GothLink, HowTo, PixelButton } from '../components/ui';
import DesktopNav from '../components/DesktopNav';
import { navigate } from '../lib/router';
import { TIOS } from '../lib/model';

/** Cada cop que es carrega la pàgina surt un tió diferent (mai el mateix que la darrera vegada). */
const HOME_TIO = (() => {
  const KEY = 'caga-tio:home-tio';
  let last = -1;
  try {
    last = Number(localStorage.getItem(KEY) ?? -1);
  } catch {
    /* sense localStorage: tant és */
  }
  const options = TIOS.map((_, i) => i).filter((i) => i !== last);
  const pick = options[Math.floor(Math.random() * options.length)] ?? 0;
  try {
    localStorage.setItem(KEY, String(pick));
  } catch {
    /* ignora */
  }
  return pick;
})();

export default function Home() {
  const [help, setHelp] = useState(false);
  return (
    <>
    <DesktopNav />
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))] lg:grid lg:h-[calc(100dvh-72px)] lg:min-h-0 lg:max-w-[1240px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[1fr_auto_auto_auto_1fr] lg:gap-x-16 lg:overflow-hidden lg:px-14 lg:pb-10 lg:pt-0">
      <motion.h1
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.3, duration: 0.6 }}
        className="text-center font-goth text-[clamp(88px,31vw,156px)] leading-[0.8] tracking-[-0.04em] text-coral lg:col-start-1 lg:row-start-2 lg:text-left lg:text-[clamp(96px,min(11.5vw,21vh),180px)]"
      >
        Bon
        <br />
        Nadal
      </motion.h1>

      <div className="min-h-2 flex-1 lg:hidden" />
      <TioStage tio={HOME_TIO} onHit={() => null} className="mx-auto aspect-[10/7] w-full max-w-[400px] lg:col-start-2 lg:row-span-5 lg:row-start-1 lg:max-h-full lg:w-[min(100%,calc((100dvh-140px)*1.35))] lg:max-w-[640px] lg:self-center" />

      <p className="mt-3 text-balance text-center text-[clamp(26px,8vw,34px)] italic leading-[1.15] text-coral lg:col-start-1 lg:row-start-3 lg:mt-8 lg:max-w-[460px] lg:text-left lg:text-[34px]">
        Envia el teu missatge de Nadal fent cagar el tió
      </p>

      <div className="min-h-4 flex-1 lg:hidden" />

      <div className="flex flex-col items-center gap-2 lg:col-start-1 lg:row-start-4 lg:mt-10 lg:flex-row-reverse lg:justify-end lg:gap-6">
        <GothLink onClick={() => setHelp(true)} className="lg:hidden">Com funciona?</GothLink>
        <PixelButton onClick={() => navigate('/crea')} className="lg:w-auto lg:whitespace-nowrap lg:px-12">Fes el teu regal</PixelButton>
      </div>

      <HowTo open={help} onClose={() => setHelp(false)} />
    </main>
    </>
  );
}
