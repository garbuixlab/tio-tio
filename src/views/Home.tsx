/* Portada: «Bon Nadal», el tió (es pot picar amb el pal), la frase i els dos botons. */
import { useState } from 'react';
import { motion } from 'framer-motion';
import TioStage from '../components/TioStage';
import { GothLink, HowTo, PixelButton } from '../components/ui';
import { navigate } from '../lib/router';

export default function Home({ tio }: { tio: number }) {
  const [help, setHelp] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))]">
      <motion.h1
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.3, duration: 0.6 }}
        className="text-center font-goth text-[clamp(88px,31vw,156px)] leading-[0.8] text-coral"
      >
        Bon
        <br />
        Nadal
      </motion.h1>

      <div className="min-h-2 flex-1" />
      <TioStage tio={tio} onHit={() => 'item'} className="mx-auto aspect-[10/7.4] w-full max-w-[400px]" />

      <p className="mt-3 text-balance text-center text-[clamp(26px,8vw,34px)] italic leading-[1.15] text-coral">
        Envia el teu missatge de Nadal fent cagar el tió
      </p>

      <div className="min-h-4 flex-1" />

      <div className="flex flex-col items-center gap-2">
        <GothLink onClick={() => setHelp(true)}>Com funciona?</GothLink>
        <PixelButton onClick={() => navigate('/crea')}>Fes el teu regal</PixelButton>
      </div>

      <HowTo open={help} onClose={() => setHelp(false)} />
    </main>
  );
}
