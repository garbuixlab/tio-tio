/*
 * Escena neta en pixel art: fons blanc, tió amb contorn negre i la manta triada, línia de terra.
 * S'adapta a l'espai: alçada lògica fixa (SCENE_H) i amplada estirada amb el contenidor (el tió queda centrat).
 * El pal és el cursor: segueix el punter, apunta sempre cap al tió i, en clicar, pica (gir ràpid + spring de tornada).
 * Quan cau el regal (receptor), es pot tocar: «Toca el regal!» a sobre (apple-design: indica què fer).
 */
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type Ref } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { MANTES, type MantaId, type TioLook } from '../lib/model';
import { Pix } from './Pix';
import { FACES, PATTERNS } from './tio';
import {
  AVET_TEST,
  BOLET,
  CACA,
  CARAMEL,
  CASETA,
  CASETA_PETITA,
  ESTEL,
  ESTRELLA,
  FINESTRA,
  FLOC,
  LLUNA,
  MUNT,
  NINOT,
  OCELL,
  PAL,
  PI_GRAN,
  PI_MITJA,
  PI_PETIT,
  QUADRE,
  REGAL,
  REGALET,
  RELLOTGE,
  ROCA,
  TIO_BLINK,
  TIO_CHEW,
  TIO_FILL,
  TIO_HIT,
  TIO_IDLE,
  TIO_LOG,
  TIO_SLEEP,
  TIO_STRIPES,
  type Sprite,
} from './sprites';

/** Contingut central (píxels d'art) i alçada lògica. */
export const SCENE_W = 64;
export const SCENE_H = 42;
const FLOOR = 36;
/** El tió (70×52) es pinta a mitja mida: 35×26 unitats, centrat sobre el terra. */
const TIO_SCALE = 0.5;
const TIO_W = TIO_IDLE[0].length * TIO_SCALE;
const TIO_H = TIO_IDLE.length * TIO_SCALE;
const TX = Math.round((SCENE_W - TIO_W) / 2);
const TY = FLOOR - TIO_H + 0.5;
const INK = '#111111';

export type Mood = 'idle' | 'chew' | 'sleep';
export interface Drop {
  id: number;
  kind: 'estrella' | 'caramel' | 'regalet' | 'caca' | 'regal';
  /** Destí horitzontal (píxels del contingut central). */
  to: number;
}
const DROP: Record<Drop['kind'], Sprite> = { estrella: ESTRELLA, caramel: CARAMEL, regalet: REGALET, caca: CACA, regal: REGAL };
export const isDark = (scene: TioLook['scene']) => scene === 'nit';

/**
 * Decorats (línies d'1 unitat com el tió). Els elements es col·loquen als costats del tió,
 * relatius al contingut central (`ox`), i se n'afegeixen més com més ampla és l'escena.
 * Neu: flocs que cauen a poc a poc · Nit: estrelles que fan pampallugues i un estel fugaç.
 * Moviment reduït: tot quiet.
 */
function Backdrop({ scene, w, ox }: { scene: TioLook['scene']; w: number; ox: number }) {
  const reduce = useReducedMotion();
  const night = scene === 'nit';
  const line = night ? '#FFFFFF' : INK;
  const fill = night ? INK : '#FFFFFF';
  const P = ({ s, x, y }: { s: Sprite; x: number; y: number }) => <Pix sprite={s} x={Math.round(x)} y={Math.round(y)} color={line} fill={fill} />;
  const room = (x: number, width: number) => x >= -width * 0.5 && x + width * 0.5 <= w; // només si hi cap (almenys la meitat)
  const seeded = (n: number, seed: number, y0: number, y1: number) =>
    Array.from({ length: n }, (_, i) => ({ x: (i * 37 + seed * 11) % Math.max(1, Math.floor(w)), y: y0 + ((i * 23 + seed * 7) % Math.max(1, y1 - y0)), i }));
  return (
    <g>
      <rect width={w} height={SCENE_H} fill={night ? INK : '#FFFFFF'} />

      {/* La dreta queda lliure a tots els fons: és on caga el tió. Decorats a l'esquerra i a dalt; més a l'esquerra si l'escena és ampla. */}
      {scene === 'casa' && (
        <>
          <P s={FINESTRA} x={ox} y={1} />
          <P s={QUADRE} x={ox + 24} y={1} />
          <P s={RELLOTGE} x={ox + 37} y={2} />
          <P s={AVET_TEST} x={ox + 1} y={FLOOR - AVET_TEST.length} />
          {room(ox - 14, 10) && <P s={QUADRE} x={ox - 14} y={6} />}
          {room(ox - 14, 11) && <P s={AVET_TEST} x={ox - 14} y={FLOOR - AVET_TEST.length} />}
        </>
      )}

      {scene === 'bosc' && (
        <>
          <P s={PI_GRAN} x={ox} y={FLOOR - PI_GRAN.length} />
          {room(ox - 8, 7) && <P s={BOLET} x={ox - 8} y={FLOOR - BOLET.length} />}
          <P s={OCELL} x={ox + 26} y={2} />
          <P s={OCELL} x={ox + 33} y={4} />
          {room(ox - 20, 11) && <P s={PI_MITJA} x={ox - 20} y={FLOOR - PI_MITJA.length} />}
          {room(ox - 28, 7) && <P s={PI_PETIT} x={ox - 28} y={FLOOR - PI_PETIT.length} />}
          {room(ox - 38, 9) && <P s={ROCA} x={ox - 38} y={FLOOR - ROCA.length} />}
        </>
      )}

      {scene === 'neu' && (
        <>
          {seeded(Math.round(w / 6), 1, 0, FLOOR - 3).map((f) =>
            reduce ? (
              <P key={f.i} s={FLOC} x={f.x} y={f.y} />
            ) : (
              <motion.g key={f.i} initial={{ y: f.y - FLOOR }} animate={{ y: [f.y - FLOOR, f.y] }} transition={{ duration: 9 + (f.i % 5), repeat: Infinity, ease: 'linear', delay: -(f.i % 7) }}>
                <P s={FLOC} x={f.x} y={0} />
              </motion.g>
            ),
          )}
          <P s={NINOT} x={ox + 1} y={FLOOR - NINOT.length} />
          {room(ox - 16, 14) && <P s={MUNT} x={ox - 16} y={FLOOR - MUNT.length} />}
          {room(ox - 30, 11) && <P s={NINOT} x={ox - 28} y={FLOOR - NINOT.length} />}
        </>
      )}

      {scene === 'nit' && (
        <>
          {seeded(Math.round(w / 5), 3, 1, FLOOR - 14).map((st) => (
            <motion.rect
              key={st.i}
              x={st.x}
              y={st.y}
              width="1"
              height="1"
              fill="#FFFFFF"
              animate={reduce || st.i % 3 ? undefined : { opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.6 + (st.i % 4) * 0.4, repeat: Infinity, delay: (st.i % 5) * 0.3 }}
            />
          ))}
          <P s={LLUNA} x={ox + 38} y={1} />
          {!reduce && (
            <motion.g initial={{ x: -12, opacity: 0 }} animate={{ x: [-12, w + 12], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 7, ease: 'easeIn' }}>
              <P s={ESTEL} x={0} y={5} />
            </motion.g>
          )}
          <P s={CASETA} x={ox} y={FLOOR - CASETA.length} />
          {room(ox - 11, 9) && <P s={CASETA_PETITA} x={ox - 11} y={FLOOR - CASETA_PETITA.length} />}
          {room(ox - 26, 13) && <P s={CASETA} x={ox - 26} y={FLOOR - CASETA.length} />}
        </>
      )}

      <rect x={0} y={FLOOR} width={w} height="1" fill={line} />
    </g>
  );
}

function Tio({ look, mood, hit, blink, happy }: { look: TioLook; mood: Mood; hit: boolean; blink: boolean; happy: number }) {
  const m = MANTES[look.manta] ?? MANTES[0];
  // Nit: en negatiu (contorn blanc, interior negre; la manta negra passa a blanca).
  const night = look.scene === 'nit';
  const line = night ? '#FFFFFF' : INK;
  const body = night ? INK : '#FFFFFF';
  const outline = mood === 'sleep' ? TIO_SLEEP : hit ? TIO_HIT : mood === 'chew' ? TIO_CHEW : blink ? TIO_BLINK : FACES[happy] ?? TIO_IDLE;
  return (
    <g transform={`translate(${TX} ${TY}) scale(${TIO_SCALE})`}>
      <Pix sprite={TIO_FILL} color={body} />
      <Pix sprite={PATTERNS[m.id]} color={line} />
      <Pix sprite={outline} color={line} />
    </g>
  );
}

/**
 * El pal (esbós) com a cursor: el nus de dalt a l'esquerra és la punta (on és el punter);
 * gira al voltant del mànec (a baix a la dreta). Mida 1:1 amb l'escena (mateix gruix de línia que el tió).
 */
const PAL_W = PAL[0].length;
const PAL_H = PAL.length;
const PAL_TIP = { x: 1.5, y: 1.5 };
const PAL_GRIP = { x: PAL_W - 1.5, y: PAL_H - 1.5 };

/** `flip`: el nus sempre mira cap al tió (a l'esquerra del tió, s'emmiralla). */
/** Mida del pal respecte de l'escena (una mica més petit que 1:1). */
const PAL_SCALE = 0.8;

export function StickCursor({ x, y, px: scenePx, strikeKey, visible, flip, night }: { x: number; y: number; px: number; strikeKey: number; visible: boolean; flip: boolean; night: boolean }) {
  const px = scenePx * PAL_SCALE;
  const reduce = useReducedMotion();
  const swing = useAnimationControls();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) return;
    // Pica: el nus baixa cap al tió (gir ràpid al voltant del mànec) i torna amb spring.
    const d = flip ? 1 : -1;
    swing.stop();
    swing.set({ rotate: 0 });
    swing
      .start({ rotate: 48 * d, transition: { duration: 0.07, ease: 'easeIn' } })
      .then(() => swing.start({ rotate: 0, transition: { type: 'spring', bounce: 0.45, duration: 0.45 } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strikeKey, reduce, swing]);
  const w = PAL_W * px;
  const h = PAL_H * px;
  const tipX = flip ? PAL_W - PAL_TIP.x : PAL_TIP.x;
  const gripX = flip ? PAL_W - PAL_GRIP.x : PAL_GRIP.x;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-20 transition-opacity duration-150"
      style={{ transform: `translate(${x - tipX * px}px, ${y - PAL_TIP.y * px}px)`, opacity: visible ? 1 : 0 }}
    >
      <motion.div animate={swing} initial={{ rotate: 0 }} style={{ width: w, height: h, originX: gripX / PAL_W, originY: PAL_GRIP.y / PAL_H }}>
        <svg viewBox={`0 0 ${PAL_W} ${PAL_H}`} width={w} height={h} shapeRendering="crispEdges" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
          <Pix sprite={PAL} color={night ? '#FFFFFF' : INK} fill={night ? INK : '#FFFFFF'} />
        </svg>
      </motion.div>
    </div>
  );
}

interface Props {
  look: TioLook;
  mood?: Mood;
  hitKey?: number;
  drops?: Drop[];
  /** Cop: `true` si ha encertat el tió (l'actiu s'ha d'encertar i a vegades esquiva; el tranquil, sempre). `dodged`: l'ha esquivat. */
  onHit?: (onTio: boolean, dodged?: boolean) => void;
  /** Felicitat (0–4): canvia la cara. */
  happy?: number;
  /** Receptor: tocar el regal que ha caigut. */
  onGift?: () => void;
  /** Marca invisible a la boca del tió (destí del menjar que hi vola). */
  mouthRef?: Ref<HTMLSpanElement>;
  children?: ReactNode;
  label: string;
  className?: string;
}

export default function Scene({ look, mood = 'idle', hitKey = 0, drops = [], onHit, onGift, mouthRef, children, label, className = '', happy = 2 }: Props) {
  const reduce = useReducedMotion();
  const body = useAnimationControls();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [blink, setBlink] = useState(false);
  const [hit, setHit] = useState(false);
  const [ptr, setPtr] = useState({ x: 0, y: 0, on: false, touch: false });
  const [strike, setStrike] = useState(0);
  const firstHit = useRef(true);
  // Tió actiu: sempre es mou d'un costat a l'altre i s'ha d'encertar (amb moviment reduït, salts curts sense rebot).
  // Esquiva ~30 % dels cops que l'encerten, mai més de 2 seguits: es nota viu però no frustra.
  const [dx, setDx] = useState(0);
  const active = look.mode === 'actiu';
  const dodges = useRef(0);
  const DODGE_P = 0.3;
  const DODGE_MAX_ROW = 2;
  useEffect(() => {
    if (!active) return setDx(0);
    let t = 0;
    const move = () => {
      setDx((d) => {
        let n = Math.round(-9 + Math.random() * 17);
        if (Math.abs(n - d) < 5) n = d > 0 ? n - 7 : n + 7;
        return Math.max(-10, Math.min(8, n));
      });
      t = window.setTimeout(move, 700 + Math.random() * 700);
    };
    t = window.setTimeout(move, 500);
    return () => window.clearTimeout(t);
  }, [active]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        window.setTimeout(() => setBlink(false), 140);
        loop();
      }, 2800 + Math.random() * 2200);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (firstHit.current) {
      firstHit.current = false;
      return;
    }
    setHit(true);
    const t = window.setTimeout(() => setHit(false), 260);
    if (!reduce) {
      body.set({ scaleY: 0.85, scaleX: 1.06 });
      body.start({ scaleY: 1, scaleX: 1, transition: { type: 'spring', bounce: 0.5, duration: 0.45 } });
    }
    return () => window.clearTimeout(t);
  }, [hitKey, reduce, body]);

  // Alçada fixa, amplada estirada (mínim una mica menys que el contingut central).
  // Mai no es retalla pels costats: si l'espai és ample, s'estira l'amplada; si és estret, s'hi afegeix cel per dalt
  // (el tió i el terra queden sempre a baix).
  const aspect = size.h > 0 ? size.w / size.h : SCENE_W / SCENE_H;
  const wide = aspect >= SCENE_W / SCENE_H;
  const vbW = wide ? SCENE_H * aspect : SCENE_W;
  const vbH = wide ? SCENE_H : SCENE_W / aspect;
  const ox = (vbW - SCENE_W) / 2;
  const oy = vbH - SCENE_H;
  const px = size.h > 0 ? size.h / vbH : 6;
  const toScreen = (x: number, y: number) => ({ x: (ox + x) * px, y: (oy + y) * px });
  const tioCenter = toScreen(TX + dx + TIO_W / 2, 0).x;
  const night = look.scene === 'nit';
  /** Vora dreta visible, en coordenades del contingut (l'escena pot estar retallada en pantalles estretes). */
  const visibleRight = vbW - ox;
  const mouth = toScreen(TX + dx + 10, TY + 16);

  const local = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onHit || e.button !== 0) return;
    const p0 = local(e);
    const r0 = toScreen(TX + dx, TY);
    let onTio = !active || (p0.x >= r0.x - 4 * px && p0.x <= r0.x + (TIO_W + 4) * px && p0.y >= r0.y - 4 * px && p0.y <= r0.y + (TIO_H + 4) * px);
    let dodged = false;
    if (active && onTio) {
      if (dodges.current < DODGE_MAX_ROW && Math.random() < DODGE_P) {
        dodged = true;
        onTio = false;
        dodges.current += 1;
        setDx((d) => (d > -1 ? -10 : 8)); // salta cap a l'altre costat
      } else dodges.current = 0;
    }
    setPtr({ ...local(e), on: true, touch: e.pointerType !== 'mouse' });
    setStrike((k) => k + 1);
    onHit(onTio, dodged);
  };
  useEffect(() => {
    if (!ptr.touch || !ptr.on) return;
    const t = window.setTimeout(() => setPtr((p) => ({ ...p, on: false })), 700);
    return () => window.clearTimeout(t);
  }, [ptr.touch, ptr.on, strike]);

  const gift = drops.find((d) => d.kind === 'regal');
  const giftX = gift ? Math.max(TX + TIO_W - 6, Math.min(gift.to, visibleRight - REGAL[0].length - 1)) : 0;
  const giftBox = gift ? { ...toScreen(giftX, FLOOR - REGAL.length), w: REGAL[0].length * px, h: REGAL.length * px } : null;

  return (
    <div
      ref={box}
      className={`relative h-full overflow-hidden ${className}`}
      style={{ cursor: onHit ? 'none' : undefined, touchAction: 'manipulation' }}
      onPointerDown={onDown}
      onPointerMove={(e) => onHit && e.pointerType === 'mouse' && setPtr({ ...local(e), on: true, touch: false })}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPtr((p) => ({ ...p, on: false }))}
    >
      <svg viewBox={`0 ${-oy} ${vbW} ${vbH}`} preserveAspectRatio="xMidYMid meet" shapeRendering="crispEdges" className="absolute inset-0 block h-full w-full select-none" role="img" aria-label={label}>
        <rect x={0} y={-oy} width={vbW} height={oy + 1} fill={look.scene === 'nit' ? INK : '#FFFFFF'} />
        <Backdrop scene={look.scene} w={vbW} ox={ox} />
        <g transform={`translate(${ox} 0)`}>
          <g style={{ transform: `translateX(${dx}px)`, transition: `transform ${reduce ? '120ms linear' : '450ms cubic-bezier(0.34, 1.3, 0.64, 1)'}` }}>
            <motion.g animate={body} style={{ originX: 0.5, originY: 1, transformBox: 'fill-box' }}>
              <Tio look={look} mood={mood} hit={hit} blink={blink} happy={happy} />
            </motion.g>
          </g>
          <AnimatePresence>
            {drops.map((d) => {
              const sp = DROP[d.kind];
              const big = d.kind === 'regal';
              const land = FLOOR - sp.length;
              const to = Math.max(TX + TIO_W - 6, Math.min(d.to, visibleRight - sp[0].length - 1));
              return (
                <motion.g
                  key={d.id}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: TX + 26, y: TY + 13 }}
                  animate={reduce ? { opacity: 1, x: to, y: land } : { opacity: 1, x: [TX + 26, (TX + 26 + to) / 2, to], y: [TY + 13, big ? 0 : TY - 2, land] }}
                  exit={{ opacity: 0, transition: { duration: 0.4 } }}
                  transition={reduce ? { duration: 0.25 } : { duration: big ? 0.8 : 0.55, ease: [0.25, 0.1, 0.25, 1] }}
                >
                  <Pix sprite={sp} color={night ? '#FFFFFF' : INK} fill={night ? INK : '#FFFFFF'} />
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>

      {/* El regal es pot tocar: «Toca el regal!» a sobre, amb un salt suau per indicar-ho */}
      {gift && onGift && giftBox && (
        <motion.button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onGift}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.85 }}
          aria-label="Obre el regal"
          className="absolute z-30 cursor-pointer outline-none"
          style={{ left: giftBox.x - 8, top: giftBox.y - 8, width: giftBox.w + 16, height: giftBox.h + 16 }}
        >
          <span className="absolute inset-x-0 bottom-full mb-1 flex justify-center">
            <motion.span
              className="whitespace-nowrap bg-red px-2.5 py-1 font-pixel text-[13px] text-white sm:text-[15px]"
              animate={reduce ? {} : { y: [0, -5, 0] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            >
              Toca el regal! ↓
            </motion.span>
          </span>
        </motion.button>
      )}

      {mouthRef && <span ref={mouthRef} aria-hidden className="pointer-events-none absolute h-px w-px" style={{ left: mouth.x, top: mouth.y }} />}
      {children}
      {onHit && <StickCursor x={ptr.x} y={ptr.y} px={px} strikeKey={strike} visible={ptr.on} flip={ptr.x < tioCenter} night={look.scene === 'nit'} />}
    </div>
  );
}
