/*
 * Pantalla 3 — envia l'enllaç: simulador de tot el que veurà qui el rep (la pàgina real dins el marc nadalenc)
 * i el botó definitiu per copiar l'enllaç.
 */
import { useEffect, useMemo, useState } from 'react';
import FestiveFrame from '../components/FestiveFrame';
import Footer from '../components/Footer';
import { BackButton, GothLink, PixelButton, StepLabel, Toast, useToast } from '../components/ui';
import { usePixel } from '../components/PixelArt';
import { encodeGift, linkFor } from '../lib/link';
import { backTo, navigate } from '../lib/router';
import type { Gift } from '../lib/model';
import { PREVIEW_KEY } from './Result';

export default function Send({ gift }: { gift: Gift }) {
  const p = usePixel();
  const [toast, setToast] = useToast();
  const [run, setRun] = useState(0);

  // Sense títol no hi ha regal: torna a editar la postal.
  useEffect(() => {
    if (!gift.title.trim()) navigate('/postal', true);
  }, [gift.title]);

  // El simulador és la pàgina de qui rep, tal qual (sense la barra de vista prèvia).
  const src = useMemo(() => {
    try {
      sessionStorage.removeItem(PREVIEW_KEY);
    } catch {
      /* ignora */
    }
    return `/t#${encodeGift(gift)}`;
  }, [gift]);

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

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto w-full max-w-[480px] flex-1 px-6 pb-6 pt-[max(8px,env(safe-area-inset-top))]">
        <div className="-ml-3 h-11">
          <BackButton label="Torna a la postal" onClick={() => backTo('/postal')} />
        </div>
        <StepLabel n={5}>Envia l’enllaç</StepLabel>
        <p className="mt-1 text-[13px] italic text-ink/70">Així ho veurà qui el rebi. Prova-ho fins al final.</p>

        <FestiveFrame p={p} className="mt-6 aspect-[9/16] w-full">
          {() => <iframe key={run} title="Simulador de qui rep el regal" src={src} className="block h-full w-full border-0 bg-cream" />}
        </FestiveFrame>
        <div className="mt-2 text-center">
          <GothLink onClick={() => setRun((r) => r + 1)} className="text-[20px]">
            Torna a començar la prova
          </GothLink>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <PixelButton onClick={copy}>Copia l’enllaç</PixelButton>
          {typeof navigator.share === 'function' && (
            <PixelButton variant="ghost" onClick={share} className="h-[52px] text-[18px]">
              Envia’l per…
            </PixelButton>
          )}
        </div>
      </main>
      <Footer />
      <Toast text={toast} />
    </div>
  );
}
