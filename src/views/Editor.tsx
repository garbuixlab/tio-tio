/*
 * 01 Crea (esbós «El tió de Nadal»): racó a l'esquerra, tió gran al centre amb el menjar a sota,
 * i el regal a la dreta. A l'escriptori tot a la vista (sense scroll de pàgina).
 */
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEditor } from '../lib/editor';
import { linkFor, safeImage, safeUrl } from '../lib/link';
import { shrinkImage } from '../lib/image';
import { BELLY, CODE_MAX, FOODS, MANTES, MESSAGE_MAX, SCENES, type Food, type Scene as SceneId } from '../lib/model';
import Scene, { type Drop } from '../pixel/Scene';
import { Pix } from '../pixel/Pix';
import { CAVA, LLET, MANDARINA, NEULES, TORRO, type Sprite } from '../pixel/sprites';
import { Header, HowTo, Label, Sheet } from '../components/ui';
import TioRunner from '../game/TioRunner';

const SCENE_LABEL: Record<SceneId, string> = { casa: 'Casa', bosc: 'Bosc', neu: 'Neu', nit: 'Nit' };
const FOOD: Record<Food, { label: string; sprite: Sprite; says: string }> = {
  mandarina: { label: 'Mandarina', sprite: MANDARINA, says: 'Nyam! Una mandarina!' },
  torro: { label: 'Torró', sprite: TORRO, says: 'Torró! El meu preferit!' },
  cava: { label: 'Cava', sprite: CAVA, says: 'Una mica de cava… hic!' },
  llet: { label: 'Llet calenta', sprite: LLET, says: 'Llet calenta, que bé!' },
  neules: { label: 'Neules', sprite: NEULES, says: 'Neules! Que cruixents!' },
};

/** Miniatura del fons en píxels (1 bit), com l'esbós: finestra, tres avets, neu i nit. */
const PI_MINI = ['...#...', '..###..', '.#####.', '..###..', '.#####.', '#######', '...#...'];
const FINESTRA_MINI = ['#########', '#...#...#', '#...#...#', '#########', '#...#...#', '#...#...#', '#########'];
const DOTS: [number, number][] = [[9, 4], [19, 3], [29, 5], [14, 8], [24, 7], [33, 9], [11, 11], [27, 11]];

function SceneThumb({ id }: { id: SceneId }) {
  const night = id === 'nit';
  const ink = night ? '#FFFFFF' : '#111111';
  const px = (rows: string[], ox: number, oy: number) =>
    rows.flatMap((r, y) => [...r].map((c, x) => (c === '#' ? <rect key={`${ox}-${x}-${y}`} x={ox + x} y={oy + y} width="1.02" height="1.02" fill={ink} /> : null)));
  return (
    <svg viewBox="0 0 40 18" shapeRendering="crispEdges" className={`block h-11 w-full ${night ? 'bg-ink' : 'bg-soft'}`} aria-hidden>
      {id === 'casa' && (
        <>
          {px(FINESTRA_MINI, 15.5, 3)}
          <rect x="13" y="12" width="14" height="1" fill={ink} />
        </>
      )}
      {id === 'bosc' && [10, 16.5, 23].map((x) => <g key={x}>{px(PI_MINI, x, 5)}</g>)}
      {(id === 'neu' || night) && (
        <>
          {DOTS.map(([x, y]) => (
            <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill={ink} />
          ))}
          <rect x="3" y="14" width="34" height="1" fill={ink} />
        </>
      )}
    </svg>
  );
}

/** Mostra de l'estampat (blanc i negre). */
const SWATCH: Record<string, string> = {
  diagonals: 'repeating-linear-gradient(135deg, #111 0 4px, #fff 4px 10px)',
  rectes: 'repeating-linear-gradient(180deg, #111 0 3px, #fff 3px 8px)',
  punts: 'radial-gradient(circle, #111 1.6px, transparent 2px) 0 0 / 8px 8px, radial-gradient(circle, #111 1.6px, transparent 2px) 4px 4px / 8px 8px, #fff',
  quadres: 'repeating-linear-gradient(90deg, #111 0 2px, transparent 2px 8px), repeating-linear-gradient(180deg, #111 0 2px, #fff 2px 8px)',
};
function MantaSwatch({ i }: { i: number }) {
  return <span className="block h-9 w-full" style={{ background: SWATCH[MANTES[i].id] }} />;
}

/** Aliment que vola de la targeta a la boca del tió (apple-design §7–8: surt d'on l'has tocat, l'arc indica on va). */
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

const GiftIcon = () => (
  <svg viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden>
    <path fill="#111" d="M1 4h10v3H1zM2 7h1v4H2zM9 7h1v4H9zM2 10h8v1H2zM5.5 4h1v7h-1zM3 1h2v1H3zM2 2h1v2H2zM5 2h2v2H5zM7 1h2v1H7zM9 2h1v2H9z" />
    <path fill="#fff" d="M2 5h3.5v1H2zM6.5 5H10v1H6.5z" />
  </svg>
);

export default function Editor() {
  const { s, dispatch, savedAt } = useEditor();
  const reduce = useReducedMotion();
  const [help, setHelp] = useState(false);
  const [share, setShare] = useState(false);
  const [says, setSays] = useState('Avui em portaré bé!');
  const [hitKey, setHitKey] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [chewing, setChewing] = useState(false);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [game, setGame] = useState(false);
  const [bored, setBored] = useState(false);
  const mouthRef = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const full = s.ate.length >= BELLY;
  const url = safeUrl(s.url);
  const image = safeImage(s.image);
  const code = s.code.trim();
  const urlError = s.url.trim() !== '' && !url;
  const hasGift = !!(url || image || code || s.message.trim());
  const ready = full && hasGift && !urlError;
  const look = { scene: s.scene, manta: s.manta, lights: false, rug: false };

  const link = useMemo(
    () => (ready ? linkFor({ ...look, ate: s.ate, gift: { url, image, code: code || undefined, message: s.message.trim() } }) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, s, url, image, code],
  );

  const [showSaved, setShowSaved] = useState(false);
  useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 1600);
    return () => window.clearTimeout(t);
  }, [savedAt]);

  // El tió s'avorreix: després d'una estona sense tocar res, et proposa jugar (una vegada per visita, sense interrompre).
  useEffect(() => {
    if (window.sessionStorage.getItem('tio.avorrit')) return;
    let t = 0;
    const arm = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        window.sessionStorage.setItem('tio.avorrit', '1');
        setBored(true);
        setSays('M’avorreixo… jugues amb mi?');
        navigator.vibrate?.(12);
      }, 40_000);
    };
    arm();
    window.addEventListener('pointerdown', arm);
    window.addEventListener('keydown', arm);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('pointerdown', arm);
      window.removeEventListener('keydown', arm);
    };
  }, []);
  const openGame = () => {
    setBored(false);
    setGame(true);
  };
  // Rècord del joc (es refresca en sortir-ne).
  const best = useMemo(() => Number(window.localStorage.getItem('tio.joc.rècord') ?? 0) || 0, [game]);

  const count = (f: Food) => s.ate.filter((x) => x === f).length;

  // Donar menjar: l'estat canvia a l'instant (la panxa s'omple) i l'aliment vola fins a la boca; el tió mastega en arribar.
  const feed = (f: Food, from: DOMRect) => {
    if (full) return setSays('Ja estic ple! A punt per cagar.');
    dispatch({ type: 'feed', food: f });
    setSays(s.ate.length + 1 >= BELLY ? 'Panxa plena! A punt per cagar.' : FOOD[f].says);
    navigator.vibrate?.(10);
    const m = mouthRef.current?.getBoundingClientRect();
    if (reduce || !m) return chew();
    setFlights((fl) => [...fl, { id: Date.now(), food: f, from: { x: from.left + from.width / 2, y: from.top + from.height / 2 }, to: { x: m.left, y: m.top } }]);
  };
  const chew = () => {
    setChewing(true);
    window.setTimeout(() => setChewing(false), 900);
  };
  const undo = () => {
    if (!s.ate.length) return;
    dispatch({ type: 'unfeed' });
    setSays('D’acord, això no.');
  };

  // A l'editor, picar és una prova: surten premis petits, mai el regal.
  const hit = () => {
    setHitKey((k) => k + 1);
    navigator.vibrate?.(15);
    if (!full) return setSays('Ei! Primer dona’m menjar!');
    setSays('Ui! El regal el guardo per a qui tu vulguis.');
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'regalet', 'caca'];
    const d: Drop = { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 50 + Math.random() * 10 };
    setDrops((ds) => [...ds, d]);
    window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1600);
  };

  const upload = async (file?: File | null) => {
    if (!file) return;
    setImgError('');
    try {
      dispatch({ type: 'gift', patch: { image: await shrinkImage(file) } });
    } catch (e) {
      setImgError(e instanceof Error ? e.message : 'No s’ha pogut llegir la imatge.');
    }
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    upload(e.dataTransfer.files?.[0]);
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

  const giftTitle = url ? 'Un pla per compartir' : code ? 'Un codi regal' : image ? 'Una imatge sorpresa' : s.message.trim() ? 'Un missatge sorpresa' : 'Encara res…';
  const giftSub = [url && 'Enllaç', code && 'codi', image && 'imatge', s.message.trim() && 'missatge'].filter(Boolean).join(' + ') || 'Afegeix un enllaç, un codi, una imatge o un missatge';
  const input = 'h-11 w-full border border-line bg-white px-3 font-mono text-[12px] outline-none transition-colors placeholder:text-muted focus:border-ink';

  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink lg:h-dvh lg:overflow-hidden">
      <Header step={share ? 1 : 0} onStep={(i) => (i === 1 ? ready && setShare(true) : i === 2 ? ready && window.open(link, '_blank', 'noopener') : setShare(false))} onHelp={() => setHelp(true)} />

      <main className="grid flex-1 gap-8 px-5 pb-8 pt-2 sm:px-8 lg:min-h-0 lg:grid-cols-[200px_minmax(0,1fr)_300px] lg:grid-rows-[minmax(0,1fr)] lg:gap-10 lg:px-10 lg:pb-7 xl:grid-cols-[220px_minmax(0,1fr)_320px] short:pb-4">
        {/* Centre: tió + menjar */}
        <section className="order-1 flex flex-col lg:col-start-2 lg:row-start-1 lg:min-h-0" aria-label="El teu tió">
          <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1">
            {/* El joc es juga aquí mateix, a l'espai del tió */}
            {game ? (
              <TioRunner manta={s.manta} night={s.scene === 'nit'} onExit={() => setGame(false)} />
            ) : (
              <Scene look={look} mood={chewing ? 'chew' : 'idle'} hitKey={hitKey} drops={drops} onHit={hit} label={says} mouthRef={mouthRef} />
            )}
          </div>
          <div className="flex min-h-[40px] items-center justify-between gap-3 pt-3">
            <motion.p key={says} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="font-pixel text-[15px] sm:text-[17px]" aria-live="polite">
              {says}
            </motion.p>
            {bored && (
              <motion.button
                type="button"
                onClick={openGame}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', bounce: 0.4, duration: 0.4 }}
                className="h-9 shrink-0 rounded-full bg-red px-4 text-[13px] font-medium text-white transition-transform active:scale-[0.96]"
              >
                Juguem! ↗
              </motion.button>
            )}
          </div>

          {/* Una mica de teca: targetes que responen en prémer, comptador per aliment i panxa que s'omple */}
          <div className="mt-4 short:mt-2">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold">Una mica de teca</h2>
              <div className="flex items-center gap-3">
                {s.ate.length > 0 && (
                  <button type="button" onClick={undo} className="h-8 rounded-full px-2.5 text-[12px] text-muted transition-colors hover:bg-soft hover:text-ink active:scale-[0.96]">
                    ↶ Desfés
                  </button>
                )}
                <span className="flex items-center gap-2" aria-label={`Panxa: ${s.ate.length} de ${BELLY}`}>
                  <span className="flex gap-1">
                    {Array.from({ length: BELLY }, (_, i) => (
                      <span key={i} className="relative h-1.5 w-5 overflow-hidden rounded-full bg-ink/10">
                        <motion.span
                          className={`absolute inset-0 rounded-full ${full ? 'bg-pine' : 'bg-ink'}`}
                          initial={false}
                          animate={{ scaleX: i < s.ate.length ? 1 : 0 }}
                          transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
                          style={{ originX: 0 }}
                        />
                      </span>
                    ))}
                  </span>
                  <span className={`w-[86px] text-right text-[12px] tabular-nums ${full ? 'font-medium text-pine' : 'text-muted'}`}>{full ? 'Panxa plena ✓' : `${s.ate.length} de ${BELLY}`}</span>
                </span>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {FOODS.map((f) => {
                const n = count(f);
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={full}
                    onClick={(e) => feed(f, e.currentTarget.querySelector('svg')!.getBoundingClientRect())}
                    title={full ? 'Ja té la panxa plena' : `Dona-li ${FOOD[f].label.toLowerCase()}`}
                    className="relative flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-soft px-1 pb-2.5 pt-3 transition-[transform,background-color,opacity] duration-100 ease-out hover:bg-[#EAEAEA] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-soft disabled:active:scale-100 short:min-h-[76px] short:pt-2"
                  >
                    <svg viewBox="0 0 14 14" className="h-10 w-10 short:h-8 short:w-8" shapeRendering="crispEdges" aria-hidden>
                      <Pix sprite={FOOD[f].sprite} x={(14 - FOOD[f].sprite[0].length) / 2} y={(14 - FOOD[f].sprite.length) / 2} />
                    </svg>
                    <span className="text-center text-[12px] font-medium leading-tight sm:text-[13px]">{FOOD[f].label}</span>
                    <AnimatePresence>
                      {n > 0 && (
                        <motion.span
                          key={n}
                          initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ type: 'spring', bounce: 0.4, duration: 0.35 }}
                          className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-semibold tabular-nums text-white"
                        >
                          ×{n}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* El seu racó */}
        <aside className="order-2 flex flex-col lg:col-start-1 lg:row-start-1 lg:min-h-0 lg:overflow-y-auto">
          <div className="mb-5 flex items-baseline justify-between lg:block">
            <h2 className="text-[16px] font-semibold">El seu racó</h2>
            <button type="button" onClick={() => dispatch({ type: 'resetLook' })} className="h-8 text-[12px] text-muted hover:text-ink lg:h-auto">
              Restableix
            </button>
          </div>
          <Label>Fons de l’escena</Label>
          <div className="mb-6 grid grid-cols-4 gap-2 lg:grid-cols-2 lg:gap-x-2 lg:gap-y-3">
            {SCENES.map((sc) => (
              <button key={sc} type="button" aria-pressed={s.scene === sc} onClick={() => dispatch({ type: 'look', patch: { scene: sc } })} className={`border-2 p-1 text-left transition-[transform,border-color] duration-100 active:scale-[0.97] ${s.scene === sc ? 'border-ink' : 'border-transparent hover:border-line'}`}>
                <SceneThumb id={sc} />
                <span className="mt-1.5 flex items-center justify-between px-0.5 text-[12px]">
                  {SCENE_LABEL[sc]}
                  {s.scene === sc && <span className="text-pine">✓</span>}
                </span>
              </button>
            ))}
          </div>
          <Label>Manta del tió</Label>
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
            {MANTES.map((m, i) => (
              <button key={m.id} type="button" aria-label={m.label} aria-pressed={s.manta === i} onClick={() => dispatch({ type: 'look', patch: { manta: i } })} className={`border-2 p-1 transition-[transform,border-color] duration-100 active:scale-[0.96] ${s.manta === i ? 'border-ink' : 'border-transparent hover:border-line'}`}>
                <MantaSwatch i={i} />
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-muted">Estampats de tota la vida</p>

          {/* Jugar amb el tió: targeta que ocupa l'espai que queda (apple-design: tota la targeta es pot tocar, respon en prémer) */}
          <button
            type="button"
            onClick={openGame}
            aria-pressed={game}
            className="group mt-6 flex min-h-[148px] w-full flex-col justify-between gap-4 rounded-[20px] bg-soft p-4 text-left transition-[transform,background-color] duration-150 ease-out hover:bg-[#ECECEC] active:scale-[0.98] lg:flex-1"
          >
            <span>
              <span className="block text-[17px] font-semibold leading-tight tracking-[-0.01em]">Juga amb el tió</span>
              <span className="mt-1 block text-[13px] leading-snug text-muted">Salta avets, regals i caques. Cada cop més ràpid.</span>
            </span>
            <span className="flex items-center justify-between">
              <span className="font-pixel text-[13px] tabular-nums text-muted">{best > 0 ? `Rècord ${String(best).padStart(5, '0')}` : ''}</span>
              <span className="flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-medium text-white">
                {game ? 'Jugant…' : 'Juga'}
                {!game && <span aria-hidden>▸</span>}
              </span>
            </span>
          </button>
        </aside>

        {/* 02 / La sorpresa */}
        <aside className="order-3 flex flex-col lg:col-start-3 lg:row-start-1 lg:min-h-0 lg:border-l lg:border-line lg:pl-8">
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">02 / La sorpresa</p>
            <h2 className="mt-2 text-[26px] font-semibold leading-tight tracking-[-0.02em] short:text-[22px]">Prepara el regal.</h2>
            <p className="mt-2 text-[13px] leading-snug text-muted">Una entrada, un val o aquell pla pendent. El tió s’encarrega de la sorpresa.</p>

            <div className="mt-5 short:mt-3">
              <Label>Enllaç del regal</Label>
              <input type="url" inputMode="url" value={s.url} onChange={(e) => dispatch({ type: 'gift', patch: { url: e.target.value } })} placeholder="https://entrades.cat/el-teu-regal" aria-invalid={urlError} className={`${input} aria-[invalid=true]:border-red`} />
              {urlError && <p className="mt-1 text-[12px] text-red">Ha de començar per https://</p>}
            </div>

            {/* Imatge: es redueix i viatja dins l'enllaç */}
            <div
              className={`mt-3 flex min-h-[84px] items-center justify-center gap-3 px-3 py-3 text-center transition-colors ${dragOver ? 'bg-red-soft' : 'bg-soft'}`}
              onDragOver={(e) => (e.preventDefault(), setDragOver(true))}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              {image ? (
                <>
                  <img src={image} alt="" className="h-16 w-16 object-cover" />
                  <span className="flex flex-col items-start gap-1 text-[12px]">
                    <span className="font-medium">Imatge afegida</span>
                    <button type="button" onClick={() => dispatch({ type: 'gift', patch: { image: '' } })} className="text-muted underline-offset-2 hover:text-red hover:underline">
                      Treu-la
                    </button>
                  </span>
                </>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-1">
                  <span className="text-[13px] font-medium">O puja una imatge ↗</span>
                  <span className="text-[11px] text-muted">Arrossega un PNG o JPG · màxim 10 MB</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            </div>
            {imgError && <p className="mt-1 text-[12px] text-red">{imgError}</p>}

            <div className="mt-4 short:mt-3">
              <Label aside="opcional">Codi del regal</Label>
              <input value={s.code} maxLength={CODE_MAX} onChange={(e) => dispatch({ type: 'gift', patch: { code: e.target.value } })} placeholder="NADAL-2026" className={input} />
            </div>

            <div className="mt-4 short:mt-3">
              <Label aside={`${s.message.length} / ${MESSAGE_MAX}`}>El teu missatge</Label>
              <textarea
                value={s.message}
                onChange={(e) => dispatch({ type: 'gift', patch: { message: e.target.value } })}
                maxLength={MESSAGE_MAX}
                placeholder={'Aquest Nadal, el millor regal és seguir fent plans amb tu.\n\nBon Nadal!'}
                className="h-28 w-full resize-none border border-line bg-white p-3 text-[13px] leading-relaxed outline-none transition-colors placeholder:text-muted focus:border-ink short:h-20"
              />
            </div>

            <div className="mt-4 border-t border-line pt-4 short:mt-3 short:pt-3">
              <Label>Això és el que s’endurà</Label>
              <div className="flex items-center gap-3">
                <GiftIcon />
                <span>
                  <span className="block text-[15px] font-medium">{giftTitle}</span>
                  <span className="block text-[12px] text-muted">{giftSub}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 shrink-0 short:mt-3">
            <button type="button" disabled={!ready} onClick={() => setShare(true)} className="flex h-12 w-full items-center justify-between bg-red px-4 text-[14px] font-medium text-white transition-[transform,background-color] duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-soft disabled:text-muted">
              Crea l’enllaç del tió <span aria-hidden>↗</span>
            </button>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              {!full ? `Primer dona-li menjar: panxa ${s.ate.length}/${BELLY}.` : !hasGift ? 'Afegeix-hi alguna sorpresa.' : 'Només qui tingui l’enllaç el podrà obrir. El regal queda amagat fins que el tió el caga.'}
            </p>
            <p aria-live="polite" className={`mt-1 text-[11px] text-pine transition-opacity duration-300 ${showSaved ? 'opacity-100' : 'opacity-0'}`}>
              ✓ Canvis desats
            </p>
          </div>
        </aside>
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
        <p className="mb-3 text-[14px] leading-snug text-muted">Envia aquest enllaç a qui vulguis: el regal no es veu fins que el tió el caga.</p>
        <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Enllaç del tió" className={input} />
        {image && <p className="mt-1 text-[11px] text-muted">Porta la imatge a dins: l’enllaç és llarg, però funciona.</p>}
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={copy} className="h-12 bg-ink text-[14px] font-medium text-white transition-transform active:scale-[0.98]">
            {copied ? 'Copiat ✓' : 'Copia l’enllaç'}
          </button>
          {'share' in navigator ? (
            <button type="button" onClick={() => navigator.share({ title: 'El tió de Nadal', text: 'T’he amagat un regal dins un tió. Dona-li uns bons cops de pal!', url: link }).catch(() => {})} className="h-12 border border-ink text-[14px] font-medium transition-transform active:scale-[0.98]">
              Comparteix…
            </button>
          ) : (
            <a href={link} target="_blank" rel="noopener" className="grid h-12 place-items-center border border-ink text-[14px] font-medium transition-transform active:scale-[0.98]">
              Prova’l tu ↗
            </a>
          )}
        </div>
        {'share' in navigator && (
          <a href={link} target="_blank" rel="noopener" className="mt-2 grid h-11 place-items-center text-[13px] text-muted hover:text-ink">
            Prova’l tu ↗
          </a>
        )}
      </Sheet>
    </div>
  );
}
