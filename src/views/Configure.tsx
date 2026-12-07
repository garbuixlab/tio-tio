/*
 * Pantalla 1 — el tió: (1) tria el tió, (2) quants cops ha de picar, (3) prova'l dins el marc nadalenc.
 * Tot el pixel art va a la retícula de la pàgina (píxels de `p` px).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import TioStage, { STAGE_MIN_COLS, STAGE_ROWS, type HitResult } from '../components/TioStage';
import FestiveFrame, { bandRows, FRAME_INSET, frameColor } from '../components/FestiveFrame';
import { runsPath, useSize } from '../components/PixelArt';
import Footer from '../components/Footer';
import { BackButton, PixelButton, StepLabel } from '../components/ui';
import { usePixel } from '../components/PixelArt';
import { backTo, navigate } from '../lib/router';
import { clamp, FRAMES, HITS_MAX, HITS_MIN, TIOS, type Gift } from '../lib/model';
import { TIO_EMPTY_BOTTOM } from '../lib/pixelart';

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

/** Tions en fila (scroll horitzontal; a escriptori, en una graella de 2×2): arriba fins a les vores de la pantalla, però comença i encaixa alineada amb el número del pas. Miniatures a escala entera, sense fons. */
function TioRow({ value, onChange, p }: { value: number; onChange: (i: number) => void; p: number }) {
  // 1 píxel del tió = s px. Al mòbil, més petit: un nombre sencer de punts físics de pantalla (p. ex. 1,67 px a una pantalla 3×), perquè els píxels quedin iguals.
  const dpr = window.devicePixelRatio || 1;
  const base = Math.max(2, Math.round(p / 2));
  const s = window.innerWidth < 1024 && base <= 2 && dpr > 1 ? Math.round(1.6 * dpr) / dpr : base;
  return (
    <div role="radiogroup" aria-label="Tria el teu tió" className="no-scrollbar -mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 py-1 lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0">
      {TIOS.map((t, i) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={i === value}
          aria-label={t.label}
          onClick={() => onChange(i)}
          className={`flex shrink-0 snap-start justify-center bg-transparent transition-transform duration-100 active:scale-[0.97] ${i === value ? 'outline outline-[3px] -outline-offset-[3px] outline-coral' : 'outline outline-1 -outline-offset-1 outline-coral/50'}`}
          style={{ padding: Math.round(s * 3) }}
        >
          {/* Tots a la mateixa línia de terra: el dormilega (més baix) es baixa les files buides que té a sota */}
          <div className="overflow-hidden" style={{ width: 55 * s, height: 37 * s }}>
            <img src={t.src} alt="" draggable={false} className="pixelated block" style={{ width: 55 * s, height: 37 * s, transform: `translateY(${(TIO_EMPTY_BOTTOM[i] ?? 0) * s}px)` }} />
          </div>
        </button>
      ))}
    </div>
  );
}

/** Mantes del tió (marcs): les 4 a tot l'ample de la columna, cadascuna amb una tira de la seva sanefa i el seu color. */
function FrameRow({ value, onChange, p }: { value: number; onChange: (i: number) => void; p: number }) {
  // 1 cel·la de la sanefa = s px. Al mòbil, més petites i més juntes.
  const mobile = window.innerWidth < 1024;
  const s = mobile ? 2 : Math.max(3, Math.round(p * 0.75));
  const pad = mobile ? 4 : s * 2;
  const GAP = mobile ? 8 : 12;
  const [area, size] = useSize<HTMLDivElement>();
  // Cel·les que hi caben a cada mostra (sempre píxels sencers).
  const cols = Math.max(7, Math.floor(((size.w - 3 * GAP) / 4 - 2 * pad) / s));
  return (
    <div ref={area} role="radiogroup" aria-label="Tria la manta" className="grid grid-cols-4 py-1" style={{ gap: GAP }}>
      {FRAMES.map((f, i) => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={i === value}
          aria-label={f.label}
          onClick={() => onChange(i)}
          className={`flex justify-center bg-transparent transition-transform duration-100 active:scale-[0.97] ${i === value ? 'outline outline-[3px] -outline-offset-[3px] outline-coral' : 'outline outline-1 -outline-offset-1 outline-coral/50'}`}
          style={{ padding: pad }}
        >
          {size.w > 0 && (
            <svg viewBox={`0 0 ${cols} 7`} shapeRendering="crispEdges" className="block" style={{ width: cols * s, height: 7 * s }} aria-hidden>
              <path d={runsPath(bandRows(cols, i))} fill={frameColor(i)} />
            </svg>
          )}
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
    <div className="flex min-h-dvh flex-col">
      {/* Mòbil: una columna. Escriptori: els passos 1–3 i «Següent» a l'esquerra, el simulador gran a la dreta. */}
      <main className="mx-auto flex min-h-0 w-full max-w-[480px] flex-1 flex-col px-6 pb-4 pt-[max(4px,env(safe-area-inset-top))] lg:grid lg:max-w-[1240px] lg:grid-cols-[400px_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_auto_auto_auto_1fr_auto] lg:gap-x-16 lg:px-10 lg:pb-8">
        <div className="-ml-3 h-11 shrink-0 lg:col-start-1">
          <BackButton label="Torna a la portada" onClick={() => backTo('/')} />
        </div>

        <section className="shrink-0 lg:col-start-1">
          <div className="flex items-baseline justify-between gap-3">
            <StepLabel n={1}>Tria el tió</StepLabel>
            <p className="truncate text-[14px] italic text-ink">{t.label}</p>
          </div>
          <div className="mt-2">
            <TioRow value={gift.tio} onChange={(i) => update({ tio: i })} p={p} />
          </div>
        </section>

        <hr className={SEP} />

        <section className="shrink-0 lg:col-start-1">
          <div className="flex items-baseline justify-between gap-3">
            <StepLabel n={2}>Tria la manta</StepLabel>
            <p className="truncate text-[14px] italic text-ink">{(FRAMES[gift.frame] ?? FRAMES[0]).label}</p>
          </div>
          <div className="mt-2">
            <FrameRow value={gift.frame} onChange={(i) => update({ frame: i })} p={p} />
          </div>
        </section>

        <hr className={SEP} />

        <section className="shrink-0 lg:col-start-1">
          <StepLabel n={3}>Quants cops ha de picar el tió?</StepLabel>
          <div className="mt-2 flex items-center justify-between">
            <StepButton label="Un cop menys" onStep={stepLive(-1)} disabled={gift.hits <= HITS_MIN}>
              −
            </StepButton>
            <output aria-live="polite" aria-label={`${gift.hits} cops`} className="font-goth text-[64px] leading-[0.8] tracking-[-0.04em] text-coral">
              {gift.hits}
            </output>
            <StepButton label="Un cop més" onStep={stepLive(1)} disabled={gift.hits >= HITS_MAX}>
              +
            </StepButton>
          </div>
        </section>

        <hr className={`${SEP} lg:hidden`} />

        <section className="flex min-h-0 flex-1 flex-col lg:col-start-2 lg:row-start-1 lg:[grid-row-end:-1] lg:pt-11">
          <div className="flex items-baseline justify-between gap-3">
            <StepLabel n={4}>Prova’l</StepLabel>
            <p aria-live="polite" className="truncate text-[14px] italic text-ink">
              {tries >= gift.hits ? 'Toca el regal' : 'Toca el tió'}
            </p>
          </div>
          {/* Alçada mínima: la manta amb l'escena a píxel 3 (a les pantalles molt baixes, la pàgina fa una mica d'scroll) */}
          <FestiveFrame p={p} variant={gift.frame} className="mt-3 min-h-0 flex-1" style={{ minHeight: 2 * FRAME_INSET * p + STAGE_ROWS * 3 + EXTRA + 3 * p }}>
            {({ w, h }) => {
              // Píxel del simulador: el més gran (fins al de la pàgina) amb què hi cap l'escena sencera.
              // A escriptori (simulador ample) pot ser una mica més gran que el píxel de la pàgina.
              const sp = Math.max(2, Math.min(w > 560 ? Math.round(p * 1.4) : p, Math.floor(w / STAGE_MIN_COLS), Math.floor((h - EXTRA) / STAGE_ROWS)));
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
                  {/* Progrés dels cops, en píxels: sempre a baix, tocant la sanefa de la manta */}
                  <div className="mt-auto flex flex-wrap justify-center pt-1" style={{ gap: sp }} aria-label={`${tries} de ${gift.hits} cops`}>
                    {Array.from({ length: gift.hits }, (_, i) => (
                      <span key={i} className={i < tries ? 'bg-coral' : 'bg-coral/20'} style={{ width: sp * 2, height: sp * 2 }} />
                    ))}
                  </div>
                </div>
              );
            }}
          </FestiveFrame>
        </section>

        <div className="mt-[clamp(12px,2.4vh,24px)] shrink-0 lg:col-start-1 lg:row-start-8">
          <PixelButton onClick={() => navigate('/postal')}>Següent</PixelButton>
        </div>
      </main>
      <Footer />
    </div>
  );
}
