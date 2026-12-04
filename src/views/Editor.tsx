/* 01 Crea: racó + escena en directe + teca + sorpresa. Al mòbil: escena i teca primer. */
import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEditor } from '../lib/editor';
import { linkFor, safeUrl } from '../lib/link';
import { BELLY, FOODS, MANTES, MESSAGE_MAX, SCENES, type Food, type Scene as SceneId } from '../lib/model';
import Scene, { Backdrop, BUBBLE_TOP, SCENE_H, SCENE_W, isDark, type Drop } from '../pixel/Scene';
import { useMedia } from '../lib/useMedia';
import { Pix } from '../pixel/Pix';
import { CAVA, LLET, MANDARINA, NEULES, TORRO, type Sprite } from '../pixel/sprites';
import { Footer, Header, HowTo, Label, Panel, Sheet } from '../components/ui';

const SCENE_LABEL: Record<SceneId, string> = { casa: 'Casa', bosc: 'Bosc', neu: 'Neu', nit: 'Nit' };
const FOOD: Record<Food, { label: string; sprite: Sprite; says: string }> = {
  mandarina: { label: 'Mandarina', sprite: MANDARINA, says: 'Nyam! Una mandarina!' },
  torro: { label: 'Torró', sprite: TORRO, says: 'Torró! El meu preferit!' },
  cava: { label: 'Cava', sprite: CAVA, says: 'Una mica de cava… hic!' },
  llet: { label: 'Llet calenta', sprite: LLET, says: 'Llet calenta, que bé!' },
  neules: { label: 'Neules', sprite: NEULES, says: 'Neules! Que cruixents!' },
};

function Check({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="flex min-h-[44px] w-full items-center gap-3 text-left font-mono text-[13px] text-ink">
      <span className={`grid h-5 w-5 place-items-center border-2 border-ink ${on ? 'bg-ink text-card' : 'bg-card'}`}>{on ? '✓' : ''}</span>
      {label}
    </button>
  );
}

/** Globus del tió: el contenidor centra (translate) i el fill s'anima (spring), perquè no es trepitgin. */
export function Bubble({ text, reduce }: { text: string; reduce: boolean }) {
  return (
    <span className="pointer-events-none absolute inset-x-0 flex justify-center px-3" style={{ top: `${BUBBLE_TOP * 100}%` }}>
      <motion.span
        key={text}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
        className="max-w-full truncate border-2 border-ink bg-card px-2 py-0.5 font-pixel text-[14px] sm:text-[18px]"
        style={{ originY: 1 }}
      >
        {text}
      </motion.span>
    </span>
  );
}

export default function Editor() {
  const { s, dispatch, savedAt } = useEditor();
  const fine = useMedia('(pointer: fine)');
  const reduce = useReducedMotion();
  const [help, setHelp] = useState(false);
  const [share, setShare] = useState(false);
  const [says, setSays] = useState('Avui em portaré bé!');
  const [hitKey, setHitKey] = useState(0);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [chewing, setChewing] = useState(false);
  const [copied, setCopied] = useState(false);

  const full = s.ate.length >= BELLY;
  const url = safeUrl(s.url);
  const image = safeUrl(s.image);
  const urlError = s.url.trim() !== '' && !url;
  const imageError = s.image.trim() !== '' && !image;
  const hasGift = !!(url || image || s.message.trim());
  const ready = full && hasGift && !urlError && !imageError;
  const look = { scene: s.scene, manta: s.manta, lights: s.lights, rug: s.rug };

  const link = useMemo(
    () => (ready ? linkFor({ ...look, ate: s.ate, gift: { url, image, message: s.message.trim() } }) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, s, url, image],
  );

  // «Canvis desats»: es veu un moment després de cada canvi.
  const [showSaved, setShowSaved] = useState(false);
  useEffect(() => {
    if (!savedAt) return;
    setShowSaved(true);
    const t = window.setTimeout(() => setShowSaved(false), 1800);
    return () => window.clearTimeout(t);
  }, [savedAt]);

  const feed = (f: Food) => {
    if (full) return setSays('Ja estic ple! A punt per cagar.');
    dispatch({ type: 'feed', food: f });
    setSays(s.ate.length + 1 >= BELLY ? 'Panxa plena! A punt per cagar.' : FOOD[f].says);
    setChewing(true);
    window.setTimeout(() => setChewing(false), 900);
    navigator.vibrate?.(10);
  };

  // A l'editor, picar és una prova: surten premis petits, mai la sorpresa.
  const hit = () => {
    setHitKey((k) => k + 1);
    navigator.vibrate?.(15);
    if (!full) return setSays('Ei! Primer dona’m menjar!');
    setSays('Ui! Ho guardo per a qui tu vulguis.');
    const kinds: Drop['kind'][] = ['estrella', 'caramel', 'regalet'];
    const d: Drop = { id: Date.now(), kind: kinds[Math.floor(Math.random() * kinds.length)], to: 70 + Math.random() * 16 };
    setDrops((ds) => [...ds, d]);
    window.setTimeout(() => setDrops((ds) => ds.filter((x) => x.id !== d.id)), 1600);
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

  const dark = isDark(s.scene);
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink lg:h-dvh lg:overflow-hidden">
      <Header step={share ? 1 : 0} onStep={(i) => (i === 1 ? ready && setShare(true) : i === 2 ? ready && window.open(link, '_blank', 'noopener') : setShare(false))} onHelp={() => setHelp(true)} />

      <main className="flex w-full flex-1 flex-col px-4 pt-5 sm:px-6 lg:min-h-0 lg:pt-4">
        <div className="mb-4 flex shrink-0 items-end justify-between gap-4">
          <div>
            <h1 className="font-pixel text-[30px] leading-[1.1] sm:text-[36px] xl:text-[40px] short:text-[30px]">Una mica de màgia. Un bon cop de pal.</h1>
            <p className="mt-1.5 font-mono text-[13px] text-muted sm:text-[14px]">Vesteix el teu tió, atipa’l i amaga-hi una sorpresa per a qui tu vulguis.</p>
          </div>
          <p aria-live="polite" className={`mb-1 hidden shrink-0 items-center gap-2 font-mono text-[12px] text-muted transition-opacity duration-300 sm:flex ${showSaved ? 'opacity-100' : 'opacity-0'}`}>
            <span className="h-2 w-2 bg-pine" /> Canvis desats
          </p>
        </div>

        <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(220px,19%)_minmax(0,1fr)_minmax(280px,23%)] lg:grid-rows-[minmax(0,1fr)] xl:gap-5">
          {/* Columna central: escena (omple l'alçada) + teca */}
          <div className="order-1 flex flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:min-h-0 xl:gap-5">
            <div className="aspect-[4/3] border-2 border-ink bg-card sm:aspect-[16/10] lg:aspect-auto lg:min-h-0 lg:flex-1">
              <Scene look={look} mood={chewing ? 'chew' : 'idle'} hitKey={hitKey} drops={drops} onHit={hit} label={says} fill>
                <span className={`pointer-events-none absolute left-3 top-2.5 font-mono text-[10px] uppercase tracking-[0.08em] sm:text-[11px] ${dark ? 'text-card/70' : 'text-ink/60'}`}>El teu tió, en directe</span>
                <span className="pointer-events-none absolute right-3 top-2 border border-ink/15 bg-card px-2.5 py-1 font-mono text-[11px] text-ink sm:text-[12px]">
                  {full ? '✦ A punt per cagar' : `Té gana · ${s.ate.length}/${BELLY}`}
                </span>
                <Bubble text={says} reduce={!!reduce} />
                {fine && (
                  <span className={`pointer-events-none absolute bottom-[68px] right-4 hidden font-mono sm:right-5 text-[10px] uppercase tracking-[0.06em] md:block ${dark ? 'text-card/60' : 'text-ink/50'}`}>
                    El pal és el teu cursor
                  </span>
                )}
                {/* Barra sobre el terra, com a l'esbós */}
                <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-3 border border-ink/15 bg-card px-3 py-1.5 sm:inset-x-4 sm:bottom-3 sm:px-4 sm:py-2.5">
                  <span className="font-pixel text-[15px] sm:text-[20px]">Clica el tió… que cagui!</span>
                  <span className="hidden font-mono text-[11px] uppercase tracking-[0.06em] text-red sm:inline">1 clic = 1 sorpresa</span>
                </div>
              </Scene>
            </div>

            {/* 02 Teca */}
            <Panel
              className="shrink-0"
              title="02 / Una mica de teca"
              aside={
                <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
                  <span className="hidden sm:inline">Panxa plena</span>
                  <span className="flex gap-1" aria-label={`${s.ate.length} de ${BELLY}`}>
                    {Array.from({ length: BELLY }, (_, i) => (
                      <span key={i} className={`h-2.5 w-2.5 border border-pine ${i < s.ate.length ? 'bg-pine' : ''}`} />
                    ))}
                  </span>
                </span>
              }
            >
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {FOODS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => feed(f)}
                    disabled={full}
                    className="flex min-h-[84px] flex-col items-center justify-center gap-1 border-2 border-line bg-[#F4F0E4] px-1 py-2 transition-[transform,border-color,background-color] duration-100 ease-out hover:border-red hover:bg-red-soft active:scale-[0.97] disabled:opacity-50 disabled:hover:border-line disabled:hover:bg-[#F4F0E4] xl:min-h-[96px]"
                  >
                    <svg viewBox="0 0 14 14" width="32" height="32" shapeRendering="crispEdges" aria-hidden>
                      <Pix sprite={FOOD[f].sprite} x={(14 - FOOD[f].sprite[0].length) / 2} y={(14 - FOOD[f].sprite.length) / 2} />
                    </svg>
                    <span className="font-mono text-[12px] text-ink">{FOOD[f].label}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-red">Dona-li +</span>
                  </button>
                ))}
              </div>
            </Panel>
          </div>

          {/* 01 Racó */}
          <div className="order-2 lg:col-start-1 lg:row-start-1 lg:min-h-0">
            <Panel title="01 / El seu racó" className="lg:h-full lg:overflow-y-auto">
              <Label>Fons de l’escena</Label>
              <div className="mb-5 grid grid-cols-2 gap-2.5">
                {SCENES.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    aria-pressed={s.scene === sc}
                    onClick={() => dispatch({ type: 'look', patch: { scene: sc } })}
                    className={`border-2 p-1.5 text-left transition-transform duration-100 active:scale-[0.97] ${s.scene === sc ? 'border-red bg-red-soft' : 'border-line bg-[#F4F0E4] hover:border-ink/40'}`}
                  >
                    <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="block h-auto w-full short:h-12" aria-hidden>
                      <Backdrop scene={sc} />
                    </svg>
                    <span className={`mt-1 block font-mono text-[12px] ${s.scene === sc ? 'text-red' : 'text-ink'}`}>
                      {SCENE_LABEL[sc]} {s.scene === sc && '✓'}
                    </span>
                  </button>
                ))}
              </div>

              <Label>Manta del tió</Label>
              <div className="mb-1.5 grid grid-cols-4 gap-2">
                {MANTES.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={m.label}
                    aria-pressed={s.manta === i}
                    onClick={() => dispatch({ type: 'look', patch: { manta: i } })}
                    className={`aspect-square border-2 p-0.5 transition-transform duration-100 active:scale-[0.94] ${s.manta === i ? 'border-red' : 'border-transparent'}`}
                  >
                    <span className="block h-full w-full" style={{ background: `repeating-linear-gradient(180deg, ${m.stripe} 0 4px, ${m.base} 4px 9px)` }} />
                  </button>
                ))}
              </div>
              <p className="mb-5 font-mono text-[11px] text-muted">Ratlles de tota la vida</p>

              <Label>Un toc nadalenc</Label>
              <Check on={s.lights} label="Llums de Nadal" onToggle={() => dispatch({ type: 'look', patch: { lights: !s.lights } })} />
              <Check on={s.rug} label="Catifa de casa" onToggle={() => dispatch({ type: 'look', patch: { rug: !s.rug } })} />

              <div className="mt-4 bg-[#EFEADD] p-3.5 short:hidden">
                <p className="font-pixel text-[16px]">Fes-lo sentir com a casa.</p>
                <p className="mt-1 font-mono text-[11px] leading-snug text-muted">Una manta, una mica de menjar i molt d’esperit nadalenc.</p>
              </div>
              <button type="button" onClick={() => dispatch({ type: 'resetLook' })} className="mx-auto mt-3 flex h-11 items-center gap-2 font-mono text-[12px] text-muted hover:text-ink">
                ↶ Restableix el racó
              </button>
            </Panel>
          </div>

          {/* 03 Sorpresa */}
          <div className="order-3 lg:col-start-3 lg:row-start-1 lg:min-h-0">
            <Panel title="03 / La sorpresa" className="flex flex-col lg:h-full lg:overflow-y-auto">
              <p className="-mt-2 mb-4 font-mono text-[12px] leading-snug text-muted">El que cagarà el tió quan algú li doni un bon cop de pal.</p>

              <Label>Enllaç del regal</Label>
              <input
                type="url"
                inputMode="url"
                value={s.url}
                onChange={(e) => dispatch({ type: 'gift', patch: { url: e.target.value } })}
                placeholder="https://entrades.cat/el-teu-regal"
                aria-invalid={urlError}
                className="h-11 w-full border-2 border-line bg-[#F4F0E4] px-3 font-mono text-[13px] outline-none focus:border-ink aria-[invalid=true]:border-red"
              />
              {urlError && <p className="mt-1 font-mono text-[11px] text-red">Ha de començar per https://</p>}

              <p className="my-3 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.06em] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">o una imatge</p>
              <input
                type="url"
                inputMode="url"
                value={s.image}
                onChange={(e) => dispatch({ type: 'gift', patch: { image: e.target.value } })}
                placeholder="Enllaç d’una imatge (https://…)"
                aria-invalid={imageError}
                className="h-11 w-full border-2 border-dashed border-line bg-[#F4F0E4] px-3 font-mono text-[13px] outline-none focus:border-ink aria-[invalid=true]:border-red"
              />
              {image && <img src={image} alt="" referrerPolicy="no-referrer" className="mt-2 max-h-28 border-2 border-line object-contain" />}

              <div className="mt-4">
                <Label aside={<span>{s.message.length} / {MESSAGE_MAX}</span>}>El teu missatge</Label>
                <textarea
                  value={s.message}
                  onChange={(e) => dispatch({ type: 'gift', patch: { message: e.target.value } })}
                  rows={5}
                  maxLength={MESSAGE_MAX}
                  placeholder={'Aquest Nadal, el millor regal és seguir fent plans amb tu.\n\nBon Nadal!'}
                  className="h-32 w-full resize-none border-2 border-line bg-[#F4F0E4] p-3 font-mono text-[13px] leading-relaxed outline-none focus:border-ink short:h-[88px]"
                />
              </div>

              <div className="mb-4 mt-3 border-2 border-pine/50 bg-pine-soft p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-pine">Això és el que s’endurà</p>
                <p className="mt-1 font-pixel text-[18px] leading-tight">
                  {url ? 'Un enllaç sorpresa' : image ? 'Una imatge sorpresa' : s.message.trim() ? 'Un missatge sorpresa' : 'Encara res…'}
                </p>
                <p className="font-mono text-[11px] text-muted">{[url && 'Enllaç', image && 'Imatge', s.message.trim() && 'missatge'].filter(Boolean).join(' + ') || 'Afegeix un enllaç, una imatge o un missatge'}</p>
              </div>

              {/* Sempre a la vista: fixat a baix de la columna mentre el contingut de sobre es desplaça */}
              <div className="mt-auto shrink-0 bg-card pt-1 lg:sticky lg:bottom-0 lg:-mx-1 lg:-mb-1 lg:px-1 lg:pb-1">
              <button
                type="button"
                disabled={!ready}
                onClick={() => setShare(true)}
                className="mt-3 h-14 w-full w-full border-2 border-ink bg-red font-pixel text-[20px] text-card shadow-[4px_4px_0_#1E1E1A] transition-[transform,box-shadow] duration-100 ease-out active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1E1E1A] disabled:cursor-not-allowed disabled:bg-[#C9C2B0] disabled:text-ink/50 disabled:shadow-none"
              >
                Crea l’enllaç del tió →
              </button>
              <p className="mt-2.5 text-center font-mono text-[11px] leading-snug text-muted">
                {!full ? `Primer atipa’l: panxa ${s.ate.length}/${BELLY}.` : !hasGift ? 'Afegeix-hi una sorpresa.' : 'Només qui tingui l’enllaç el podrà obrir. El regal queda amagat fins al primer cop.'}
              </p>
              </div>
            </Panel>
          </div>
        </div>
      </main>
      <Footer />

      <HowTo open={help} onClose={() => setHelp(false)} />
      <Sheet open={share} onClose={() => setShare(false)} title="02 / Comparteix">
        <p className="mb-3 font-mono text-[13px] leading-snug text-muted">El teu tió està a punt. Envia aquest enllaç a qui vulguis: el regal no es veu fins que li doni un cop de pal.</p>
        <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Enllaç del tió" className="h-11 w-full border-2 border-line bg-[#F4F0E4] px-3 font-mono text-[12px] outline-none focus:border-ink" />
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={copy} className="h-12 border-2 border-ink bg-ink font-mono text-[13px] text-card transition-transform active:scale-[0.98]">
            {copied ? 'Copiat ✓' : 'Copia l’enllaç'}
          </button>
          {'share' in navigator ? (
            <button
              type="button"
              onClick={() => navigator.share({ title: 'Tió, tió!', text: 'T’he amagat una sorpresa dins un tió. Dona-li un bon cop de pal!', url: link }).catch(() => {})}
              className="h-12 border-2 border-ink bg-card font-mono text-[13px] transition-transform active:scale-[0.98]"
            >
              Comparteix…
            </button>
          ) : (
            <a href={link} target="_blank" rel="noopener" className="grid h-12 place-items-center border-2 border-ink bg-card font-mono text-[13px] transition-transform active:scale-[0.98]">
              Prova’l tu →
            </a>
          )}
        </div>
        {'share' in navigator && (
          <a href={link} target="_blank" rel="noopener" className="mt-2 grid h-11 place-items-center font-mono text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
            Prova’l tu →
          </a>
        )}
      </Sheet>
    </div>
  );
}
