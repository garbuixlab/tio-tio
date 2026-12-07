/*
 * Pantalla 3 — envia l'enllaç: simulador de tot el que veurà qui el rep (la pàgina real, amb el seu marc blau,
 * en una pantalla de mòbil 9:16 reduïda) i els botons per copiar-ne o enviar-ne l'enllaç. Sense scroll.
 */
import { useEffect, useMemo } from 'react';
import Footer from '../components/Footer';
import { BackButton, PixelButton, StepLabel, Toast, useToast } from '../components/ui';
import { useSize } from '../components/PixelArt';
import { encodeGift, linkFor } from '../lib/link';
import { backTo, navigate } from '../lib/router';
import { markSent } from '../lib/draft';
import type { Gift } from '../lib/model';
import { PREVIEW_KEY } from './Result';

/** Pantalla de mòbil de referència per al simulador (9:16). */
const PHONE_W = 390;
const PHONE_H = Math.round((PHONE_W * 16) / 9);

export default function Send({ gift, onNew }: { gift: Gift; onNew: () => void }) {
  // El simulador (9:16) tan gran com hi càpiga.
  const [area, size] = useSize<HTMLDivElement>();
  const simW = Math.floor(Math.min(size.w, (size.h * 9) / 16));
  const [toast, setToast] = useToast();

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
      markSent();
      setToast('Enllaç copiat!');
    } catch {
      markSent();
      window.prompt('Copia l’enllaç:', url);
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: 'Caga, tió!', text: 'T’he amagat un regal dins un tió. Agafa el pal i fes-lo cagar!', url: linkFor(gift) });
      markSent();
    } catch {
      /* cancel·lat */
    }
  };
  const canShare = typeof navigator.share === 'function';

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Mòbil: una columna. Escriptori: text i botons a l'esquerra, el simulador a la dreta. */}
      <main className="mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col px-6 pb-4 pt-[max(4px,env(safe-area-inset-top))] lg:grid lg:max-w-[1240px] lg:grid-cols-[400px_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr_auto] lg:gap-x-16 lg:px-10 lg:pb-8">
        <div className="-ml-3 h-11 shrink-0 lg:col-start-1">
          <BackButton label="Torna a la postal" onClick={() => backTo('/postal')} />
        </div>
        <div className="flex shrink-0 items-baseline justify-between gap-3 lg:col-start-1">
          <StepLabel n={6}>Envia l’enllaç</StepLabel>
          <p className="truncate text-[14px] italic text-ink">Així ho veurà</p>
        </div>

        {/* La pàgina de qui rep, amb el seu marc blau, en una pantalla de mòbil reduïda */}
        <p className="hidden text-[17px] italic leading-snug text-ink lg:col-start-1 lg:row-start-3 lg:mt-4 lg:block">
          Copia l’enllaç i envia’l on vulguis. A la dreta tens exactament el que veurà qui el rebi: pots picar el tió i obrir el regal per provar-ho.
        </p>

        <div ref={area} className="mt-3 flex min-h-0 flex-1 justify-center lg:col-start-2 lg:row-start-1 lg:mt-0 lg:items-center lg:[grid-row-end:-1]">
          {simW > 0 && (
            <div className="overflow-hidden bg-cream" style={{ width: simW, height: Math.round((simW * 16) / 9) }}>
              <iframe
                title="Simulador de qui rep el regal"
                src={src}
                className="block origin-top-left border-0 bg-cream"
                style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${simW / PHONE_W})` }}
              />
            </div>
          )}
        </div>

        <div className="mt-[clamp(12px,2.4vh,24px)] flex shrink-0 flex-col gap-2 lg:col-start-1 lg:row-start-5">
          <PixelButton onClick={copy}>Copia l’enllaç</PixelButton>
          {canShare && (
            <PixelButton variant="ghost" onClick={share}>
              Envia’l per…
            </PixelButton>
          )}
          <button type="button" onClick={onNew} className="mx-auto min-h-[44px] text-[15px] text-ink underline underline-offset-4 hover:text-coral">
            Crea un regal nou
          </button>
        </div>
      </main>
      <Footer />
      <Toast text={toast} />
    </div>
  );
}
