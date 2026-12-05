/* Resultat: la postal generada, ajust de la mida del títol i l'enllaç per compartir. */
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Postal from '../components/Postal';
import { BackButton, GothLink, PixelButton, Toast, useToast } from '../components/ui';
import { encodeGift, linkFor } from '../lib/link';
import { navigate } from '../lib/router';
import { SCALE_MAX, SCALE_MIN, type Gift } from '../lib/model';

export const PREVIEW_KEY = 'tio:preview';

export default function Result({ gift, update }: { gift: Gift; update: (p: Partial<Gift>) => void }) {
  const [toast, setToast] = useToast();

  // Sense títol no hi ha regal: torna a configurar.
  useEffect(() => {
    if (!gift.title.trim()) navigate('/crea', true);
  }, [gift.title]);

  const copy = async () => {
    const url = linkFor(gift);
    try {
      await navigator.clipboard.writeText(url);
      setToast('Enllaç copiat!');
    } catch {
      window.prompt('Copia l’enllaç:', url);
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: 'Caga tió!', text: 'T’he amagat un regal dins un tió. Agafa el pal i fes-lo cagar!', url: linkFor(gift) });
    } catch {
      /* cancel·lat */
    }
  };

  const preview = () => {
    try {
      sessionStorage.setItem(PREVIEW_KEY, '1');
    } catch {
      /* ignora */
    }
    navigate(`/t#${encodeGift(gift)}`);
  };

  return (
    <main className="mx-auto max-w-[480px] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))]">
      <div className="-ml-3 flex h-11 items-center">
        <BackButton label="Edita el regal" onClick={() => navigate('/crea')} />
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}>
        <Postal gift={gift} className="min-h-[min(118vw,580px)]" />
      </motion.div>

      <div className="mt-6">
        <label htmlFor="scale" className="text-[16px] text-ink">
          Ajusta la mida del teu missatge
        </label>
        <input
          id="scale"
          type="range"
          className="pix-range mt-1 w-full"
          min={SCALE_MIN}
          max={SCALE_MAX}
          step={0.02}
          value={gift.scale}
          onChange={(e) => update({ scale: Number(e.target.value) })}
        />
      </div>

      <div className="mt-6 flex flex-col items-center gap-2">
        <GothLink onClick={preview}>Mira com ho rebrà</GothLink>
        <PixelButton onClick={copy}>Copia l’enllaç</PixelButton>
        {typeof navigator.share === 'function' && (
          <PixelButton variant="ghost" onClick={share} className="mt-1 h-[52px] text-[18px]">
            Envia’l per…
          </PixelButton>
        )}
      </div>
      <Toast text={toast} />
    </main>
  );
}
