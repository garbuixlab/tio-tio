import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { isSoundOn, onSoundChange, setSound } from '../lib/sound';
import { FLAKE_SRC } from '../lib/model';

/** Cantonades esglaonades (pixel art). */
export const notch = (u = '6px') =>
  `polygon(0 ${u},${u} ${u},${u} 0,calc(100% - ${u}) 0,calc(100% - ${u}) ${u},100% ${u},100% calc(100% - ${u}),calc(100% - ${u}) calc(100% - ${u}),calc(100% - ${u}) 100%,${u} 100%,${u} calc(100% - ${u}),0 calc(100% - ${u}))`;

type BtnProps = { children: ReactNode; onClick?: () => void; disabled?: boolean; className?: string; variant?: 'solid' | 'ghost'; type?: 'button' | 'submit' };

/** Botó principal: Pixelify Sans, majúscules, coral, cantonades esglaonades. */
export function PixelButton({ children, onClick, disabled, className = '', variant = 'solid', type = 'button' }: BtnProps) {
  const solid = variant === 'solid';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ clipPath: notch('4px') }}
      className={`relative grid h-[44px] w-full place-items-center px-5 font-sans text-[19px] font-semibold uppercase leading-none tracking-[0.05em] transition-[transform,background-color] duration-100 active:scale-[0.97] disabled:opacity-40 ${
        solid ? 'bg-coral-button text-white hover:bg-coral-button-hover' : 'bg-coral-soft text-[#C25652] hover:bg-[#FFCBC7]'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/** Enllaç secundari amb la gòtica (p. ex. «Com funciona?»). */
export function GothLink({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`min-h-[44px] px-3 font-goth text-[26px] leading-none text-coral underline-offset-4 hover:underline ${className}`}>
      {children}
    </button>
  );
}

/** Botó de so (altaveu en píxels). */
export function SoundToggle({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(isSoundOn);
  useEffect(() => {
    const off = onSoundChange(setOn);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-label={on ? 'Silencia la música' : 'Activa la música'}
      aria-pressed={on}
      className={`grid h-11 w-11 place-items-center bg-cream/85 text-coral ${className}`}
      style={{ clipPath: notch('4px') }}
    >
      <svg viewBox="0 0 12 12" width="22" height="22" className="pixelated" fill="currentColor" aria-hidden>
        <rect x="1" y="4" width="2" height="4" />
        <rect x="3" y="3" width="1" height="6" />
        <rect x="4" y="2" width="1" height="8" />
        <rect x="5" y="1" width="1" height="10" />
        {on ? (
          <>
            <rect x="7" y="5" width="1" height="2" />
            <rect x="8" y="3" width="1" height="1" />
            <rect x="8" y="8" width="1" height="1" />
            <rect x="9" y="4" width="1" height="4" />
            <rect x="10" y="2" width="1" height="1" />
            <rect x="10" y="9" width="1" height="1" />
            <rect x="11" y="3" width="1" height="6" />
          </>
        ) : (
          <>
            <rect x="7" y="4" width="1" height="1" />
            <rect x="8" y="5" width="1" height="1" />
            <rect x="9" y="6" width="1" height="1" />
            <rect x="10" y="7" width="1" height="1" />
            <rect x="10" y="4" width="1" height="1" />
            <rect x="9" y="5" width="1" height="1" />
            <rect x="8" y="6" width="1" height="1" />
            <rect x="7" y="7" width="1" height="1" />
          </>
        )}
      </svg>
    </button>
  );
}

/** Fletxa enrere en píxels. */
export function BackButton({ onClick, label = 'Enrere' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="grid h-11 w-11 place-items-center text-coral">
      <svg viewBox="0 0 10 10" width="20" height="20" className="pixelated" fill="currentColor" aria-hidden>
        <rect x="1" y="4" width="8" height="2" />
        <rect x="2" y="3" width="2" height="4" />
        <rect x="3" y="2" width="2" height="1" />
        <rect x="3" y="7" width="2" height="1" />
        <rect x="4" y="1" width="1" height="1" />
        <rect x="4" y="8" width="1" height="1" />
      </svg>
    </button>
  );
}

/** Petit avís flotant («Enllaç copiat!»). */
export function Toast({ text }: { text: string | null }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
        >
          <span style={{ clipPath: notch('4px') }} className="bg-ink px-4 py-2.5 font-pixel text-[16px] text-white">
            {text}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useToast() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!text) return;
    const t = window.setTimeout(() => setText(null), 2000);
    return () => window.clearTimeout(t);
  }, [text]);
  return [text, setText] as const;
}

/** Full inferior «Com funciona?». */
export function HowTo({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  const steps = [
    ['Escriu el regal', 'Posa-hi un títol, unes paraules i el teu nom. Tria quin tió el portarà.'],
    ['Envia l’enllaç', 'Copia l’enllaç i passa’l a qui vulguis. Tot viatja dins l’enllaç, sense comptes.'],
    ['Caga, tió!', 'Qui el rep haurà de picar el tió amb el pal fins que cagui el regal i descobreixi la teva postal.'],
  ];
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Tanca" onClick={onClose} className="absolute inset-0 bg-ink/30" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="howto-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0.15, duration: 0.45 }}
            className="relative w-full max-w-[480px] bg-cream px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-6"
            style={{ clipPath: 'polygon(0 8px,8px 8px,8px 0,calc(100% - 8px) 0,calc(100% - 8px) 8px,100% 8px,100% 100%,0 100%)' }}
          >
            <div className="flex items-start justify-between">
              <h2 id="howto-title" className="font-goth text-[40px] leading-[0.8] tracking-[-0.04em] text-coral">
                Com funciona?
              </h2>
              <button type="button" onClick={onClose} aria-label="Tanca" className="-mr-2 -mt-2 grid h-11 w-11 place-items-center font-pixel text-[28px] text-coral">
                ×
              </button>
            </div>
            <ol className="mt-5 space-y-4">
              {steps.map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid h-7 w-7 shrink-0 place-items-center bg-coral text-[15px] font-medium text-white">
                    {i + 1}
                  </span>
                  <div>
                    <p className="text-[15px] font-medium uppercase tracking-[0.02em] text-coral">{t}</p>
                    <p className="mt-0.5 text-[15px] italic leading-snug text-ink/80">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-5 border-t border-coral/25 pt-4 text-[14px] italic leading-snug text-ink/80">
              No guardem cap dada ni informació de cap mena: no hi ha comptes ni servidor que ho desi. El regal només existeix dins l’enllaç que envies.
            </p>
            <PixelButton className="mt-6" onClick={onClose}>
              Som-hi!
            </PixelButton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Floc de neu del disseny (coral), per decorar títols: «❄ Tria el teu tió ❄». */
export function Flake({ className = 'h-6 w-6' }: { className?: string }) {
  return <img src={FLAKE_SRC} alt="" aria-hidden draggable={false} className={`pixelated inline-block shrink-0 ${className}`} />;
}

/** Comptador de caràcters «12/54». */
export function Count({ n, max }: { n: number; max: number }) {
  return (
    <span className={`tabular-nums ${n >= max ? 'text-coral' : 'text-muted'}`}>
      {n}/{max}
    </span>
  );
}

/** Etiqueta de pas: número en un quadre coral i el títol en majúscules. */
export function StepLabel({ n, children, className = '' }: { n: number; children: ReactNode; className?: string }) {
  return (
    <h2 className={`flex items-center gap-2 text-[15px] uppercase tracking-[0.02em] text-coral ${className}`}>
      <span className="grid h-6 w-6 shrink-0 place-items-center bg-coral text-[14px] font-medium text-white">{n}</span>
      {children}
    </h2>
  );
}
