/* Pantalla 2 — edita la postal: es toca el text directament per editar-lo; la mida del títol s'ajusta amb el control. */
import { useState } from 'react';
import { motion } from 'framer-motion';
import Postal from '../components/Postal';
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
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-[480px] flex-1 px-6 pb-6 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="-ml-3 h-11">
          <BackButton label="Torna al tió" onClick={() => backTo('/crea')} />
        </div>
        <StepLabel n={4}>Edita la postal</StepLabel>
        <p className="mt-1 text-[13px] italic text-ink/70">Toca el títol, el nom o el text per escriure-hi.</p>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }} className="mt-4">
          <Postal gift={gift} onEdit={update} titleMissing={tried && missing} className="shadow-[0_18px_40px_-24px_rgb(43_32_30/0.4)]" />
        </motion.div>
        <p aria-live="polite" className="mt-2 min-h-[18px] text-[13px] italic text-coral">
          {tried && missing ? 'La postal necessita un títol: toca’l i escriu-lo.' : ''}
        </p>

        <div className="mt-2">
          <label htmlFor="scale" className="text-[15px] text-ink">
            Ajusta la mida del teu missatge
          </label>
          <input id="scale" type="range" className="pix-range mt-1 w-full" min={SCALE_MIN} max={SCALE_MAX} step={0.02} value={gift.scale} onChange={(e) => update({ scale: Number(e.target.value) })} />
        </div>

        <div className="mt-5">
          <PixelButton onClick={confirm}>Confirmar</PixelButton>
        </div>
      </main>
      <Footer />
    </div>
  );
}
