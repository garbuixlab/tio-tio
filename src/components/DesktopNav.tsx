/*
 * Capçalera d'escriptori (només ≥ lg), igual a totes les pantalles:
 *  esquerra: logotip → portada · centre: passos del flux de crear, l'estat de qui rep o la vista prèvia ·
 *  dreta: «Com funciona?» i la música. Al mòbil no surt: cada pantalla manté la seva navegació.
 */
import { useState } from 'react';
import { navigate } from '../lib/router';
import { GothLink, HowTo, notch, SoundToggle } from './ui';

export const NAV_H = 72;

const STEPS = [
  { n: 1, label: 'Configura', to: '/crea' },
  { n: 2, label: 'Revisa i envia', to: '/postal' },
] as const;

/** Passos del flux de crear: fet ✓ (clicable per tornar-hi) · actual (coral) · pendent (gris, només si es pot avançar). */
function Steps({ step, canNext, onNext }: { step: 1 | 2; canNext: boolean; onNext?: () => void }) {
  return (
    <ol className="flex items-center gap-3">
      {STEPS.map((s, i) => {
        const done = s.n < step;
        const now = s.n === step;
        const reachable = done || (!now && s.n === step + 1 && canNext);
        return (
          <li key={s.n} className="flex items-center gap-3">
            {i > 0 && <span aria-hidden className={`h-[2px] w-10 ${done || now ? 'bg-coral' : 'bg-coral/25'}`} />}
            <button
              type="button"
              disabled={!reachable && !now}
              aria-current={now ? 'step' : undefined}
              onClick={() => (now ? undefined : onNext && s.n > step ? onNext() : navigate(s.to))}
              title={!reachable && !now ? 'Primer posa un títol al regal' : undefined}
              className={`group flex h-11 items-center gap-2.5 px-1 transition-transform duration-100 active:scale-[0.97] disabled:cursor-not-allowed ${now ? 'cursor-default' : ''}`}
            >
              <span
                style={{ clipPath: notch('3px') }}
                className={`grid h-8 w-8 place-items-center font-pixel text-[16px] font-semibold ${now ? 'bg-coral text-white' : done ? 'bg-coral-soft text-coral' : 'bg-coral/10 text-coral/40'}`}
              >
                {done ? '✓' : s.n}
              </span>
              <span className={`font-goth text-[24px] leading-none ${now ? 'text-coral' : done ? 'text-coral/80 group-hover:underline' : 'text-coral/35'}`}>{s.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function DesktopNav({
  step,
  canNext = true,
  onNext,
  status,
  preview,
  onExitPreview,
}: {
  /** Flux de crear: pas actual. */
  step?: 1 | 2;
  /** Es pot passar al pas següent (p. ex. hi ha títol). */
  canNext?: boolean;
  /** Acció per avançar des del pas 1 (valida abans de navegar). */
  onNext?: () => void;
  /** Qui rep: on és del joc. */
  status?: string;
  /** Vista prèvia de qui rep, des de «Mira com ho rebrà». */
  preview?: boolean;
  onExitPreview?: () => void;
}) {
  const [help, setHelp] = useState(false);
  return (
    <>
      <header className="relative z-30 hidden shrink-0 items-center justify-between px-14 lg:flex" style={{ height: NAV_H }}>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-goth text-[34px] leading-none text-coral hover:opacity-80"
          aria-label="Caga, tió — inici"
        >
          Caga, tió
        </a>

        <nav aria-label="On ets" className="absolute left-1/2 -translate-x-1/2">
          {preview ? (
            <div className="flex items-center gap-4">
              <span style={{ clipPath: notch('3px') }} className="bg-coral px-3 py-1.5 font-pixel text-[15px] uppercase tracking-[0.06em] text-white">
                Vista prèvia
              </span>
              <GothLink onClick={onExitPreview} className="text-[24px]">
                ← Torna a editar
              </GothLink>
            </div>
          ) : step ? (
            <Steps step={step} canNext={canNext} onNext={onNext} />
          ) : status ? (
            <p aria-live="polite" className="text-[17px] italic text-coral">
              {status}
            </p>
          ) : null}
        </nav>

        <div className="flex items-center gap-1">
          <GothLink onClick={() => setHelp(true)} className="text-[24px]">
            Com funciona?
          </GothLink>
          <SoundToggle />
        </div>
      </header>
      <HowTo open={help} onClose={() => setHelp(false)} />
    </>
  );
}
