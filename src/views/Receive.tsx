/*
 * Qui rep el regal (/t#…):
 *  1. Intro (com la portada): «Tens un regal!», de part de qui, i a picar.
 *  2. Joc: pica el tió; caga coses a l'atzar fins a l'últim cop, que caga el regal.
 *  3. Toca el regal: tremola, s'obre la tapa i en surt la postal.
 *  4. Postal + compartir la imatge o fer el teu propi regal (cadena de tions).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import TioStage, { IdleTio, type HitResult } from '../components/TioStage';
import { PageFrame } from '../components/FestiveFrame';
import { usePixel, useSize } from '../components/PixelArt';
import GiftBox from '../components/GiftBox';
import Postal, { POSTAL_RATIO } from '../components/Postal';
import DesktopNav from '../components/DesktopNav';
import { BackButton, PixelButton, Toast, useToast } from '../components/ui';
import { decodeGift } from '../lib/link';
import { navigate } from '../lib/router';
import { FLAKE_SRC, TIOS } from '../lib/model';
import { sfxTada, unlockAudio } from '../lib/sound';
import { sharePostalImage } from '../lib/postalImage';
import { PREVIEW_KEY } from './Result';

type Stage = 'intro' | 'play' | 'opening' | 'postal';

const CHEERS = ['Ai!', 'Més fort!', 'Uf!', 'Ja ve, ja ve…', 'Una mica més!', 'Ai, ai!', 'Pica, pica!', 'Caga, tió!'];

function usePreview() {
  return useMemo(() => {
    try {
      return sessionStorage.getItem(PREVIEW_KEY) === '1';
    } catch {
      return false;
    }
  }, []);
}

/** Surt de «Mira com ho rebrà» i torna a la postal. */
function exitPreview() {
  try {
    sessionStorage.removeItem(PREVIEW_KEY);
  } catch {
    /* ignora */
  }
  navigate('/postal');
}

/** Barra superior (mòbil): només en mode «Mira com ho rebrà», per tornar a la postal. A escriptori ho fa la capçalera. */
function PreviewBar() {
  return (
    <div className="fixed inset-x-0 top-0 z-30 flex h-10 items-center justify-between bg-coral px-4 pr-16 font-pixel text-[15px] text-white lg:hidden">
      <span>Vista prèvia</span>
      <button type="button" onClick={exitPreview} className="min-h-[36px] underline underline-offset-4">
        ← Torna a editar
      </button>
    </div>
  );
}

/** La postal (4:5) tan gran com hi càpiga, sense scroll. A escriptori, l'espai el fixa `areaClass`. */
function FitPostal({ gift, className, areaClass }: { gift: NonNullable<ReturnType<typeof decodeGift>>; className: string; areaClass: string }) {
  const [area, size] = useSize<HTMLDivElement>();
  const w = Math.floor(Math.min(size.w, size.h * POSTAL_RATIO));
  return (
    <div ref={area} className={`flex min-h-0 w-full flex-1 justify-center ${areaClass}`}>
      {w > 0 && <Postal gift={gift} placeholders={false} className={`self-center lg:self-start ${className}`} style={{ width: w }} />}
    </div>
  );
}

/** Qui rep veu tota la pàgina dins la manta (el marc nadalenc) que ha triat qui l'envia. */
export default function Receive({ onNew }: { onNew: () => void }) {
  const p = usePixel();
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const gift = useMemo(() => decodeGift(hash), [hash]);
  return (
    <PageFrame p={p} variant={gift?.frame ?? 0}>
      <ReceiveInner onNew={onNew} hash={hash} gift={gift} />
    </PageFrame>
  );
}

function ReceiveInner({ onNew, hash, gift }: { onNew: () => void; hash: string; gift: ReturnType<typeof decodeGift> }) {
  const reduce = useReducedMotion();
  const preview = usePreview();
  const embedded = window.self !== window.top;

  const [stage, setStage] = useState<Stage>('intro');
  const [hits, setHits] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const [boxOpen, setBoxOpen] = useState(false);
  const [toast, setToast] = useToast();
  const [busy, setBusy] = useState(false);
  const hitsRef = useRef(0);

  useEffect(() => {
    setStage('intro');
    setHits(0);
    hitsRef.current = 0;
    setBoxOpen(false);
  }, [hash]);

  const need = gift?.hits ?? 1;
  const done = hits >= need;

  const onHit = useCallback((): HitResult => {
    if (hitsRef.current >= need) return null;
    hitsRef.current += 1;
    const n = hitsRef.current;
    setHits(n);
    if (n >= need) {
      setLine('Ha cagat un regal!');
      return 'gift';
    }
    setLine(n === need - 1 ? 'L’últim! Caga, tió!' : CHEERS[Math.floor(Math.random() * CHEERS.length)]);
    return 'item';
  }, [need]);

  const openGift = () => {
    if (stage !== 'play') return;
    setStage('opening');
    window.setTimeout(() => {
      setBoxOpen(true);
      sfxTada();
    }, reduce ? 0 : 700);
    window.setTimeout(() => setStage('postal'), reduce ? 300 : 1700);
  };

  const shareImage = async () => {
    if (!gift || busy) return;
    setBusy(true);
    try {
      const r = await sharePostalImage(gift);
      if (r === 'downloaded') setToast('Imatge descarregada!');
    } catch {
      setToast('No s’ha pogut crear la imatge');
    } finally {
      setBusy(false);
    }
  };

  const makeYours = () => {
    try {
      sessionStorage.removeItem(PREVIEW_KEY);
    } catch {
      /* ignora */
    }
    // Qui rep fa el seu propi regal: comença en blanc (no veu el text de cap altre regal).
    if (!preview && window.self === window.top) onNew(); // dins el simulador d'enviar, no toquis l'esborrany
    navigate(preview ? '/postal' : '/');
  };

  if (!gift)
    return (
      <main className="mx-auto flex min-h-[var(--fh)] max-w-[480px] flex-col items-center justify-center px-6 text-center">
        <h1 className="font-goth text-[56px] leading-[0.8] tracking-[-0.04em] text-coral">Aquest tió s’ha perdut pel bosc</h1>
        <p className="mt-4 text-[17px] italic text-ink">L’enllaç no és complet. Demana a qui te l’ha enviat que te’l torni a passar.</p>
        <div className="mt-8 w-full">
          <PixelButton onClick={() => navigate('/')}>Fes el teu regal</PixelButton>
        </div>
      </main>
    );

  const t = TIOS[gift.tio] ?? TIOS[0];
  const from = gift.from.trim();

  return (
    <div style={{ '--pv': preview ? '40px' : '0px' } as React.CSSProperties}>
      {preview && <PreviewBar />}
      <DesktopNav
        preview={preview}
        onExitPreview={exitPreview}
        status={stage === 'intro' ? 'Tens un regal' : stage === 'postal' ? 'El teu regal' : done ? 'Ha cagat el regal! Toca’l' : `Pica el tió · ${need - hits === 1 ? 'queda 1 cop' : `queden ${need - hits} cops`}`}
      />
      <AnimatePresence mode="wait">
        {stage === 'intro' && (
          <motion.main
            key="intro"
            exit={{ opacity: 0 }}
            className="mx-auto flex min-h-[var(--fh)] max-w-[480px] flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[calc(max(28px,env(safe-area-inset-top))+var(--pv,0px))] lg:grid lg:h-[calc(var(--fh)-72px)] lg:min-h-0 lg:max-w-[1240px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[1fr_auto_auto_auto_auto_1fr] lg:gap-x-16 lg:overflow-hidden lg:px-14 lg:pb-10 lg:pt-0"
          >
            <motion.h1
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center font-goth text-[clamp(52px,16vw,124px)] leading-[0.8] tracking-[-0.04em] text-coral lg:col-start-1 lg:row-start-2 lg:text-left lg:text-[clamp(92px,min(10.5vw,19vh),168px)]"
            >
              Tens un
              <br />
              regal!
            </motion.h1>
            <p className="mt-4 text-balance text-center text-[clamp(22px,6.6vw,30px)] italic leading-[1.15] text-coral lg:col-start-1 lg:row-start-3 lg:mt-8 lg:max-w-[460px] lg:text-left lg:text-[32px]">
              Sembla que el tió et vol cagar alguna cosa
            </p>
            {/* Mòbil: el tió centrat entre el títol i el botó */}
            <div className="flex flex-1 items-center justify-center py-6 lg:col-start-2 lg:row-span-6 lg:row-start-1 lg:py-0">
              {/* Viu: parpelleja i respira (un píxel amunt i avall), sense sortir de la retícula */}
              <IdleTio tio={gift.tio} className="w-[84%] max-w-[360px] lg:w-full lg:max-w-[600px]" />
            </div>
            <PixelButton
              className="lg:col-start-1 lg:row-start-4 lg:mt-10 lg:w-auto lg:justify-self-start lg:whitespace-nowrap lg:px-12"
              onClick={() => {
                unlockAudio();
                setStage('play');
              }}
            >
              Fes cagar el tió
            </PixelButton>
          </motion.main>
        )}

        {(stage === 'play' || stage === 'opening') && (
          <motion.main
            key="play"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto flex min-h-[var(--fh)] max-w-[480px] flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[calc(max(28px,env(safe-area-inset-top))+var(--pv,0px))] lg:h-[calc(var(--fh)-72px)] lg:min-h-0 lg:max-w-[960px] lg:overflow-hidden lg:px-10 lg:pb-6 lg:pt-0"
          >
            <div className="text-center" aria-live="polite">
              {/* Espai fix de dues línies: el tió no es mou tant si el títol en fa una com dues */}
              <div className="flex h-[1.6em] items-center justify-center font-goth text-[clamp(52px,16vw,84px)] leading-[0.8]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={done ? 'done' : line ?? 'start'}
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="tracking-[-0.04em] text-coral"
                >
                  {done ? 'Ha cagat un regal!' : line ?? 'Pica el tió!'}
                </motion.p>
              </AnimatePresence>
              </div>
              <p className="mt-3 text-[17px] italic text-ink">
                {done ? 'Toca el regal per obrir-lo' : need - hits === 1 ? 'Queda 1 cop' : `Queden ${need - hits} cops`}
              </p>
            </div>

            <div className="flex flex-1 items-center">
              <TioStage tio={gift.tio} onHit={onHit} onGift={openGift} className="aspect-[10/9.5] w-full lg:mx-auto lg:w-[min(100%,calc((var(--fh)-300px)*1.05))]" />
            </div>

            {/* Comptador de cops en píxels */}
            <div className="flex flex-wrap justify-center gap-1.5 pb-2" aria-label={`${hits} de ${need} cops`}>
              {Array.from({ length: need }, (_, i) => (
                <span key={i} className={`h-2.5 w-2.5 transition-colors ${i < hits ? 'bg-coral' : 'bg-coral/20'}`} />
              ))}
            </div>
          </motion.main>
        )}
      </AnimatePresence>

      {/* Obrir el regal: capsa gran que tremola, salta la tapa i surt la postal */}
      <AnimatePresence>
        {stage === 'opening' && (
          <motion.div
            key="opening"
            className="fixed inset-0 z-40 grid place-items-center bg-cream/95"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="relative w-[56%] max-w-[260px]"
              initial={{ scale: 0.6 }}
              animate={reduce ? { scale: 1 } : { scale: 1, rotate: boxOpen ? 0 : [0, -5, 5, -5, 5, 0] }}
              transition={{ duration: 0.6 }}
            >
              <GiftBox open={boxOpen} className="h-auto w-full" />
              {boxOpen &&
                !reduce &&
                Array.from({ length: 10 }, (_, i) => {
                  const a = (i / 10) * Math.PI * 2;
                  return (
                    <motion.img
                      key={i}
                      src={FLAKE_SRC}
                      alt=""
                      className="pixelated absolute left-1/2 top-[38%] w-5"
                      initial={{ x: 0, y: 0, opacity: 1, scale: 0.5 }}
                      animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 130 - 40, opacity: 0, scale: 1.4 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                    />
                  );
                })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'postal' && (
        <main className="relative mx-auto flex h-[var(--fh)] max-w-[480px] flex-col px-5 pb-4 pt-[calc(4px+var(--pv,0px))] lg:grid lg:h-[calc(var(--fh)-72px)] lg:max-w-[1240px] lg:grid-cols-[auto_minmax(0,400px)] lg:items-center lg:justify-center lg:gap-x-20 lg:overflow-hidden lg:px-14 lg:pb-8 lg:pt-2">
          {/* Enrere = torna al tió, al mateix lloc que la fletxa de les altres pantalles */}
          <div className="-ml-3 h-11 shrink-0 lg:absolute lg:left-14 lg:top-2 lg:ml-0">
            <BackButton
              label="Torna a picar el tió"
              onClick={() => {
                setHits(0);
                hitsRef.current = 0;
                setLine(null);
                setBoxOpen(false);
                setStage('play');
              }}
            />
          </div>
          {/* Mòbil: el missatge a dalt de la postal (a escriptori va al costat, amb els botons) */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.4 }} className="mb-4 shrink-0 lg:hidden">
            <h1 className="font-goth text-[clamp(36px,11vw,48px)] leading-[0.8] tracking-[-0.04em] text-coral">{from ? (<>Un regal de<br />{from}</>) : 'El teu regal'}</h1>
            <p className="mt-2 text-[15px] italic leading-snug text-ink">Guarda’t la postal o comparteix-la. I si vols, torna-li el regal amb un tió teu.</p>
          </motion.div>
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 140, scaleY: 0.15, scaleX: 0.6 }}
            animate={{ opacity: 1, y: 0, scaleY: 1, scaleX: 1 }}
            transition={{ type: 'spring', bounce: 0.25, duration: 0.8 }}
            style={{ originY: 1 }}
            className="flex min-h-0 flex-1 lg:block"
          >
            <FitPostal gift={gift} areaClass="lg:h-[calc(var(--fh)-136px)] lg:w-[min(calc((var(--fh)-136px)*0.8),calc(100vw-620px))] lg:flex-none" className="lg:shadow-[0_24px_60px_-30px_rgb(43_32_30/0.35)]" />
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6 }} className="mt-[clamp(12px,2.4vh,24px)] flex shrink-0 flex-col items-stretch gap-2 lg:mt-0 lg:gap-3">
            <div className="mb-6 hidden lg:block">
              <h1 className="font-goth text-[56px] leading-[0.8] tracking-[-0.04em] text-coral">{from ? (<>Un regal de<br />{from}</>) : 'El teu regal'}</h1>
              <p className="mt-3 text-[17px] italic leading-snug text-ink">Guarda’t la postal o comparteix-la. I si vols, torna-li el regal amb un tió teu.</p>
            </div>
            {/* Dins el simulador d'enviar (iframe) els botons només es mostren: no es pot compartir ni obrir un editor dins l'editor. */}
            <PixelButton onClick={shareImage} disabled={busy || embedded}>
              {busy ? 'Preparant…' : 'Comparteix la postal'}
            </PixelButton>
            <PixelButton variant="ghost" onClick={makeYours} disabled={embedded}>
              Fes el teu regal
            </PixelButton>
          </motion.div>
          <Toast text={toast} />
        </main>
      )}
    </div>
  );
}
