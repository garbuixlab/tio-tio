/* Pantalla 2 — edita la postal: es toca el text directament per editar-lo; la mida del títol s'ajusta amb el control. */
import { useState } from 'react';
import { motion } from 'framer-motion';
import Postal, { POSTAL_RATIO } from '../components/Postal';
import { useSize } from '../components/PixelArt';
import Footer from '../components/Footer';
import { BackButton, PixelButton, StepLabel } from '../components/ui';
import { backTo, navigate } from '../lib/router';
import { SCALE_MAX, SCALE_MIN, type Gift } from '../lib/model';

export const PREVIEW_KEY = 'tio:preview';

export default function Result({ gift, update }: { gift: Gift; update: (p: Partial<Gift>) => void }) {
  const [tried, setTried] = useState(false);
  const missing = !gift.title.trim();
  const confirm = () => {
    if (missing) {
      setTried(true);
      // Sense obrir el teclat: només es mostra i es marca el títol; l'usuari el toca per escriure-hi.
      document.querySelector('[aria-label="Títol de la postal"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    navigate('/envia');
  };
  // La postal (4:5) s'encaixa a l'espai que queda: tan gran com hi càpiga sense scroll.
  const [area, size] = useSize<HTMLDivElement>();
  const postalW = Math.floor(Math.min(size.w, size.h * POSTAL_RATIO));
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Mòbil: una columna. Escriptori: controls a l'esquerra, la postal tan gran com hi càpiga a la dreta. */}
      <main className="mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col px-6 pb-4 pt-[max(4px,env(safe-area-inset-top))] lg:grid lg:max-w-[1240px] lg:grid-cols-[400px_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr_auto_auto] lg:gap-x-16 lg:px-10 lg:pb-8">
        <div className="-ml-3 h-11 shrink-0 lg:col-start-1">
          <BackButton label="Torna al tió" onClick={() => backTo('/crea')} />
        </div>
        <div className="flex shrink-0 items-baseline justify-between gap-3 lg:col-start-1">
          <StepLabel n={5}>Edita la postal</StepLabel>
          <p aria-live="polite" className={`truncate text-[14px] italic ${tried && missing ? 'text-coral' : 'text-ink'}`}>
            {tried && missing ? 'Falta el títol' : 'Toca el text'}
          </p>
        </div>

        <p className="hidden text-[17px] italic leading-snug text-ink lg:col-start-1 lg:row-start-3 lg:mt-4 lg:block">
          Clica el títol, el teu nom o el text de la postal i escriu-hi directament. La lletra s’ajusta sola perquè tot hi càpiga.
        </p>

        <div ref={area} className="mt-3 flex min-h-0 flex-1 items-center justify-center lg:col-start-2 lg:row-start-1 lg:mt-0 lg:py-[clamp(24px,7vh,72px)] lg:[grid-row-end:-1]">
          {postalW > 0 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }} style={{ width: postalW }}>
              <Postal gift={gift} onEdit={update} titleMissing={tried && missing} />
            </motion.div>
          )}
        </div>

        <div className="mt-[clamp(12px,2.4vh,24px)] shrink-0 lg:col-start-1 lg:row-start-5">
          <label htmlFor="scale" className="text-[15px] text-ink">
            Ajusta la mida del títol
          </label>
          <input id="scale" type="range" className="pix-range mt-1 w-full" min={SCALE_MIN} max={SCALE_MAX} step={0.005} value={gift.scale} onChange={(e) => update({ scale: Number(e.target.value) })} />
        </div>

        <div className="mt-[clamp(12px,2.4vh,24px)] shrink-0 lg:col-start-1 lg:row-start-6">
          <PixelButton onClick={confirm}>Confirmar</PixelButton>
        </div>
      </main>
      <Footer />
    </div>
  );
}
