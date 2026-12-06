/* Resultat: la postal generada, ajust de la mida del títol i l'enllaç per compartir. */
import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Postal from '../components/Postal';
import DesktopNav from '../components/DesktopNav';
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
    <>
    <DesktopNav step={2} />
    <main className="mx-auto max-w-[480px] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] lg:grid lg:h-[calc(100dvh-72px)] lg:max-w-[1240px] lg:grid-cols-[auto_minmax(0,400px)] lg:grid-rows-[1fr_auto_auto_auto_1fr] lg:justify-center lg:gap-x-20 lg:overflow-hidden lg:px-14 lg:pb-8 lg:pt-2">
      <div className="-ml-3 flex h-11 items-center lg:hidden">
        <BackButton label="Edita el regal" onClick={() => navigate('/crea')} />
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} className="lg:col-start-1 lg:row-span-5 lg:row-start-1 lg:self-center">
        <Postal gift={gift} className="w-full lg:mx-auto lg:h-[calc(100dvh-136px)] lg:w-[calc((100dvh-136px)*0.5625)] lg:shadow-[0_24px_60px_-30px_rgb(43_32_30/0.35)]" />
      </motion.div>

      <div className="hidden lg:col-start-2 lg:row-start-2 lg:block">
        <h1 className="font-goth text-[56px] leading-[0.8] tracking-[-0.04em] text-coral">La teva postal ja està llesta</h1>
        <p className="mt-3 text-[17px] italic leading-snug text-ink">Ajusta la mida del títol, mira com la rebrà i envia-li l’enllaç.</p>
      </div>

      <div className="mt-6 lg:col-start-2 lg:row-start-3 lg:mt-10">
        <label htmlFor="scale" className="text-[16px] text-ink">
          Ajusta la mida del títol
        </label>
        <div className="mt-1 flex items-center gap-3">
          <span aria-hidden className="font-pixel text-[14px] leading-none text-coral">A</span>
        <input
          id="scale"
          type="range"
          className="pix-range w-full"
          min={SCALE_MIN}
          max={SCALE_MAX}
          step={0.02}
          value={gift.scale}
          onChange={(e) => update({ scale: Number(e.target.value) })}
        />
          <span aria-hidden className="font-pixel text-[28px] leading-none text-coral">A</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 lg:col-start-2 lg:row-start-4 lg:mt-8 lg:items-stretch">
        <GothLink onClick={preview} className="lg:order-last lg:mt-2">Mira com ho rebrà</GothLink>
        <PixelButton onClick={copy}>Copia l’enllaç</PixelButton>
        {typeof navigator.share === 'function' && (
          <PixelButton variant="ghost" onClick={share} className="mt-1 h-[52px] text-[18px]">
            Envia’l per…
          </PixelButton>
        )}
      </div>
      <Toast text={toast} />
    </main>
    </>
  );
}
