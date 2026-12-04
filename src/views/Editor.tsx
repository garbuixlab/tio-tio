/*
 * 01 Crea (esbós «El tió de Nadal»): racó a l'esquerra, tió gran al centre amb el menjar a sota,
 * i el regal a la dreta. A l'escriptori tot a la vista (sense scroll de pàgina).
 */
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEditor } from '../lib/editor';
import { linkFor, safeImage, safeUrl } from '../lib/link';
import { shrinkImage } from '../lib/image';
import { BELLY, CODE_MAX, FOODS, MANTES, MESSAGE_MAX, SCENES, type Food, type Scene as SceneId } from '../lib/model';
import Scene, { type Drop } from '../pixel/Scene';
import { Pix } from '../pixel/Pix';
import { CAVA, LLET, MANDARINA, NEULES, TORRO, type Sprite } from '../pixel/sprites';
import { Header, HowTo, Label, Sheet } from '../components/ui';

const SCENE_LABEL: Record<SceneId, string> = { casa: 'Casa', bosc: 'Bosc', neu: 'Neu', nit: 'Nit' };
const FOOD: Record<Food, { label: string; sprite: Sprite; says: string }> = {
  mandarina: { label: 'Mandarina', sprite: MANDARINA, says: 'Nyam! Una mandarina!' },
  torro: { label: 'Torró', sprite: TORRO, says: 'Torró! El meu preferit!' },
  cava: { label: 'Cava', sprite: CAVA, says: 'Una mica de cava… hic!' },
  llet: { label: 'Llet calenta', sprite: LLET, says: 'Llet calenta, que bé!' },
  neules: { label: 'Neules', sprite: NEULES, says: 'Neules! Que cruixents!' },
};

/** Miniatura del fons (icona 1 bit). */
function SceneThumb({ id }: { id: SceneId }) {
  const ink = id === 'nit' ? '#fff' : '#111';
  return (
    <svg viewBox="0 0 40 18" className={`block h-11 w-full ${id === 'nit' ? 'bg-ink' : 'bg-soft'}`} shapeRendering="crispEdges" aria-hidden>
      {id === 'casa' && (
        <g fill="none" stroke={ink} strokeWidth="1">
          <rect x="16" y="3" width="8" height="8" />
          <path d="M20 3v8M16 7h8M13 14h14" />
        </g>
      )}
      {id === 'bosc' &&
        [12, 18, 24].map((x) => <path key={x} d={`M${x} 4l3 4h-1.5l2 3h-7l2-3H9z`} transform={`translate(${x - 12 + 1.5} 0)`} fill={ink} />)}
      {(id === 'neu' || id === 'nit') &&
        [
          [6, 4],
          [13, 9],
          [20, 3],
          [27, 8],
          [34, 5],
          [10, 12],
          [30, 12],
        ].map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="1.2" height="1.2" fill={ink} />)}
      {(id === 'neu' || id === 'nit') && <rect x="0" y="15" width="40" height="1.2" fill={ink} />}
    </svg>
  );
}

/** Mostra de manta. */
function MantaSwatch({ i }: { i: number }) {
  const m = MANTES[i];
  return (
    <span
      className="block h-9 w-full"
      style={{
        background: m.lattice
          ? `repeating-linear-gradient(90deg, ${m.stripe} 0 3px, transparent 3px 14px), repeating-linear-gradient(180deg, ${m.stripe} 0 3px, #fff 3px 9px)`
          : `repeating-linear-gradient(180deg, ${m.stripe} 0 4px, #fff 4px 9px)`,
      }}
    />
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
  const [picked, setPicked] = useState<Food>('mandarina');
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

  const feed = (f: Food) => {
    setPicked(f);
    if (full) return setSays('Ja estic ple! A punt per cagar.');
    dispatch({ type: 'feed', food: f });
    setSays(s.ate.length + 1 >= BELLY ? 'Panxa plena! A punt per cagar.' : FOOD[f].says);
    setChewing(true);
    window.setTimeout(() => setChewing(false), 900);
    navigator.vibrate?.(10);
  };

  // A l'editor, picar és una prova: surten premis petits, mai el regal.
  const hit = () => {
    setHitKey((k) => k + 1);
    navigator.vibrate?.(15);
    if (!full) return setSays('Ei! Primer dona’m menjar!');
    setSays('Ui! El regal el guardo per a qui tu vulguis.');
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'regalet'];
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
            <Scene look={look} mood={chewing ? 'chew' : 'idle'} hitKey={hitKey} drops={drops} onHit={hit} label={says} />
          </div>
          <div className="flex items-center justify-between gap-3 pt-3">
            <motion.p key={says} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.3 }} className="font-pixel text-[15px] sm:text-[17px]" aria-live="polite">
              {says}
            </motion.p>
            <span className="flex shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              Panxa
              <span className="flex gap-1" aria-label={`${s.ate.length} de ${BELLY}`}>
                {Array.from({ length: BELLY }, (_, i) => (
                  <span key={i} className={`h-2 w-2 ${i < s.ate.length ? 'bg-ink' : 'border border-ink/40'}`} />
                ))}
              </span>
            </span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 short:mt-3">
            {FOODS.map((f) => {
              const on = picked === f && !full;
              return (
                <button key={f} type="button" onClick={() => feed(f)} disabled={full} className="group flex min-h-[56px] items-center gap-3 text-left transition-transform duration-100 active:scale-[0.97] disabled:opacity-40">
                  <svg viewBox="0 0 14 14" className="h-12 w-12 shrink-0 short:h-10 short:w-10" shapeRendering="crispEdges" aria-hidden>
                    <Pix sprite={FOOD[f].sprite} x={(14 - FOOD[f].sprite[0].length) / 2} y={(14 - FOOD[f].sprite.length) / 2} />
                  </svg>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-medium leading-tight xl:text-[19px]">{FOOD[f].label}</span>
                    <span className={`mt-1 block text-[13px] ${on ? 'text-red' : 'text-muted group-hover:text-ink'}`}>{on ? 'Donar-li +' : 'Tria +'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* El seu racó */}
        <aside className="order-2 lg:col-start-1 lg:row-start-1 lg:min-h-0 lg:overflow-y-auto">
          <div className="mb-5 flex items-baseline justify-between lg:block">
            <h2 className="text-[16px] font-semibold">El seu racó</h2>
            <button type="button" onClick={() => dispatch({ type: 'resetLook' })} className="h-8 text-[12px] text-muted hover:text-ink lg:h-auto">
              Restableix
            </button>
          </div>
          <Label>Fons de l’escena</Label>
          <div className="mb-6 grid grid-cols-4 gap-2 lg:grid-cols-2 lg:gap-x-2 lg:gap-y-3">
            {SCENES.map((sc) => (
              <button key={sc} type="button" aria-pressed={s.scene === sc} onClick={() => dispatch({ type: 'look', patch: { scene: sc } })} className={`text-left outline-offset-2 transition-transform duration-100 active:scale-[0.97] ${s.scene === sc ? 'outline outline-2 outline-ink' : ''}`}>
                <SceneThumb id={sc} />
                <span className="mt-1.5 flex items-center justify-between text-[12px]">
                  {SCENE_LABEL[sc]}
                  {s.scene === sc && <span className="text-pine">✓</span>}
                </span>
              </button>
            ))}
          </div>
          <Label>Manta del tió</Label>
          <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
            {MANTES.map((m, i) => (
              <button key={m.id} type="button" aria-label={m.label} aria-pressed={s.manta === i} onClick={() => dispatch({ type: 'look', patch: { manta: i } })} className={`p-0.5 transition-transform duration-100 active:scale-[0.96] ${s.manta === i ? 'outline outline-2 outline-ink' : ''}`}>
                <MantaSwatch i={i} />
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-muted">Ratlles de tota la vida</p>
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
