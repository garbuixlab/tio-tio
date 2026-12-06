/*
 * Pantalla 1 — el tió: (1) tria el tió, (2) quants cops ha de picar, (3) prova'l dins el marc nadalenc.
 * Tot el pixel art va a la retícula de la pàgina (píxels de `p` px).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import TioStage, { STAGE_MIN_COLS, STAGE_ROWS, type HitResult } from '../components/TioStage';
import FestiveFrame from '../components/FestiveFrame';
import Footer from '../components/Footer';
import { BackButton, PixelButton, StepLabel } from '../components/ui';
import { usePixel } from '../components/PixelArt';
import { backTo, navigate } from '../lib/router';
import { clamp, HITS_MAX, HITS_MIN, TIOS, type Gift } from '../lib/model';

/** Separador entre apartats: 1 px, amb aire a banda i banda. */
const SEP = 'my-[clamp(12px,2.4vh,24px)] shrink-0 border-coral/25';

const CLIP = 'polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))';

/** Botó +/− en píxels; mantenint-lo premut repeteix. */
function StepButton({ onStep, label, children, disabled }: { onStep: () => void; label: string; children: React.ReactNode; disabled?: boolean }) {
  const t = useRef<number[]>([]);
  const stop = () => {
    t.current.forEach((x) => (clearTimeout(x), clearInterval(x)));
    t.current = [];
  };
  useEffect(() => stop, []);
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(e) => {
        e.preventDefault();
        onStep();
        t.current.push(window.setTimeout(() => t.current.push(window.setInterval(onStep, 70)), 380));
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onStep())}
      style={{ clipPath: CLIP }}
      className="grid h-11 w-11 shrink-0 touch-none place-items-center bg-coral-button font-pixel text-[26px] font-semibold leading-none text-white transition-transform active:scale-95 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** Tions en fila (scroll horitzontal): arriba fins a les vores de la pantalla, però comença i encaixa alineada amb el número del pas. Miniatures a escala entera, sense fons. */
function TioRow({ value, onChange, p }: { value: number; onChange: (i: number) => void; p: number }) {
  const s = Math.max(2, Math.round(p / 2)); // 1 píxel del tió = s px
  return (
    <div role="radiogroup" aria-label="Tria el teu tió" className="no-scrollbar -mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 py-1">
      {TIOS.map((t, i) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={i === value}
          aria-label={t.label}
          onClick={() => onChange(i)}
          className={`shrink-0 snap-start bg-transparent transition-transform duration-100 active:scale-[0.97] ${i === value ? 'outline outline-[3px] -outline-offset-[3px] outline-coral' : 'outline outline-1 -outline-offset-1 outline-coral/50'}`}
          style={{ padding: s * 3 }}
        >
          <img src={t.src} alt="" draggable={false} className="pixelated block" style={{ width: 55 * s, height: 37 * s }} />
        </button>
      ))}
    </div>
  );
}

export default function Configure({ gift, update }: { gift: Gift; update: (p: Partial<Gift>) => void }) {
  const p = usePixel();
  // Comptador de cops (es repeteix si es manté premut: cal el valor més recent).
  const hitsRef = useRef(gift.hits);
  hitsRef.current = gift.hits;
  const stepLive = (d: number) => () => {
    hitsRef.current = clamp(hitsRef.current + d, HITS_MIN, HITS_MAX);
    update({ hits: hitsRef.current });
  };

  // Simulador: compta els cops; a l'últim, caga el regal. Tocar el regal torna a començar.
  const [tries, setTries] = useState(0);
  const [round, setRound] = useState(0);
  const triesRef = useRef(0);
  useEffect(() => {
    triesRef.current = 0;
    setTries(0);
    setRound((r) => r + 1);
  }, [gift.hits, gift.tio]);
  const onHit = useCallback((): HitResult => {
    if (triesRef.current >= gift.hits) return null;
    triesRef.current += 1;
    setTries(triesRef.current);
    return triesRef.current >= gift.hits ? 'gift' : 'item';
  }, [gift.hits]);
  const reset = () => {
    triesRef.current = 0;
    setTries(0);
    setRound((r) => r + 1);
  };

  const t = TIOS[gift.tio] ?? TIOS[0];
  // Línia de progrés, a sota de l'escena.
  const EXTRA = 3 * p;
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <main className="mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col px-6 pb-4 pt-[max(4px,env(safe-area-inset-top))]">
        <div className="-ml-3 h-11 shrink-0">
          <BackButton label="Torna a la portada" onClick={() => backTo('/')} />
        </div>

        <section className="shrink-0">
          <div className="flex items-baseline justify-between gap-3">
            <StepLabel n={1}>Tria el tió</StepLabel>
            <p className="truncate text-[14px] italic text-ink">{t.label}</p>
          </div>
          <div className="mt-2">
            <TioRow value={gift.tio} onChange={(i) => update({ tio: i })} p={p} />
          </div>
        </section>

        <hr className={SEP} />

        <section className="shrink-0">
          <StepLabel n={2}>Quants cops ha de picar el tió?</StepLabel>
          <div className="mt-2 flex items-center justify-between">
            <StepButton label="Un cop menys" onStep={stepLive(-1)} disabled={gift.hits <= HITS_MIN}>
              −
            </StepButton>
            <output aria-live="polite" aria-label={`${gift.hits} cops`} className="font-pixel text-[48px] font-semibold tabular-nums leading-none text-coral">
              {gift.hits}
            </output>
            <StepButton label="Un cop més" onStep={stepLive(1)} disabled={gift.hits >= HITS_MAX}>
              +
            </StepButton>
          </div>
        </section>

        <hr className={SEP} />

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-baseline justify-between gap-3">
            <StepLabel n={3}>Prova’l</StepLabel>
            <p aria-live="polite" className="truncate text-[14px] italic text-ink">
              {tries >= gift.hits ? 'Toca el regal' : 'Toca el tió'}
            </p>
          </div>
          <FestiveFrame p={p} className="mt-3 min-h-0 flex-1">
            {({ w, h }) => {
              // Píxel del simulador: el més gran (fins al de la pàgina) amb què hi cap l'escena sencera.
              const sp = Math.max(2, Math.min(p, Math.floor(w / STAGE_MIN_COLS), Math.floor((h - EXTRA) / STAGE_ROWS)));
              const grid = { px: sp, cols: Math.floor(w / sp), rows: STAGE_ROWS };
              return (
                <div className="flex h-full flex-col">
                  {/* Centrat a píxels sencers */}
                  <TioStage
                    key={round}
                    tio={gift.tio}
                    onHit={onHit}
                    onGift={reset}
                    grid={grid}
                    style={{ marginLeft: Math.floor((w - grid.cols * sp) / 2), marginTop: Math.max(0, Math.floor((h - STAGE_ROWS * sp - EXTRA) / 2 / sp) * sp) }}
                  />
                  {/* Progrés dels cops, en píxels */}
                  <div className="flex flex-wrap justify-center" style={{ gap: sp, marginTop: sp }} aria-label={`${tries} de ${gift.hits} cops`}>
                    {Array.from({ length: gift.hits }, (_, i) => (
                      <span key={i} className={i < tries ? 'bg-coral' : 'bg-coral/20'} style={{ width: sp * 2, height: sp * 2 }} />
                    ))}
                  </div>
                </div>
              );
            }}
          </FestiveFrame>
        </section>

        <div className="mt-[clamp(12px,2.4vh,24px)] shrink-0">
          <PixelButton onClick={() => navigate('/postal')}>Següent</PixelButton>
        </div>
      </main>
      <Footer />
    </div>
  );
}
