/*
 * Editor en dues fases (seqüencial):
 *   01 El teu tió — escenari, manta, caràcter (tranquil/actiu) i menjar (= cops que caldran; també la felicitat).
 *   02 El regal   — enllaç, imatges i missatge, amb un simulador del que veurà qui el rebi.
 * Escriptori: tot a la vista (sense scroll de pàgina); el tauler de la dreta es desplaça per dins i el botó queda fix a baix.
 */
import { useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEditor } from '../lib/editor';
import { linkFor, safeUrl } from '../lib/link';
import { shrinkImage } from '../lib/image';
import { FOOD_MAX, FOODS, HAPPY_LABEL, IMAGES_MAX, MANTES, MESSAGE_MAX, SCENES, happiness, hitsFor, type Food, type Mode, type Scene as SceneId, type SharedTio } from '../lib/model';
import Scene from '../pixel/Scene';
import { Pix } from '../pixel/Pix';
import { CAVA, LLET, MANDARINA, NEULES, TORRO, type Sprite } from '../pixel/sprites';
import { PATTERNS } from '../pixel/tio';
import homeSvg from 'pixelarticons/svg/home.svg?raw';
import treeSvg from 'pixelarticons/svg/tree-pine.svg?raw';
import snowSvg from 'pixelarticons/svg/snowflake.svg?raw';
import moonSvg from 'pixelarticons/svg/moon.svg?raw';
import plusSvg from 'pixelarticons/svg/plus.svg?raw';
import minusSvg from 'pixelarticons/svg/minus.svg?raw';
import { Header, HowTo, Label, Sheet } from '../components/ui';
import { GiftPaper, RecipientStage } from './Recipient';

const STEPS = ['El teu tió', 'El regal'] as const;
const SCENE_LABEL: Record<SceneId, string> = { casa: 'Casa', bosc: 'Bosc', neu: 'Neu', nit: 'Nit' };
const FOOD: Record<Food, { label: string; sprite: Sprite; says: string }> = {
  mandarina: { label: 'Mandarina', sprite: MANDARINA, says: 'Nyam! Una mandarina!' },
  torro: { label: 'Torró', sprite: TORRO, says: 'Torró! El meu preferit!' },
  cava: { label: 'Cava', sprite: CAVA, says: 'Una mica de cava… hic!' },
  llet: { label: 'Llet calenta', sprite: LLET, says: 'Llet calenta, que bé!' },
  neules: { label: 'Neules', sprite: NEULES, says: 'Neules! Que cruixents!' },
};
const MODE_INFO: Record<Mode, { label: string; sub: string }> = {
  tranquil: { label: 'Tranquil', sub: 'Es queda quiet. Cada cop compta.' },
  actiu: { label: 'Actiu', sub: 'Es mou i s’escapa. Cal encertar-lo.' },
};

/* ------------------------------ Peces petites ------------------------------ */

/** Icones d'escenari (pixelarticons, graella 24×24). */
const SCENE_ICON: Record<SceneId, string> = { casa: homeSvg, bosc: treeSvg, neu: snowSvg, nit: moonSvg };
const PxIcon = ({ svg, className = '' }: { svg: string; className?: string }) => (
  <span className={`block [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} aria-hidden />
);

/**
 * Mostra quadrada de cada estampat de manta (16×16 píxels, net i llegible):
 * ratlles = línies, punts = punts, escocès = bandes que es creuen, quadres = quadres.
 */
const r = (x: number, y: number, w: number, h: number, o = 1) => <rect key={`${x}-${y}-${w}-${h}-${o}`} x={x} y={y} width={w} height={h} fill="#111111" fillOpacity={o} />;
const SWATCH: Record<keyof typeof PATTERNS, JSX.Element[]> = {
  diagonals: [0, 1, 2, 3, 4].flatMap((i) => Array.from({ length: 16 }, (_, k) => r(k, (((i * 4 - k) % 20) + 20) % 20 - 2, 1, 2))),
  punts: [1, 5, 9, 13].flatMap((y, j) => [1, 5, 9, 13].map((x) => r(x + (j % 2) * 2 - 1, y, 2, 2))),
  escoces: [r(2, 0, 4, 16, 0.35), r(0, 2, 16, 4, 0.35), r(10, 0, 4, 16, 0.35), r(0, 10, 16, 4, 0.35), r(8, 0, 1, 16), r(0, 8, 16, 1)],
  quadres: [0, 4, 8, 12].flatMap((y, j) => [0, 4, 8, 12].filter((_, i) => (i + j) % 2 === 0).map((x) => r(x, y, 4, 4))),
};
const MantaSwatch = ({ manta }: { manta: keyof typeof PATTERNS }) => (
  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="block h-full w-full bg-white" aria-hidden>
    {SWATCH[manta]}
  </svg>
);

/** Opció seleccionable amb vora interna (no es retalla). */
function Choice({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-11 items-center gap-2.5 rounded-[12px] border-2 p-1 pr-2.5 text-left text-[13px] transition-[transform,border-color,background-color] duration-100 active:scale-[0.97] short:h-9 ${on ? 'border-ink bg-white font-medium' : 'border-transparent bg-soft hover:border-line'}`}
    >
      <span className="aspect-square h-full shrink-0 overflow-hidden rounded-[8px] border border-black/10">{children}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {on && <span className="text-pine" aria-hidden>✓</span>}
    </button>
  );
}

/** Secció numerada del tauler. */
function Section({ n, title, hint, children }: { n: number; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-4 short:pt-3">
      <div className="mb-2.5 flex items-baseline gap-2.5 short:mb-2">
        <span className="text-[13px] font-semibold tabular-nums text-red">{n}</span>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {hint && <span className="ml-auto text-[12px] text-muted">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/** Aliment que vola de la targeta a la boca del tió (apple-design §7–8). */
interface Flight {
  id: number;
  food: Food;
  from: { x: number; y: number };
  to: { x: number; y: number };
}
function FoodFlight({ f, onArrive }: { f: Flight; onArrive: () => void }) {
  const sp = FOOD[f.food].sprite;
  const top = Math.min(f.from.y, f.to.y) - 90;
  return (
    <motion.svg
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className="pointer-events-none fixed left-0 top-0 z-40 h-10 w-10"
      initial={{ x: f.from.x - 20, y: f.from.y - 20, scale: 1, opacity: 1 }}
      animate={{ x: [f.from.x - 20, (f.from.x + f.to.x) / 2 - 20, f.to.x - 20], y: [f.from.y - 20, top, f.to.y - 20], scale: [1, 1.15, 0.45], opacity: [1, 1, 0.9] }}
      transition={{ duration: 0.6, ease: [0.3, 0, 0.2, 1], times: [0, 0.45, 1] }}
      onAnimationComplete={onArrive}
      aria-hidden
    >
      <Pix sprite={sp} x={(14 - sp[0].length) / 2} y={(14 - sp.length) / 2} />
    </motion.svg>
  );
}

/** Indicador de felicitat: 4 cors en píxels. */
function Hearts({ level }: { level: number }) {
  return (
    <span className="flex gap-1" aria-label={`Felicitat ${level} de 4`}>
      {[1, 2, 3, 4].map((i) => (
        <motion.svg key={i} viewBox="0 0 7 6" className="h-3.5 w-4" shapeRendering="crispEdges" initial={false} animate={{ scale: i <= level ? 1 : 0.85, opacity: i <= level ? 1 : 0.25 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.35 }} aria-hidden>
          <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" fill={i <= level ? '#FF2A1F' : '#111111'} />
        </motion.svg>
      ))}
    </span>
  );
}

/* ---------------------------------- Editor ---------------------------------- */

export default function Editor() {
  const { s, dispatch } = useEditor();
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<0 | 1>(0);
  const [help, setHelp] = useState(false);
  const [share, setShare] = useState(false);
  const [says, setSays] = useState('Avui em portaré bé!');
  const [hitKey, setHitKey] = useState(0);
  const [chewing, setChewing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [simKey, setSimKey] = useState(0);
  const [simOpen, setSimOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const mouthRef = useRef<HTMLSpanElement>(null);

  const n = s.ate.length;
  const hits = hitsFor(n);
  const happy = happiness(n);
  const full = n >= FOOD_MAX;
  const look = { scene: s.scene, manta: s.manta, mode: s.mode };
  const url = safeUrl(s.url);
  const urlError = s.url.trim() !== '' && !url;
  const hasGift = !!(url || s.images.length || s.message.trim());
  const ready = n > 0 && hasGift && !urlError;

  const draft: SharedTio = { ...look, ate: s.ate, gift: { url, images: s.images, message: s.message.trim() } };
  const link = useMemo(() => (ready ? linkFor(draft) : ''), [ready, JSON.stringify(draft)]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (p: 0 | 1) => {
    if (p === phase) return;
    setPhase(p);
    setSimOpen(false);
    setSimKey((k) => k + 1);
  };

  /* Fase 1: menjar */
  const count = (f: Food) => s.ate.filter((x) => x === f).length;
  const chew = () => {
    setChewing(true);
    window.setTimeout(() => setChewing(false), 900);
  };
  const feed = (f: Food, from: DOMRect) => {
    if (full) return setSays('Ja no hi cap res més!');
    dispatch({ type: 'feed', food: f });
    const next = n + 1;
    setSays(next === FOOD_MAX ? 'Panxa plena! No hi cap res més.' : FOOD[f].says);
    navigator.vibrate?.(10);
    const m = mouthRef.current?.getBoundingClientRect();
    if (reduce || !m) return chew();
    setFlights((fl) => [...fl, { id: Date.now() + Math.random(), food: f, from: { x: from.left + from.width / 2, y: from.top + from.height / 2 }, to: { x: m.left, y: m.top } }]);
  };
  const unfeedFood = (f: Food) => {
    dispatch({ type: 'unfeedFood', food: f });
    setSays(`D’acord, sense ${FOOD[f].label.toLowerCase()}.`);
  };
  const undo = () => {
    if (!n) return;
    dispatch({ type: 'unfeed' });
    setSays('D’acord, això no.');
  };
  // A la fase 1, picar és una prova: el tió reacciona (l'actiu s'ha d'encertar).
  const tryHit = (onTio: boolean) => {
    if (!onTio) return setSays('Ha! No m’has tocat!');
    setHitKey((k) => k + 1);
    navigator.vibrate?.(12);
    setSays(n ? 'Ei! Espera que arribi a qui tu vulguis!' : 'Ei! Primer dona’m menjar!');
  };

  /* Fase 2: imatges */
  const upload = async (files?: FileList | null) => {
    if (!files?.length) return;
    setImgError('');
    for (const file of [...files].slice(0, IMAGES_MAX - s.images.length)) {
      try {
        dispatch({ type: 'addImage', src: await shrinkImage(file) });
      } catch (e) {
        setImgError(e instanceof Error ? e.message : 'No s’ha pogut llegir la imatge.');
      }
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    upload(e.dataTransfer.files);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* el camp de text permet copiar-lo a mà */
    }
  };

  const input = 'h-11 w-full rounded-[10px] border border-line bg-white px-3 font-mono text-[12px] outline-none transition-colors placeholder:text-muted focus:border-ink';
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.18, ease: 'easeOut' } } as const;

  /* ------------------------------- Fase 1 ------------------------------- */
  const phaseTio = (
    <>
      {/* Escena en directe */}
      <motion.section {...fade} className="order-1 flex flex-col rounded-[20px] border border-line p-3 sm:p-4 lg:order-2 lg:min-h-0 lg:p-5" aria-label="El teu tió">
        <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1">
          <Scene look={look} mood={chewing ? 'chew' : 'idle'} hitKey={hitKey} onHit={tryHit} label={says} mouthRef={mouthRef} happy={happy} />
        </div>
        <div className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3">
          <motion.p key={says} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="font-pixel text-[15px] sm:text-[17px]" aria-live="polite">
            {says}
          </motion.p>
          <span className="flex items-center gap-2 text-[12px] text-muted">
            <Hearts level={happy} /> {HAPPY_LABEL[happy]}
          </span>
        </div>
      </motion.section>

      {/* Tauler */}
      <aside className="order-2 flex flex-col lg:order-1 lg:min-h-0">
        <motion.div {...fade} className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1 short:gap-3">
          <div className="short:hidden">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">Pas 1 de 2 · El teu tió</p>
            <h2 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.02em] short:mt-1 short:text-[20px] [@media(min-width:1024px)_and_(max-height:740px)]:hidden">Fes-lo a la teva manera.</h2>
          </div>

          <Section n={1} title="Escenari">
            <div className="grid grid-cols-2 gap-1.5">
              {SCENES.map((sc) => (
                <Choice key={sc} on={s.scene === sc} label={SCENE_LABEL[sc]} onClick={() => dispatch({ type: 'look', patch: { scene: sc } })}>
                  <span className={`grid h-full w-full place-items-center ${sc === 'nit' ? 'bg-ink text-white' : 'bg-[#E4E4E4] text-ink'}`}><PxIcon svg={SCENE_ICON[sc]} className="h-5 w-5" /></span>
                </Choice>
              ))}
            </div>
          </Section>

          <Section n={2} title="Manta">
            <div className="grid grid-cols-2 gap-1.5">
              {MANTES.map((m, i) => (
                <Choice key={m.id} on={s.manta === i} label={m.label} onClick={() => dispatch({ type: 'look', patch: { manta: i } })}>
                  <MantaSwatch manta={m.id} />
                </Choice>
              ))}
            </div>
          </Section>

          <Section n={3} title="Caràcter">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Caràcter del tió">
              {(['tranquil', 'actiu'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={s.mode === m}
                  onClick={() => dispatch({ type: 'look', patch: { mode: m } })}
                  className={`rounded-[14px] border-2 p-3 text-left transition-[transform,border-color,background-color] duration-100 active:scale-[0.98] short:p-2.5 ${s.mode === m ? 'border-ink bg-white' : 'border-transparent bg-soft hover:border-line'}`}
                >
                  <span className="flex items-center justify-between text-[14px] font-semibold">
                    {MODE_INFO[m].label}
                    <span className={`grid h-4 w-4 place-items-center rounded-full border-2 ${s.mode === m ? 'border-ink' : 'border-ink/30'}`}>{s.mode === m && <span className="h-1.5 w-1.5 rounded-full bg-ink" />}</span>
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-muted">{MODE_INFO[m].sub}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section n={4} title="Menjar" hint={n > 0 && <button type="button" onClick={undo} className="h-7 rounded-full px-2 hover:bg-soft hover:text-ink active:scale-[0.96]">↶ Desfés</button>}>
            {/* Què vol dir el menjar, dit clar: cada aliment = un cop */}
            <div className="mb-2.5 flex items-center gap-4 rounded-[14px] bg-soft p-3.5 short:p-2.5">
              <span className="flex items-baseline gap-1.5">
                <motion.span key={hits} initial={reduce ? false : { scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.35 }} className="font-pixel text-[34px] leading-none tabular-nums short:text-[28px]">
                  {n}
                </motion.span>
                <span className="text-[13px] font-medium">{n === 1 ? 'cop' : 'cops'}</span>
              </span>
              <span className="text-[12px] leading-snug text-muted">
                Cada aliment és <b className="font-medium text-ink">un cop de pal</b> que haurà de fer qui el rebi. Com més menja, més content està.
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {FOODS.map((f) => {
                const c = count(f);
                return (
                  <div key={f} className={`flex flex-col overflow-hidden rounded-[14px] transition-colors ${c > 0 ? 'bg-white ring-2 ring-inset ring-ink' : 'bg-soft'}`}>
                    <button
                      type="button"
                      disabled={full}
                      onClick={(e) => feed(f, e.currentTarget.querySelector('svg')!.getBoundingClientRect())}
                      title={full ? 'No hi cap res més' : `Dona-li ${FOOD[f].label.toLowerCase()}`}
                      className="flex flex-1 flex-col items-center justify-center gap-1 px-0.5 pb-1 pt-2.5 transition-transform duration-100 ease-out active:scale-[0.96] disabled:cursor-not-allowed short:pt-2"
                    >
                      <svg viewBox="0 0 14 14" className="h-8 w-8 short:h-7 short:w-7" shapeRendering="crispEdges" aria-hidden>
                        <Pix sprite={FOOD[f].sprite} x={(14 - FOOD[f].sprite[0].length) / 2} y={(14 - FOOD[f].sprite.length) / 2} />
                      </svg>
                      <span className="text-center text-[11px] font-medium leading-tight">{FOOD[f].label}</span>
                    </button>
                    <div className="flex h-8 items-center justify-between px-1 pb-1">
                      <button type="button" disabled={c === 0} onClick={() => unfeedFood(f)} aria-label={`Treu ${FOOD[f].label.toLowerCase()}`} className="grid h-7 w-7 place-items-center rounded-full transition-[transform,background-color] duration-100 hover:bg-black/5 active:scale-[0.9] disabled:opacity-25 disabled:active:scale-100">
                        <PxIcon svg={minusSvg} className="h-4 w-4" />
                      </button>
                      <motion.span key={c} initial={reduce || c === 0 ? false : { scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.3 }} className={`text-[13px] font-semibold tabular-nums ${c ? 'text-ink' : 'text-muted'}`}>
                        {c}
                      </motion.span>
                      <button type="button" disabled={full} onClick={(e) => feed(f, e.currentTarget.closest('div')!.parentElement!.querySelector('svg')!.getBoundingClientRect())} aria-label={`Afegeix ${FOOD[f].label.toLowerCase()}`} className="grid h-7 w-7 place-items-center rounded-full transition-[transform,background-color] duration-100 hover:bg-black/5 active:scale-[0.9] disabled:opacity-25 disabled:active:scale-100">
                        <PxIcon svg={plusSvg} className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-muted short:hidden">{full ? `Màxim ${FOOD_MAX} cops: ja no hi cap res més.` : `De 1 a ${FOOD_MAX} cops.`}</p>
          </Section>
        </motion.div>

        <div className="sticky bottom-0 mt-4 shrink-0 bg-white pb-[env(safe-area-inset-bottom)] pt-3">
          <button
            type="button"
            disabled={n === 0}
            onClick={() => go(1)}
            className="flex h-12 w-full items-center justify-between rounded-[14px] bg-ink px-4 text-[14px] font-medium text-white transition-[transform,background-color] duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-soft disabled:text-muted"
          >
            Següent: el regal <span aria-hidden>→</span>
          </button>
          <p className="mt-2 text-[11px] text-muted">{n === 0 ? 'Dona-li com a mínim un aliment (un cop).' : `${MODE_INFO[s.mode].label} · ${hits} ${hits === 1 ? 'cop' : 'cops'} per fer-lo cagar.`}</p>
        </div>
      </aside>
    </>
  );

  /* ------------------------------- Fase 2 ------------------------------- */
  const simGift = { ...draft.gift, message: draft.gift.message || 'Aquí sortirà el teu missatge.' };
  const phaseGift = (
    <>
      {/* Simulador: exactament el que veurà qui el rebi */}
      <motion.section {...fade} className="order-1 flex flex-col rounded-[20px] border border-line p-3 sm:p-4 lg:order-2 lg:min-h-0 lg:p-5" aria-label="Simulador">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium">
            Així ho veurà qui el rebi <span className="text-muted">· prova-ho</span>
          </p>
          <button type="button" onClick={() => (setSimOpen(false), setSimKey((k) => k + 1))} className="h-8 rounded-full bg-soft px-3 text-[12px] font-medium transition-transform active:scale-[0.96]">
            ↺ Torna a començar
          </button>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1">
          <RecipientStage tio={draft} resetKey={simKey} onOpenGift={() => setSimOpen(true)} className="absolute inset-0" />
          <AnimatePresence>
            {simOpen && (
              <motion.div
                className="absolute inset-0 z-30 overflow-y-auto bg-white [--u:clamp(3px,min(1.1vw,0.75vh),6px)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <button type="button" onClick={() => setSimOpen(false)} aria-label="Tanca el regal" className="absolute right-2 top-2 z-10 grid h-10 w-10 place-items-center text-[22px] text-muted hover:text-ink">
                  ×
                </button>
                <div className="flex min-h-full items-center justify-center p-6">
                  <GiftPaper gift={simGift} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.section>

      {/* Tauler del regal */}
      <aside className="order-2 flex flex-col lg:order-1 lg:min-h-0">
        <motion.div {...fade} className="flex flex-col gap-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">Pas 2 de 2 · El regal</p>
            <h2 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-[-0.02em] short:text-[22px]">Prepara el regal.</h2>
            <p className="mt-1.5 text-[13px] leading-snug text-muted">Una entrada, un val o aquell pla pendent. El tió el guardarà fins a l’últim cop.</p>
          </div>

          <Section n={1} title="Enllaç" hint="opcional">
            <input type="url" inputMode="url" value={s.url} onChange={(e) => dispatch({ type: 'gift', patch: { url: e.target.value } })} placeholder="https://entrades.cat/el-teu-regal" aria-invalid={urlError} className={`${input} aria-[invalid=true]:border-red`} />
            {urlError && <p className="mt-1 text-[12px] text-red">Ha de començar per https://</p>}
          </Section>

          <Section n={2} title="Imatges" hint={`${s.images.length} / ${IMAGES_MAX}`}>
            <div className="grid grid-cols-3 gap-2" onDragOver={(e) => (e.preventDefault(), setDragOver(true))} onDragLeave={() => setDragOver(false)} onDrop={onDrop}>
              {s.images.map((src, i) => (
                <div key={i} className="group relative aspect-square overflow-hidden rounded-[12px] bg-soft">
                  <img src={src} alt={`Imatge ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'removeImage', index: i })}
                    aria-label={`Treu la imatge ${i + 1}`}
                    className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-[14px] text-white backdrop-blur transition-transform active:scale-[0.92]"
                  >
                    ×
                  </button>
                </div>
              ))}
              {s.images.length < IMAGES_MAX && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-[12px] border-2 border-dashed text-center transition-colors ${dragOver ? 'border-red bg-red-soft' : 'border-line bg-soft hover:border-ink/40'}`}
                >
                  <span className="text-[20px] leading-none">+</span>
                  <span className="px-1 text-[11px] leading-tight text-muted">Puja o arrossega</span>
                </button>
              )}
              <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => (upload(e.target.files), (e.target.value = ''))} />
            </div>
            <p className="mt-1.5 text-[11px] text-muted">{imgError || 'PNG o JPG. Es redueixen i viatgen dins l’enllaç.'}</p>
          </Section>

          <Section n={3} title="Missatge" hint={`${s.message.length} / ${MESSAGE_MAX}`}>
            <textarea
              value={s.message}
              onChange={(e) => dispatch({ type: 'gift', patch: { message: e.target.value } })}
              maxLength={MESSAGE_MAX}
              placeholder={'Aquest Nadal, el millor regal és seguir fent plans amb tu.\n\nBon Nadal!'}
              className="h-28 w-full resize-none rounded-[10px] border border-line bg-white p-3 text-[13px] leading-relaxed outline-none transition-colors placeholder:text-muted focus:border-ink short:h-20"
            />
          </Section>
        </motion.div>

        <div className="sticky bottom-0 mt-4 shrink-0 bg-white pb-[env(safe-area-inset-bottom)] pt-3">
          <div className="flex gap-2">
            <button type="button" onClick={() => go(0)} className="h-12 shrink-0 rounded-[14px] bg-soft px-4 text-[14px] font-medium transition-transform active:scale-[0.98]">
              ← El tió
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={() => setShare(true)}
              className="flex h-12 flex-1 items-center justify-between rounded-[14px] bg-red px-4 text-[14px] font-medium text-white transition-[transform,background-color] duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-soft disabled:text-muted"
            >
              Crea l’enllaç <span aria-hidden>↗</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted">{!hasGift ? 'Afegeix-hi alguna cosa: un enllaç, una imatge o un missatge.' : 'Només qui tingui l’enllaç el podrà obrir.'}</p>
        </div>
      </aside>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink lg:h-dvh lg:overflow-hidden">
      <Header steps={STEPS} step={phase} reach={n > 0 ? 1 : 0} onStep={(i) => go(i as 0 | 1)} onHelp={() => setHelp(true)} />

      <main className="grid flex-1 gap-6 px-5 pb-6 pt-2 sm:px-8 lg:min-h-0 lg:grid-cols-[380px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-10 lg:px-10 lg:pb-7 xl:grid-cols-[420px_minmax(0,1fr)] short:pb-4">
        {phase === 0 ? phaseTio : phaseGift}
      </main>

      {flights.map((f) => (
        <FoodFlight
          key={f.id}
          f={f}
          onArrive={() => {
            setFlights((fl) => fl.filter((x) => x.id !== f.id));
            chew();
          }}
        />
      ))}
      <HowTo open={help} onClose={() => setHelp(false)} />
      <Sheet open={share} onClose={() => setShare(false)} title="Comparteix el tió">
        <p className="mb-3 text-[14px] leading-snug text-muted">
          Envia aquest enllaç a qui vulguis. Haurà de fer <b className="font-medium text-ink">{hits} {hits === 1 ? 'cop' : 'cops'}</b> perquè el tió cagui el regal.
        </p>
        <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Enllaç del tió" className={input} />
        {s.images.length > 0 && <p className="mt-1 text-[11px] text-muted">Porta les imatges a dins: l’enllaç és llarg, però funciona.</p>}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={copy} className="h-12 rounded-[14px] bg-ink text-[14px] font-medium text-white transition-transform active:scale-[0.98]">
            {copied ? 'Copiat ✓' : 'Copia l’enllaç'}
          </button>
          {'share' in navigator ? (
            <button type="button" onClick={() => navigator.share({ title: 'El tió de Nadal', text: 'T’he amagat un regal dins un tió. Dona-li uns bons cops de pal!', url: link }).catch(() => {})} className="h-12 rounded-[14px] border border-ink text-[14px] font-medium transition-transform active:scale-[0.98]">
              Comparteix…
            </button>
          ) : (
            <a href={link} target="_blank" rel="noopener" className="grid h-12 place-items-center rounded-[14px] border border-ink text-[14px] font-medium transition-transform active:scale-[0.98]">
              Obre’l en una pestanya ↗
            </a>
          )}
        </div>
      </Sheet>
    </div>
  );
}
