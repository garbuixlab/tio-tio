/* Configura el regal: títol, text, qui l'envia, quants cops i quin tió. */
import { useEffect, useRef, useState } from 'react';
import { BackButton, Count, Flake, PixelButton } from '../components/ui';
import Postal from '../components/Postal';
import DesktopNav from '../components/DesktopNav';
import { backTo, navigate } from '../lib/router';
import { limitLines, MESSAGE_LINES, clamp, HITS_MAX, HITS_MIN, MESSAGE_MAX, NAME_MAX, PLACEHOLDER_MESSAGE, TIOS, TITLE_MAX, type Gift } from '../lib/model';

const box = 'w-full bg-paper px-4 py-3 outline-none transition-shadow focus:shadow-[inset_0_0_0_2px_#FF716C]';

function Label({ children, htmlFor, hint }: { children: React.ReactNode; htmlFor?: string; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline gap-2">
      <span className="font-goth text-[24px] leading-none text-coral">{children}</span>
      {hint && <span className="text-[14px] text-muted">{hint}</span>}
    </label>
  );
}

/** Botó +/− en píxels, mantenint-lo premut repeteix. */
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
      style={{ clipPath: 'polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))' }}
      className="grid h-14 w-14 shrink-0 touch-none place-items-center bg-coral font-pixel text-[30px] lg:h-11 lg:w-11 lg:text-[24px] font-semibold leading-none text-white active:scale-95 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** Carrusel horitzontal amb scroll-snap: el tió centrat és el triat. */
function TioPicker({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const first = useRef(true);

  // Centra el triat en entrar (sense animació) i quan es toca un tió.
  const scrollTo = (i: number, smooth: boolean) => {
    const el = items.current[i];
    const sc = ref.current;
    if (!el || !sc) return;
    sc.scrollTo({ left: el.offsetLeft - (sc.clientWidth - el.clientWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
  };
  useEffect(() => {
    if (first.current) {
      first.current = false;
      scrollTo(value, false);
    }
  }, [value]);

  // En fer scroll, el més proper al centre passa a ser el triat.
  useEffect(() => {
    const sc = ref.current;
    if (!sc) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = sc.scrollLeft + sc.clientWidth / 2;
        let best = 0;
        let bd = Infinity;
        items.current.forEach((el, i) => {
          if (!el) return;
          const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - mid);
          if (d < bd) (bd = d), (best = i);
        });
        onChange(best);
      });
    };
    sc.addEventListener('scroll', on, { passive: true });
    return () => {
      sc.removeEventListener('scroll', on);
      cancelAnimationFrame(raf);
    };
  }, [onChange]);

  return (
    <div>
      <div
        ref={ref}
        role="radiogroup"
        aria-label="Tria el teu tió"
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc(50%-min(32vw,150px))] py-2"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const n = clamp(value + (e.key === 'ArrowRight' ? 1 : -1), 0, TIOS.length - 1);
            scrollTo(n, true);
            items.current[n]?.focus({ preventScroll: true });
          }
        }}
      >
        {TIOS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => (items.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={i === value}
            aria-label={t.label}
            tabIndex={i === value ? 0 : -1}
            onClick={() => scrollTo(i, true)}
            className={`w-[64vw] max-w-[300px] shrink-0 snap-center transition-[opacity,transform] duration-300 ${i === value ? 'scale-100 opacity-100' : 'scale-[0.82] opacity-45'}`}
          >
            <img src={t.src} alt="" draggable={false} className="pixelated pointer-events-none h-auto w-full" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-center gap-2" aria-hidden>
        {TIOS.map((t, i) => (
          <span key={t.id} className={`h-2 w-2 ${i === value ? 'bg-coral' : 'bg-coral/25'}`} />
        ))}
      </div>
      <p className="mt-2 text-center text-[15px] italic text-coral">{TIOS[value].label}</p>
    </div>
  );
}

/** Escriptori: tots els tions a la vista; un clic tria (amb ratolí no cal carrusel). */
function TioGrid({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <div>
      <div role="radiogroup" aria-label="Tria el teu tió" className="grid grid-cols-4 gap-2">
        {TIOS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={i === value}
            aria-label={t.label}
            onClick={() => onChange(i)}
            style={{ clipPath: 'polygon(0 4px,4px 4px,4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px))' }}
            className={`grid aspect-square place-items-center p-2 transition-[background-color,transform] duration-100 active:scale-[0.96] ${i === value ? 'bg-coral-soft shadow-[inset_0_0_0_2px_#FF716C]' : 'bg-paper hover:bg-coral-soft/60'}`}
          >
            <img src={t.src} alt="" draggable={false} className="pixelated pointer-events-none h-auto w-full" />
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-[15px] italic text-coral">{TIOS[value].label}</p>
    </div>
  );
}

export default function Configure({ gift, update }: { gift: Gift; update: (p: Partial<Gift>) => void }) {
  const [tried, setTried] = useState(false);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const missing = !gift.title.trim();
  // Els intervals del botó mantingut necessiten el valor més recent.
  const hitsRef = useRef(gift.hits);
  hitsRef.current = gift.hits;
  const stepLive = (d: number) => () => {
    hitsRef.current = clamp(hitsRef.current + d, HITS_MIN, HITS_MAX);
    update({ hits: hitsRef.current });
  };

  const go = () => {
    if (missing) {
      setTried(true);
      titleRef.current?.focus();
      return;
    }
    navigate('/postal');
  };

  // Drecera d'escriptori: ⌘/Ctrl + Enter passa a «Revisa i envia».
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const k = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && (e.preventDefault(), goRef.current());
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return (
    <>
    <DesktopNav step={1} canNext={!missing} onNext={go} />
    <main className="mx-auto max-w-[480px] px-5 pb-[calc(110px+env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] lg:grid lg:h-[calc(100dvh-72px)] lg:max-w-none lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-20 lg:overflow-hidden lg:px-14 lg:pb-8 lg:pt-6">
      <div className="lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
      <div className="-ml-3 h-11 lg:hidden">
        <BackButton onClick={() => backTo('/')} />
      </div>
      <h1 className="font-goth text-[clamp(36px,11.6vw,54px)] leading-[0.8] tracking-[-0.04em] text-coral lg:sr-only">Configura el regal</h1>
      <p className="mt-2 text-[17px] italic leading-snug text-ink lg:mt-0 lg:text-[15px] lg:text-ink/70 [@media(min-width:1024px)_and_(max-height:800px)]:hidden">Digues com ha de ser el val que veurà la persona a qui envies el regal.</p>

      <div className="mt-7 space-y-6 lg:-mr-3 lg:mt-4 lg:min-h-0 lg:flex-initial lg:space-y-4 lg:overflow-y-auto lg:pr-3 [@media(min-width:1024px)_and_(max-height:800px)]:mt-0 [@media(min-width:1024px)_and_(max-height:800px)]:space-y-3">
        <div>
          <Label htmlFor="title">Títol</Label>
          <textarea
            id="title"
            ref={titleRef}
            rows={2}
            maxLength={TITLE_MAX}
            value={gift.title}
            onChange={(e) => update({ title: e.target.value.replace(/\n/g, ' ') })}
            placeholder="Escriu aquí el teu títol pel val de regal"
            aria-invalid={tried && missing}
            aria-describedby="title-err"
            className={`${box} resize-none font-goth text-[30px] leading-[0.85] tracking-[-0.04em] text-coral placeholder:text-coral-ghost ${tried && missing ? 'shadow-[inset_0_0_0_2px_#FF716C]' : ''}`}
          />
          <div className="mt-1 flex justify-between text-[13px]">
            <span id="title-err" className="italic text-coral">
              {tried && missing ? 'El regal necessita un títol.' : ''}
            </span>
            <Count n={gift.title.length} max={TITLE_MAX} />
          </div>
        </div>

        <div>
          <Label htmlFor="msg">Hi vols afegir més detall?</Label>
          <textarea
            id="msg"
            rows={3}
            maxLength={MESSAGE_MAX}
            value={gift.message}
            onChange={(e) => update({ message: limitLines(e.target.value) })}
            placeholder={PLACEHOLDER_MESSAGE}
            className={`${box} resize-none text-[16px] italic leading-snug placeholder:text-ink/35 lg:h-[72px]`}
          />
          <div className="mt-1 flex justify-between text-[13px]">
            <span className="italic text-muted">{gift.message.split('\n').length >= MESSAGE_LINES ? `Màxim ${MESSAGE_LINES} línies` : ''}</span>
            <Count n={gift.message.length} max={MESSAGE_MAX} />
          </div>
        </div>

        <div className="space-y-6 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
        <div>
          <Label htmlFor="from">Qui l’envia?</Label>
          <input
            id="from"
            maxLength={NAME_MAX}
            autoComplete="name"
            value={gift.from}
            onChange={(e) => update({ from: e.target.value })}
            placeholder="El teu nom"
            className={`${box} h-12 text-[16px] italic placeholder:text-ink/35`}
          />
          <div className="mt-1 flex justify-end text-[13px]">
            <Count n={gift.from.length} max={NAME_MAX} />
          </div>
        </div>

        <div>
          <Label>
            <span className="lg:hidden">Quants cops ha de picar el tió?</span>
            <span className="hidden lg:inline">Quants cops?</span>
          </Label>
          <div className="flex items-center justify-between bg-paper px-4 py-5 lg:h-12 lg:px-1 lg:py-0">
            <StepButton label="Un cop menys" onStep={stepLive(-1)} disabled={gift.hits <= HITS_MIN}>
              −
            </StepButton>
            <output aria-live="polite" aria-label={`${gift.hits} cops`} className="font-pixel text-[64px] font-semibold tabular-nums leading-none text-coral lg:text-[36px]">
              {gift.hits}
            </output>
            <StepButton label="Un cop més" onStep={stepLive(1)} disabled={gift.hits >= HITS_MAX}>
              +
            </StepButton>
          </div>
        </div>
        </div>

        <div>
          <p className="flex items-center justify-center gap-3 font-goth text-[28px] leading-[0.8] tracking-[-0.04em] text-coral lg:justify-start lg:text-[24px]">
            <Flake className="h-7 w-7 lg:h-5 lg:w-5" />
            Tria el teu tió
            <Flake className="h-7 w-7 lg:h-5 lg:w-5" />
          </p>
          <div className="mt-6 lg:hidden">
            <TioPicker value={gift.tio} onChange={(i) => i !== gift.tio && update({ tio: i })} />
          </div>
          <div className="mt-5 hidden lg:block [@media(min-width:1024px)_and_(max-height:760px)]:mt-3">
            <TioGrid value={gift.tio} onChange={(i) => update({ tio: i })} />
          </div>
        </div>
      </div>

      {/* Botó fix a baix (polze) */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-cream via-cream to-cream/0 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-6 lg:static lg:shrink-0 lg:bg-none lg:px-0 lg:pb-0 lg:pt-4 [@media(min-width:1024px)_and_(max-height:760px)]:pt-2">
        <div className="mx-auto max-w-[440px] lg:max-w-none">
          <PixelButton onClick={go}>Comparteix</PixelButton>
        </div>
      </div>
      </div>

      {/* Escriptori: la postal en directe, fixa mentre omples el formulari */}
      <aside className="hidden lg:flex lg:min-h-0 lg:flex-col lg:items-end" aria-label="Vista prèvia de la postal">
        <div>
          <p className="mb-3 flex items-center justify-center gap-3 font-goth text-[24px] leading-none text-coral">
            <Flake className="h-5 w-5" />
            Així es veurà
            <Flake className="h-5 w-5" />
          </p>
          <Postal gift={gift} className="h-[calc(100dvh-176px)] w-[calc((100dvh-176px)*0.5625)] shadow-[0_24px_60px_-30px_rgb(43_32_30/0.35)]" />
        </div>
      </aside>
    </main>
    </>
  );
}
