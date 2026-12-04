/* Peces comunes de la interfície (estil del wireframe: paper, vora de tinta, títols en píxels). */
import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export function Logo() {
  return (
    <a href="/" className="flex items-center gap-3 text-card">
      <svg viewBox="0 0 9 9" width="22" height="22" shapeRendering="crispEdges" aria-hidden>
        <path fill="currentColor" d="M4 0h1v9H4zM0 4h9v1H0zM1 1h1v1H1zM7 1h1v1H7zM1 7h1v1H1zM7 7h1v1H7zM2 2h1v1H2zM6 2h1v1H6zM2 6h1v1H2zM6 6h1v1H6z" />
      </svg>
      <span className="font-pixel text-[26px] leading-none">Tió, tió!</span>
      <span className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-card/60 sm:inline">/ Nadal en píxels</span>
    </a>
  );
}

const STEPS = ['Crea', 'Comparteix', 'Fes-lo cagar'] as const;

export function Header({ step, onStep, onHelp }: { step?: 0 | 1 | 2; onStep?: (i: 0 | 1 | 2) => void; onHelp: () => void }) {
  return (
    <header className="sticky top-0 z-30 bg-[#1F1F1C] pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        {step !== undefined && (
          <nav aria-label="Passos" className="hidden items-center gap-7 font-mono text-[13px] uppercase tracking-[0.06em] md:flex">
            {STEPS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => onStep?.(i as 0 | 1 | 2)}
                aria-current={step === i ? 'step' : undefined}
                className={`flex h-11 items-center gap-2 transition-colors ${step === i ? 'text-mustard' : 'text-card/55 hover:text-card'}`}
              >
                <span>0{i + 1}</span>
                <span>{s}</span>
              </button>
            ))}
          </nav>
        )}
        <button
          type="button"
          onClick={onHelp}
          className="h-10 shrink-0 border border-card/40 px-3 font-mono text-[12px] text-card transition-colors hover:bg-card/10 active:scale-[0.97]"
        >
          Com es juga?
        </button>
      </div>
    </header>
  );
}

export function Panel({ title, className = '', children, aside }: { title?: ReactNode; className?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className={`border-2 border-ink bg-card p-4 sm:p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-pixel text-[22px] leading-tight text-ink">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const Label = ({ children, aside }: { children: ReactNode; aside?: ReactNode }) => (
  <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
    <span>{children}</span>
    {aside}
  </div>
);

/** Full modal: enfosqueix el fons per centrar l'atenció (apple-design §12) i entra amb spring. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6"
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
            className="max-h-[90dvh] w-full max-w-[520px] overflow-y-auto border-2 border-ink bg-card p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 className="font-pixel text-[24px] leading-tight">{title}</h2>
              <button type="button" aria-label="Tanca" onClick={onClose} className="-mr-2 -mt-1 grid h-11 w-11 place-items-center text-[20px] text-muted hover:text-ink">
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
    ['Crea', 'Tria el racó i la manta, i atipa el tió fins que tingui la panxa plena.'],
    ['Amaga-hi una sorpresa', "Un enllaç (unes entrades, un pla…), una imatge i un missatge per a qui tu vulguis."],
    ['Comparteix', "Envia l'enllaç. El regal queda amagat fins al primer cop de pal."],
    ['Fes-lo cagar', 'Qui el rebi li dona uns bons cops de pal… i caga tió!'],
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Com es juga?">
      <ol className="flex flex-col gap-4">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="font-pixel text-[20px] leading-6 text-red">0{i + 1}</span>
            <span>
              <span className="block font-mono text-[14px] font-medium text-ink">{t}</span>
              <span className="block font-mono text-[13px] leading-snug text-muted">{d}</span>
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-10 font-mono text-[11px] uppercase tracking-[0.06em] text-muted sm:flex-row sm:justify-between sm:px-6">
      <span>Fet amb il·lusió, neules i uns quants píxels.</span>
      <span className="normal-case tracking-normal">Una tradició de sempre. Una sorpresa ben teva.</span>
    </footer>
  );
}
