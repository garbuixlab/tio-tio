/*
 * Experiència de qui rep el tió, reutilitzable: la pàgina /t i el simulador de l'editor fan servir el mateix.
 *  - RecipientStage: el tió amb cops (tants com aliments; l'actiu s'ha d'encertar), el regal que cau i «Toca el regal!».
 *  - GiftPaper: el regal obert (esbós): capsa oberta i paper amb el missatge, les imatges, el codi i l'enllaç.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { happiness, hitsFor, type Food, type SharedTio } from '../lib/model';
import Scene, { type Drop } from '../pixel/Scene';
import { Pix } from '../pixel/Pix';
import { CAPSA } from '../pixel/sprites';

const ATE: Record<Food, string> = { mandarina: 'mandarines', torro: 'torró', cava: 'cava', llet: 'llet calenta', neules: 'neules' };
const SAYS = ['Ai!', 'Més fort!', 'Uf!', 'Ja ve, ja ve…', 'Gairebé!', 'Una mica més!', 'Ai, ai!', 'Quasi!', 'Ja quasi hi som!'];
const MISS = ['Ha! No m’has tocat!', 'Per poc!', 'Aquí no sóc!', 'Fallat!'];

/** Escena del receptor. `resetKey` reinicia (simulador). */
export function RecipientStage({ tio, onOpenGift, resetKey = 0, className = '' }: { tio: SharedTio; onOpenGift: () => void; resetKey?: number; className?: string }) {
  const reduce = useReducedMotion();
  const need = hitsFor(tio.ate.length);
  const [hits, setHits] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [miss, setMiss] = useState<string | null>(null);
  const done = hits >= need;

  useEffect(() => {
    setHits(0);
    setDrops([]);
    setMiss(null);
  }, [resetKey, need, tio.mode]);

  const menu = [...new Set(tio.ate)].map((f) => ATE[f]);
  const intro = menu.length === 0 ? 'Tinc la panxa plena…' : menu.length === 1 ? `M’han donat ${menu[0]}…` : `M’han donat ${menu[0]}, ${menu[1]}${menu.length > 2 ? ' i més' : ''}…`;
  const says = done ? 'He cagat un regal! Toca’l.' : miss ?? (hits === 0 ? intro : hits === need - 1 ? 'Caga tió!' : SAYS[(hits - 1) % SAYS.length]);

  const hit = (onTio: boolean) => {
    if (done) return;
    if (!onTio) {
      setMiss(MISS[Math.floor(Math.random() * MISS.length)]);
      return;
    }
    setMiss(null);
    const n = hits + 1;
    setHits(n);
    const last = n >= need;
    navigator.vibrate?.(last ? [40, 50, 40, 50, 160] : 15);
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'caca', 'regalet'];
    const d: Drop = last ? { id: Date.now(), kind: 'regal', to: 52 } : { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 48 + Math.random() * 12 };
    setDrops((ds) => [...ds, d]);
    if (!last) window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1500);
  };

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="relative min-h-0 flex-1">
        <Scene look={tio} hitKey={hits} drops={drops} onHit={done ? undefined : hit} onGift={onOpenGift} label={says} happy={happiness(tio.ate.length)} />
      </div>
      <div className="flex items-center justify-between gap-3 pt-3">
        <motion.p key={says} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="font-pixel text-[15px] sm:text-[17px]" aria-live="polite">
          {says}
        </motion.p>
        <span className="flex shrink-0 items-center gap-2" aria-label={`${Math.min(hits, need)} de ${need} cops`}>
          <span className="flex gap-1">
            {Array.from({ length: need }, (_, i) => (
              <span key={i} className={`h-2.5 w-2.5 ${i < hits ? 'bg-red' : 'border border-ink/40'}`} />
            ))}
          </span>
          <span className="font-pixel text-[13px] tabular-nums text-muted">
            {Math.min(hits, need)}/{need}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Cantonades esglaonades (1 unitat de píxel): botons i rotllo del paper. */
const notch = (u: string) =>
  `polygon(0 ${u},${u} ${u},${u} 0,calc(100% - ${u}) 0,calc(100% - ${u}) ${u},100% ${u},100% calc(100% - ${u}),calc(100% - ${u}) calc(100% - ${u}),calc(100% - ${u}) 100%,${u} 100%,${u} calc(100% - ${u}),0 calc(100% - ${u}))`;

/** Botó vermell en pixel art (esbós): majúscules, cantonades esglaonades. */
function PixelButton({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) {
  const cls =
    'inline-grid min-h-[calc(var(--u)*7)] place-items-center bg-red px-[calc(var(--u)*3)] font-pixel text-[calc(var(--u)*2.6)] uppercase leading-none text-white transition-transform duration-100 active:scale-[0.97]';
  const style = { clipPath: notch('var(--u)') };
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

/**
 * El regal obert (esbós): capsa oberta i paper amb vora gruixuda i el rotllo a baix.
 * Mides en `--u` (un píxel de l'esbós), que el contenidor defineix. El paper surt de la capsa amb un spring.
 */
export function GiftPaper({ gift }: { gift: SharedTio['gift'] }) {
  const reduce = useReducedMotion();
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const g = gift;
  return (
    <div className="flex flex-col items-center justify-center gap-[calc(var(--u)*4)] sm:flex-row sm:items-end">
      <motion.svg
        viewBox={`0 0 ${CAPSA[0].length} ${CAPSA.length}`}
        shapeRendering="crispEdges"
        className="w-[calc(var(--u)*27)] shrink-0 sm:mb-[calc(var(--u)*13)]"
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', bounce: 0.35, duration: 0.5 }}
        aria-hidden
      >
        <Pix sprite={CAPSA} color="#111111" />
      </motion.svg>
      <motion.article
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: -40, y: 30, scale: 0.9 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.2, duration: 0.6, delay: reduce ? 0 : 0.18 }}
        style={{ originX: 0, originY: 1 }}
        className="relative w-[min(calc(var(--u)*44),100%)]"
      >
        <div className="flex min-h-[calc(var(--u)*56)] flex-col items-center justify-center border-[length:var(--u)] border-ink bg-white px-[calc(var(--u)*4)] pb-[calc(var(--u)*7)] pt-[calc(var(--u)*7)] text-center">
          <h2 className="font-pixel text-[calc(var(--u)*3)] uppercase leading-[1.25] text-red">Bon Nadal! Gaudeix del teu regal</h2>
          {g.message && <p className="mt-[calc(var(--u)*2.5)] whitespace-pre-wrap font-pixel text-[calc(var(--u)*2.4)] leading-[1.3]">{g.message}</p>}
          {g.images.length > 0 && (
            <div className={`mt-[calc(var(--u)*3)] grid w-full gap-[calc(var(--u)*1.5)] ${g.images.length > 1 ? 'grid-cols-2' : ''}`}>
              {g.images.map((src, i) => (
                <img key={i} src={src} alt={`Imatge ${i + 1} de la sorpresa`} referrerPolicy="no-referrer" className={`w-full border-[length:calc(var(--u)*0.6)] border-ink object-cover ${g.images.length === 3 && i === 0 ? 'col-span-2 aspect-[16/9]' : 'aspect-square'} ${g.images.length === 1 ? '!aspect-auto max-h-[34dvh] object-contain' : ''}`} />
              ))}
            </div>
          )}
          <div className="mt-[calc(var(--u)*4)] flex w-full flex-col items-center gap-[calc(var(--u)*1.5)]">
            {g.code &&
              (showCode ? (
                <>
                  <motion.span
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', bounce: 0.3, duration: 0.35 }}
                    className="w-full break-all border-[length:calc(var(--u)*0.6)] border-dashed border-ink px-3 py-[calc(var(--u)*1.5)] font-pixel text-[calc(var(--u)*3)] tracking-[0.06em]"
                  >
                    {g.code}
                  </motion.span>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(g.code!).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 1600)))}
                    className="h-10 font-pixel text-[calc(var(--u)*2.2)] text-muted hover:text-ink"
                  >
                    {copied ? 'Copiat ✓' : 'Copia el codi'}
                  </button>
                </>
              ) : (
                <PixelButton onClick={() => setShowCode(true)}>Mostra el codi</PixelButton>
              ))}
            {g.url &&
              (g.code ? (
                <a href={g.url} target="_blank" rel="noopener noreferrer" className="h-10 font-pixel text-[calc(var(--u)*2.3)] uppercase text-ink underline underline-offset-4 hover:text-red">
                  Obre el regal ↗
                </a>
              ) : (
                <PixelButton href={g.url}>Obre el regal ↗</PixelButton>
              ))}
          </div>
        </div>
        {/* Rotllo de baix: sobresurt per l'esquerra, cantonades esglaonades i el plec negre a la dreta */}
        <div className="relative -mt-[var(--u)] ml-[calc(var(--u)*-3)] h-[calc(var(--u)*7)] bg-ink" style={{ clipPath: notch('var(--u)') }}>
          <div className="absolute inset-[var(--u)] right-[calc(var(--u)*5)] bg-white" style={{ clipPath: notch('var(--u)') }} />
          <div className="absolute bottom-[var(--u)] right-[var(--u)] top-[var(--u)] w-[calc(var(--u)*3)] bg-white" />
          <div className="absolute bottom-[calc(var(--u)*1)] right-[calc(var(--u)*1)] h-[calc(var(--u)*3)] w-[calc(var(--u)*3)] bg-ink" style={{ clipPath: 'polygon(0 0,100% 0,100% 100%,33% 100%,33% 66%,0 66%)' }} />
        </div>
      </motion.article>
    </div>
  );
}
