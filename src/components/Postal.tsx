/*
 * La postal, sempre en format vertical 4:5 (el format d'imatge de les xarxes): no canvia mai de proporció.
 *  - El títol va a dalt i creix cap avall; la firma, just a sota.
 *  - El text de detall va a baix i creix cap amunt; el tió (en mirall), just a sobre.
 *  - Totes les mides són relatives a l'amplada (cqw), així es veu igual a qualsevol mida.
 *  - `scale` (l'usuari) fa el títol més gran o més petit; si el contingut no hi cap, el títol s'encongeix sol.
 */
import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { clipIn, clipOut } from '../lib/pixelart';
import { FLAKE_SRC, GARBUIX_SRC, limitLines, MESSAGE_MAX, NAME_MAX, PLACEHOLDER_MESSAGE, PLACEHOLDER_TITLE, TIOS, TITLE_MAX, type Gift } from '../lib/model';

export const POSTAL_RATIO = 4 / 5;

/** Mida automàtica del títol, en % de l'amplada de la postal (cqw). */
export function titleSize(title: string, scale = 1): number {
  const t = title.trim() || PLACEHOLDER_TITLE;
  const len = Math.max(t.length, 6);
  const longest = Math.max(...t.split(/\s+/).map((w) => w.length), 3);
  const byArea = 112 / Math.sqrt(len);
  const byWord = 80 / (0.62 * longest); // 82 % d’amplada útil; la gòtica fa ~0,6 em per lletra
  return Math.max(7, Math.min(26, byArea, byWord)) * scale;
}

export const STITCH_BG = `url("${FLAKE_SRC}")`;

/**
 * Si el contingut no hi cap (la postal té proporció fixa), primer s'encongeix el títol fins a un punt,
 * després el text de detall, i si encara no hi cap, el títol una mica més.
 * Es busca la mida més gran que hi cap de manera contínua (cerca binària), així el títol creix i s'encongeix suau.
 */
const TITLE_SOFT_MIN = 0.6;
const MSG_MIN = 0.5;
const TITLE_MIN = 0.25;

/** Troba el factor més gran de [lo, hi] amb què `ok` es compleix (suposant que `ok(lo)` es compleix). */
function maxFit(lo: number, hi: number, ok: (v: number) => boolean) {
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Ordre d'encongiment compartit amb la imatge per compartir: retorna [títol, text]. */
export function solveFit(fits: (k: number, m: number) => boolean): [number, number] {
  if (fits(1, 1)) return [1, 1];
  if (fits(TITLE_SOFT_MIN, 1)) return [maxFit(TITLE_SOFT_MIN, 1, (k) => fits(k, 1)), 1];
  if (fits(TITLE_SOFT_MIN, MSG_MIN)) return [TITLE_SOFT_MIN, maxFit(MSG_MIN, 1, (m) => fits(TITLE_SOFT_MIN, m))];
  return [maxFit(TITLE_MIN, TITLE_SOFT_MIN, (k) => fits(k, MSG_MIN)), MSG_MIN];
}

/**
 * Mesura de debò: prova mides directament sobre el DOM (títol i text marcats amb data-fit) abans de pintar,
 * i desa el resultat. `sizes` dona la mida base (en cqw) del títol i del text.
 */
function useFit(deps: unknown[], sizes: { title: number; msg: number }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<[number, number]>([1, 1]);
  const [tick, setTick] = useState(0);
  const sizesRef = useRef(sizes);
  sizesRef.current = sizes;
  useLayoutEffect(() => {
    const i = inner.current;
    if (!i) return;
    const tEl = i.querySelector<HTMLElement>('[data-fit="title"]');
    const mEl = i.querySelector<HTMLElement>('[data-fit="msg"]');
    const { title, msg } = sizesRef.current;
    const apply = (k: number, m: number) => {
      if (tEl) tEl.style.fontSize = `${title * k}cqw`;
      if (mEl) mEl.style.fontSize = `${msg * m}cqw`;
    };
    const fits = (k: number, m: number) => {
      apply(k, m);
      return i.scrollHeight <= i.clientHeight + 1;
    };
    const next = solveFit(fits);
    apply(next[0], next[1]);
    setFit((f) => (Math.abs(f[0] - next[0]) < 1e-4 && Math.abs(f[1] - next[1]) < 1e-4 ? f : next));
  }, [...deps, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const ro = new ResizeObserver(() => setTick((t) => t + 1));
    ro.observe(b);
    // Quan acaben de carregar les fonts, les mides canvien: torna a mesurar.
    void document.fonts?.ready.then(() => setTick((t) => t + 1));
    return () => ro.disconnect();
  }, []);
  return { box, inner, k: fit[0], m: fit[1] };
}

/** S'hi ha arribat amb el tabulador (focus voluntari des del teclat). */
let tabbing = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => e.key === 'Tab' && (tabbing = true), true);
  window.addEventListener('pointerdown', () => (tabbing = false), true);
}

/**
 * Text editable directament dins la postal (sense camps a part): es toca i s'escriu.
 * No controlat mentre s'edita (el cursor no salta); només es reescriu si el valor canvia des de fora.
 */
function Editable({
  value,
  onChange,
  placeholder,
  label,
  max,
  multiline = false,
  className = '',
  style,
  'data-fit': dataFit,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  max: number;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  'data-fit'?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value) el.textContent = value;
  }, [value]);
  // El teclat només s'obre si l'usuari toca el text (o hi arriba amb el tabulador): qualsevol altre focus es desfà.
  const intent = useRef(false);
  return (
    <div
      ref={ref}
      role="textbox"
      aria-label={label}
      aria-multiline={multiline}
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      data-fit={dataFit}
      className={`cursor-text whitespace-pre-wrap outline-none transition-[box-shadow] focus:shadow-[0_0_0_1.5px_#FF716C] empty:before:pointer-events-none empty:before:content-[attr(data-placeholder)] ${className}`}
      style={style}
      onPointerDown={() => (intent.current = true)}
      onFocus={(e) => {
        if (!intent.current && !tabbing) e.currentTarget.blur();
      }}
      onBlur={() => (intent.current = false)}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onInput={(e) => {
        const el = e.currentTarget;
        // Si s'esborra tot, el navegador hi deixa un <br>: el traiem perquè l'element quedi buit i torni a sortir el text d'exemple.
        if (!(el.textContent ?? '').replace(/\n/g, '')) el.replaceChildren();
        let v = el.textContent ?? '';
        if (!multiline) v = v.replace(/\n/g, ' ');
        else v = limitLines(v);
        if (v.length > max) v = v.slice(0, max);
        if (v !== el.textContent) {
          el.textContent = v;
          // cursor al final
          const r = document.createRange();
          r.selectNodeContents(el);
          r.collapse(false);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(r);
        }
        onChange(v);
      }}
    />
  );
}

/**
 * El tió en mirall (mira cap a la dreta). Les ZZZ del dormilega no es giren (serien SSS):
 * es retallen del dibuix girat i es tornen a pintar sense girar, al lloc on queden després del mirall.
 */
function MirroredTio({ tio, className = '' }: { tio: (typeof TIOS)[number]; className?: string }) {
  const z = 'zzz' in tio ? tio.zzz : null;
  return (
    <div className={`relative ${className}`}>
      <img src={tio.src} alt="" draggable={false} className="pixelated block h-auto w-full -scale-x-100" style={z ? { clipPath: clipOut(z, tio.w, tio.h) } : undefined} />
      {z && (
        <img
          src={tio.src}
          alt=""
          draggable={false}
          className="pixelated absolute inset-0 h-auto w-full"
          style={{ clipPath: clipIn(z, tio.w, tio.h), transform: `translateX(${((tio.w - 2 * z[0] - z[2]) / tio.w) * 100}%)` }}
        />
      )}
    </div>
  );
}

const Postal = forwardRef<HTMLDivElement, { gift: Gift; className?: string; style?: React.CSSProperties; placeholders?: boolean; onEdit?: (patch: Partial<Gift>) => void; titleMissing?: boolean }>(function Postal({ gift, className = '', style, placeholders = true, onEdit, titleMissing }, ref) {
  const fit = useFit([gift.title, gift.message, gift.from, gift.scale, gift.tio], { title: titleSize(gift.title.trim(), gift.scale), msg: 4.6 });
  const t = TIOS[gift.tio] ?? TIOS[0];
  const title = gift.title.trim();
  const message = gift.message.trim();
  const strip = { backgroundImage: STITCH_BG, backgroundSize: '3.4cqw 3.4cqw', backgroundRepeat: 'repeat-y', backgroundPosition: 'center 1.6cqw' } as const;
  return (
    <div
      ref={(el) => {
        (fit.box as React.MutableRefObject<HTMLDivElement | null>).current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
      }}
      style={style}
      className={`relative aspect-[4/5] overflow-hidden bg-paper [container-type:inline-size] ${className}`}
    >
      {/* Vora de punt de creu (esquerra i dreta, com al disseny) */}
      <div aria-hidden className="pixelated absolute inset-y-0 left-[0.6cqw] w-[4cqw] opacity-90" style={strip} />
      <div aria-hidden className="pixelated absolute inset-y-0 right-[0.6cqw] w-[4cqw] opacity-90" style={strip} />

      <div ref={fit.inner} className="absolute inset-0 flex flex-col overflow-hidden px-[9cqw] py-[9cqw]">
        {/* Dalt: el títol creix cap avall */}
        {onEdit ? (
          <Editable
            value={gift.title}
            onChange={(v) => onEdit({ title: v })}
            placeholder={PLACEHOLDER_TITLE}
            label="Títol de la postal"
            data-fit="title"
            max={TITLE_MAX}
            className={`shrink-0 font-goth leading-[0.8] tracking-[-0.04em] [word-spacing:-0.15em] text-coral [overflow-wrap:anywhere] empty:before:text-coral/35 ${titleMissing ? 'shadow-[0_0_0_1.5px_#FF716C]' : ''}`}
            style={{ fontSize: `${titleSize(title, gift.scale) * fit.k}cqw` }}
          />
        ) : (
          <h2
          data-fit="title"
          className={`shrink-0 font-goth leading-[0.8] tracking-[-0.04em] [word-spacing:-0.15em] [overflow-wrap:anywhere] ${title ? 'text-coral' : 'text-coral/35'}`}
          style={{ fontSize: `${titleSize(title, gift.scale) * fit.k}cqw` }}
        >
          {title || PLACEHOLDER_TITLE}
          </h2>
        )}
        {onEdit ? (
          <div className="mt-[3cqw] flex shrink-0 items-baseline gap-[1cqw] text-[4.4cqw] italic leading-tight text-coral">
            <span aria-hidden>–</span>
            <Editable value={gift.from} onChange={(v) => onEdit({ from: v })} placeholder="El teu nom" label="Qui l’envia" max={NAME_MAX} className="min-w-[20cqw] empty:before:text-coral/40" />
          </div>
        ) : (
          gift.from.trim() && <p className="mt-[3cqw] shrink-0 text-[4.4cqw] italic leading-tight text-coral">– {gift.from.trim()}</p>
        )}

        <div className="min-h-[4cqw] flex-1" />

        {/* Baix: el tió (en mirall, mira cap a la dreta) i el text que creix cap amunt */}
        <div className="flex shrink-0 items-end">
          <MirroredTio tio={t} className="w-[40%]" />
        </div>
        {onEdit ? (
          <Editable
            value={gift.message}
            onChange={(v) => onEdit({ message: v })}
            placeholder={PLACEHOLDER_MESSAGE}
            label="Text de la postal"
            data-fit="msg"
            max={MESSAGE_MAX}
            multiline
            className="mt-[4cqw] shrink-0 italic leading-snug text-ink empty:before:text-ink/35"
            style={{ fontSize: `${4.6 * fit.m}cqw` }}
          />
        ) : (message || placeholders) && (
          <p data-fit="msg" className={`mt-[4cqw] shrink-0 whitespace-pre-wrap italic leading-snug ${message ? 'text-ink' : 'text-ink/35'}`} style={{ fontSize: `${4.6 * fit.m}cqw` }}>{message || PLACEHOLDER_MESSAGE}</p>
        )}
      </div>

      {/* Signatura: logo de Garbuix, petit, a baix a la dreta */}
      <img src={GARBUIX_SRC} alt="Garbuix" draggable={false} className="pointer-events-none absolute bottom-[3.4cqw] right-[9cqw] h-auto w-[15cqw]" />
    </div>
  );
});

export default Postal;
