/*
 * La postal, sempre en format vertical 9:16 (a punt per compartir a xarxes/stories): no canvia mai de proporció.
 *  - El títol va a dalt i creix cap avall; la firma, just a sota.
 *  - El text de detall va a baix i creix cap amunt; el tió (en mirall), just a sobre.
 *  - Totes les mides són relatives a l'amplada (cqw), així es veu igual a qualsevol mida.
 *  - `scale` (l'usuari) fa el títol més gran o més petit; si el contingut no hi cap, el títol s'encongeix sol.
 */
import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { clipIn, clipOut } from '../lib/pixelart';
import { FLAKE_SRC, GARBUIX_SRC, limitLines, MESSAGE_MAX, NAME_MAX, PLACEHOLDER_MESSAGE, PLACEHOLDER_TITLE, TIOS, TITLE_MAX, type Gift } from '../lib/model';

export const POSTAL_RATIO = 9 / 16;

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
 */
const TITLE_SOFT_MIN = 0.6;
const MSG_MIN = 0.6;
const TITLE_MIN = 0.3;
const STEP = 0.92;

/** Ordre d'encongiment compartit amb la imatge per compartir. */
export function shrinkStep(k: number, m: number): [number, number] | null {
  if (k > TITLE_SOFT_MIN) return [k * STEP, m];
  if (m > MSG_MIN) return [k, m * STEP];
  if (k > TITLE_MIN) return [k * STEP, m];
  return null;
}

function useFit(deps: unknown[]) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<[number, number]>([1, 1]);
  useLayoutEffect(() => {
    setFit([1, 1]);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const i = inner.current;
    if (!i || i.scrollHeight <= i.clientHeight + 1) return;
    const next = shrinkStep(fit[0], fit[1]);
    if (next) setFit(next);
  });
  useLayoutEffect(() => {
    const b = box.current;
    if (!b) return;
    const ro = new ResizeObserver(() => setFit([1, 1]));
    ro.observe(b);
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
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  max: number;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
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

const Postal = forwardRef<HTMLDivElement, { gift: Gift; className?: string; placeholders?: boolean; onEdit?: (patch: Partial<Gift>) => void; titleMissing?: boolean }>(function Postal({ gift, className = '', placeholders = true, onEdit, titleMissing }, ref) {
  const fit = useFit([gift.title, gift.message, gift.from, gift.scale, gift.tio]);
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
      className={`relative aspect-[9/16] overflow-hidden bg-paper [container-type:inline-size] ${className}`}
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
            max={TITLE_MAX}
            className={`shrink-0 font-goth leading-[0.8] tracking-[-0.04em] text-coral [overflow-wrap:anywhere] empty:before:text-coral/35 ${titleMissing ? 'shadow-[0_0_0_1.5px_#FF716C]' : ''}`}
            style={{ fontSize: `${titleSize(title, gift.scale) * fit.k}cqw` }}
          />
        ) : (
          <h2
          className={`shrink-0 font-goth leading-[0.8] tracking-[-0.04em] [overflow-wrap:anywhere] ${title ? 'text-coral' : 'text-coral/35'}`}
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
          <MirroredTio tio={t} className="w-[50%]" />
        </div>
        {onEdit ? (
          <Editable
            value={gift.message}
            onChange={(v) => onEdit({ message: v })}
            placeholder={PLACEHOLDER_MESSAGE}
            label="Text de la postal"
            max={MESSAGE_MAX}
            multiline
            className="mt-[4cqw] shrink-0 italic leading-snug text-ink empty:before:text-ink/35"
            style={{ fontSize: `${4.6 * fit.m}cqw` }}
          />
        ) : (message || placeholders) && (
          <p className={`mt-[4cqw] shrink-0 whitespace-pre-wrap italic leading-snug ${message ? 'text-ink' : 'text-ink/35'}`} style={{ fontSize: `${4.6 * fit.m}cqw` }}>{message || PLACEHOLDER_MESSAGE}</p>
        )}
      </div>

      {/* Signatura: logo de Garbuix, petit, a baix a la dreta */}
      <img src={GARBUIX_SRC} alt="Garbuix" draggable={false} className="pointer-events-none absolute bottom-[3.4cqw] right-[9cqw] h-auto w-[15cqw]" />
    </div>
  );
});

export default Postal;
