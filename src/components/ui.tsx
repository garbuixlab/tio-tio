/* Peces comunes (disseny net: blanc, negre i accent vermell). */
import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';


/**
 * Capçalera: títol, passos (si n'hi ha) i «Com funciona?».
 * Passos: indicador seqüencial sempre visible (també al mòbil): fet ✓ · actual (vermell) · pendent; «Pas n de N».
 */
export function Header({ steps = [], step, reach = 0, onStep, onHelp }: { steps?: readonly string[]; step?: number; reach?: number; onStep?: (i: number) => void; onHelp: () => void }) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 pb-3 pt-[max(20px,env(safe-area-inset-top))] sm:px-8 lg:px-10 lg:pt-7 short:pt-5 xshort:pb-2 xshort:pt-3">
      <a href="/" className="font-display text-[30px] leading-none text-red sm:text-[40px] xl:text-[48px] short:text-[38px] xshort:text-[30px]">
        El tió de Nadal
      </a>
      <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:gap-6">
        {step !== undefined && steps.length > 0 && (
          <nav aria-label={`Pas ${step + 1} de ${steps.length}`}>
            <ol className="flex items-center">
              {steps.map((s, i) => {
                const done = i < step;
                const now = i === step;
                const can = i <= Math.max(reach, step);
                return (
                  <li key={s} className="flex items-center">
                    {i > 0 && (
                      <span className="mx-1.5 h-[2px] w-6 overflow-hidden rounded-full bg-line sm:w-10" aria-hidden>
                        <span className={`block h-full bg-ink transition-transform duration-300 ease-out ${done || now ? 'translate-x-0' : '-translate-x-full'}`} />
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!can}
                      onClick={() => onStep?.(i)}
                      aria-current={now ? 'step' : undefined}
                      className="group flex h-10 items-center gap-2 rounded-full pr-2 text-[13px] transition-transform duration-100 active:scale-[0.97] disabled:cursor-not-allowed"
                    >
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold tabular-nums transition-colors ${
                          now ? 'bg-red text-white' : done ? 'bg-ink text-white' : 'border-2 border-line text-muted'
                        }`}
                      >
                        {done ? '✓' : i + 1}
                      </span>
                      <span className={`${now ? 'font-semibold text-ink' : done ? 'text-ink group-hover:underline' : 'text-muted'} ${now ? '' : 'hidden sm:inline'}`}>{s}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
        <button type="button" onClick={onHelp} className="ml-auto flex h-10 items-center gap-1 px-1 text-[12px] text-ink hover:text-red">
          Com funciona? <span aria-hidden>↗</span>
        </button>
      </div>
    </header>
  );
}

export const Label = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">
    <span>{children}</span>
    {aside && <span className="text-muted">{aside}</span>}
  </div>
);

/** Full modal: enfosqueix el fons (apple-design §12) i entra amb spring; al mòbil, des de baix. */
export function Sheet({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onPointerDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className={`max-h-[90dvh] w-full overflow-y-auto bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_20px_60px_rgb(0_0_0/0.18)] ${wide ? 'max-w-[880px]' : 'max-w-[480px]'}`}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.01em]">{title}</h2>
              <button type="button" aria-label="Tanca" onClick={onClose} className="-mr-2 -mt-1 grid h-11 w-11 place-items-center text-[22px] text-muted hover:text-ink">
                ×
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function HowTo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const steps = [
    ['El teu tió', 'Tria l’escenari, la manta i el caràcter. Cada aliment que li donis és un cop que haurà de fer qui el rebi.'],
    ['El regal', 'Un títol, un missatge i, si vols, fins a 3 imatges. Pots provar-ho abans d’enviar-ho.'],
    ['Comparteix', "Envia l'enllaç. El regal queda amagat fins que el tió el caga."],
    ['Fes-lo cagar', 'Qui el rebi li dona cops de pal fins que caga el regal… i el pot obrir.'],
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Com funciona?">
      <ol className="flex flex-col gap-4">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="font-display text-[18px] leading-6 text-red">0{i + 1}</span>
            <span>
              <span className="block text-[15px] font-medium">{t}</span>
              <span className="block text-[14px] leading-snug text-muted">{d}</span>
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
