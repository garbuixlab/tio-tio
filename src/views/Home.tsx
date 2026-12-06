/*
 * Portada (sense scroll): títol, frase, el bosc verd i el tió a sobre (es pot picar), «Comença» i el peu.
 * El bosc i el tió comparteixen la mateixa retícula: píxels de `p` px, ancorats a baix i a l'esquerra de la pantalla.
 */
import { motion } from 'framer-motion';
import TioStage from '../components/TioStage';
import { PixelButton } from '../components/ui';
import { PixelForest, usePixel, useSize } from '../components/PixelArt';
import Footer from '../components/Footer';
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

// L'escena del tió (TioStage) posa el tió al 84 % d'amplada, amb un 8 % de marge i un 4 % per sota.
const STAGE_W = 1 / 0.84;
const STAGE_ASPECT = 0.7;

export default function Home() {
  const p = usePixel();
  const [area, size] = useSize<HTMLDivElement>();
  // El tió fa 55 píxels d'amplada: el col·loquem centrat però sempre sobre la retícula (múltiple de p).
  const tioW = 55 * p;
  const stageW = tioW * STAGE_W;
  const stageH = stageW * STAGE_ASPECT;
  const tioLeft = Math.round((size.w - tioW) / 2 / p) * p;
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-[480px] px-6 pt-[max(24px,env(safe-area-inset-top))]">
          <motion.h1
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
            className="font-goth text-[clamp(64px,min(24vw,13vh),120px)] leading-[0.8] tracking-[-0.04em] text-coral"
          >
            El tió
          </motion.h1>
          <p className="mt-3 text-balance text-[clamp(22px,min(7vw,3.6vh),32px)] italic leading-[1.1] text-ink">Envia el teu regal de Nadal fent cagar el tió</p>
          <p className="mt-3 max-w-[340px] text-[14px] leading-snug text-ink">Tria el tió, defineix quants cops ha de rebre, escriu una postal i envia’l!</p>
        </div>

        {/* Bosc + tió: ocupen tot l'espai que queda */}
        <div ref={area} className="relative mt-4 min-h-0 flex-1">
          <PixelForest p={p} className="absolute inset-0" />
          {size.w > 0 && (
            <div className="absolute" style={{ width: stageW, height: stageH, left: tioLeft - 0.08 * stageW, bottom: -0.04 * stageH }}>
              <TioStage tio={HOME_TIO} onHit={() => null} className="h-full w-full" />
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-[480px] px-6 pb-4 pt-4">
          <PixelButton onClick={() => navigate('/crea')}>Comença</PixelButton>
        </div>
      </main>
      <Footer />
    </div>
  );
}
