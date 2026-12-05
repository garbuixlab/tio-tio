/*
 * La postal: vora de punt de creu, títol gran a dalt (sempre), signatura, tió + regal i el text secundari.
 * El títol s'ajusta sol a l'amplada (unitats cqw) i `scale` permet fer-lo més gran o més petit.
 */
import { forwardRef } from 'react';
import { FLAKE_SRC, GIFT_SRC, PLACEHOLDER_MESSAGE, PLACEHOLDER_TITLE, TIOS, type Gift } from '../lib/model';

/** Mida automàtica del títol, en % de l'amplada del contingut (cqw). */
export function titleSize(title: string, scale = 1): number {
  const t = title.trim() || PLACEHOLDER_TITLE;
  const len = Math.max(t.length, 6);
  const longest = Math.max(...t.split(/\s+/).map((w) => w.length), 3);
  const byArea = 132 / Math.sqrt(len);
  const byWord = 98 / (0.52 * longest);
  return Math.max(8, Math.min(30, byArea, byWord)) * scale;
}

export const STITCH_BG = `url("${FLAKE_SRC}")`;

const Postal = forwardRef<HTMLDivElement, { gift: Gift; className?: string; placeholders?: boolean }>(function Postal({ gift, className = '', placeholders = true }, ref) {
  const t = TIOS[gift.tio] ?? TIOS[0];
  const title = gift.title.trim();
  const message = gift.message.trim();
  return (
    <div ref={ref} className={`relative bg-paper ${className}`}>
      {/* Vora de punt de creu (esquerra i dreta, com al disseny) */}
      <div aria-hidden className="pixelated absolute inset-y-0 left-0 w-[14px] opacity-90" style={{ backgroundImage: STITCH_BG, backgroundSize: '12px 12px', backgroundRepeat: 'repeat-y', backgroundPosition: 'center 6px' }} />
      <div aria-hidden className="pixelated absolute inset-y-0 right-0 w-[14px] opacity-90" style={{ backgroundImage: STITCH_BG, backgroundSize: '12px 12px', backgroundRepeat: 'repeat-y', backgroundPosition: 'center 6px' }} />

      <div className="flex min-h-[inherit] flex-col px-[30px] pb-7 pt-7 [container-type:inline-size]">
        <h2
          className={`font-goth leading-[0.98] [overflow-wrap:anywhere] ${title ? 'text-coral' : 'text-coral/35'}`}
          style={{ fontSize: `${titleSize(title, gift.scale)}cqw` }}
        >
          {title || PLACEHOLDER_TITLE}
        </h2>
        {gift.from.trim() && <p className="mt-3 text-[15px] italic text-coral">– {gift.from.trim()}</p>}

        <div className="min-h-8 flex-1" />

        <div className="mt-6 flex items-end gap-3">
          <img src={t.src} alt="" className="pixelated h-auto w-[52%]" draggable={false} />
          <img src={GIFT_SRC} alt="" className="pixelated mb-[2px] h-auto w-[16%]" draggable={false} />
        </div>
        {(message || placeholders) && (
          <p className={`mt-4 whitespace-pre-wrap text-[16px] italic leading-snug ${message ? 'text-ink' : 'text-ink/35'}`}>{message || PLACEHOLDER_MESSAGE}</p>
        )}
      </div>
    </div>
  );
});

export default Postal;
