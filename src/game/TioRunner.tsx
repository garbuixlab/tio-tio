/*
 * «Salta, tió!»: joc tipus dinosaure de Chrome, dins l'espai del tió (sense finestra a part).
 * El tió mira a la dreta i salta elements de Nadal, cada cop més de pressa.
 * Tot es dibuixa a la mateixa escala que el tió (línies de 2 px d'art): els obstacles es dupliquen (1 px → 2×2).
 * Control: espai / ↑ / clic / toc (respon en prémer). Esc o «Surt» per tornar. Rècord desat al navegador.
 * Nit: en negatiu. Moviment reduït: sense sacsejada en xocar.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { MANTES } from '../lib/model';
import { PATTERNS } from '../pixel/tio';
import { CACA, NINOT, PI_MITJA, REGAL, REGALET, TIO_FILL, TIO_HIT, TIO_IDLE, type Sprite } from '../pixel/sprites';

/** Alçada del món (unitats d'art del tió); l'amplada surt de l'espai disponible. */
const WORLD_H = 140;
const GROUND = WORLD_H - 18;
const TIO_X = 24;
/** Física en unitats d'art per segon. */
const GRAVITY = 1050;
const JUMP_V = -305;
const SPEED0 = 170;
const SPEED_MAX = 480;
const BEST_KEY = 'tio.joc.rècord';

type Layer = { sprite: Sprite; color: string; fill?: string };

/** Prerenderitza capes en un canvas; `dup` = 2 per als sprites d'1 px (mateix gruix de línia que el tió). */
function bake(layers: Layer[], dup = 1): HTMLCanvasElement {
  const w = Math.max(...layers.map((l) => l.sprite[0].length));
  const h = Math.max(...layers.map((l) => l.sprite.length));
  const c = document.createElement('canvas');
  c.width = w * dup;
  c.height = h * dup;
  const ctx = c.getContext('2d')!;
  for (const l of layers)
    l.sprite.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const col = ch === '#' ? l.color : ch === 'w' ? l.fill : undefined;
        if (!col) return;
        ctx.fillStyle = col;
        ctx.fillRect(x * dup, y * dup, dup, dup);
      }),
    );
  return c;
}

/** Obstacles: els tres primers des del principi; el regal gran i el ninot, més endavant. */
const OBSTACLES: { sprite: Sprite; name: string }[] = [
  { sprite: CACA, name: 'una caca' },
  { sprite: REGALET, name: 'un regal' },
  { sprite: PI_MITJA, name: 'un avet' },
  { sprite: REGAL, name: 'un regal' },
  { sprite: NINOT, name: 'un ninot de neu' },
];

type Phase = 'ready' | 'play' | 'over';

export default function TioRunner({ manta, night, onExit }: { manta: number; night: boolean; onExit: () => void }) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0);
  const [hitBy, setHitBy] = useState('');
  const state = useRef({ y: 0, vy: 0, speed: SPEED0, dist: 0, obs: [] as { x: number; kind: number }[], nextGap: 200, t: 0, shake: 0, phase: 'ready' as Phase, worldW: 300 });

  const ink = night ? '#FFFFFF' : '#111111';
  const paper = night ? '#111111' : '#FFFFFF';

  const art = useRef<{ tio: HTMLCanvasElement; tioHit: HTMLCanvasElement; obs: HTMLCanvasElement[] } | null>(null);
  useEffect(() => {
    const pat = PATTERNS[(MANTES[manta] ?? MANTES[0]).id];
    art.current = {
      tio: bake([{ sprite: TIO_FILL, color: paper }, { sprite: pat, color: ink }, { sprite: TIO_IDLE, color: ink }]),
      tioHit: bake([{ sprite: TIO_FILL, color: paper }, { sprite: pat, color: ink }, { sprite: TIO_HIT, color: ink }]),
      obs: OBSTACLES.map((o) => bake([{ sprite: o.sprite, color: ink, fill: paper }], 2)),
    };
  }, [manta, ink, paper]);

  const reset = () => {
    Object.assign(state.current, { y: 0, vy: 0, speed: SPEED0, dist: 0, obs: [], nextGap: 200, t: 0, shake: 0 });
    setScore(0);
  };

  /** Prémer = saltar (i començar o tornar a començar). */
  const press = useCallback(() => {
    const s = state.current;
    if (s.phase === 'over') {
      reset();
      s.phase = 'play';
      setPhase('play');
      return;
    }
    if (s.phase === 'ready') {
      s.phase = 'play';
      setPhase('play');
    }
    if (s.y === 0) {
      s.vy = JUMP_V;
      navigator.vibrate?.(8);
    }
  }, []);

  useEffect(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onExit();
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'Enter') {
        e.preventDefault();
        press();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [press, onExit]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = state.current;
      const cv = canvas.current;
      const a = art.current;
      if (cv && a) {
        const dpr = window.devicePixelRatio || 1;
        const cw = cv.clientWidth;
        const ch = cv.clientHeight;
        if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
          cv.width = Math.round(cw * dpr);
          cv.height = Math.round(ch * dpr);
        }
        // Escala entera de píxel d'art → píxels de pantalla (línies nítides i iguals per a tot).
        const k = Math.max(1, Math.floor(cv.height / WORLD_H));
        s.worldW = cv.width / k;
        const offY = cv.height - WORLD_H * k;

        if (s.phase === 'play') {
          s.t += dt;
          s.speed = Math.min(SPEED_MAX, SPEED0 + s.t * 9);
          s.dist += s.speed * dt;
          s.vy += GRAVITY * dt;
          s.y = Math.min(0, s.y + s.vy * dt);
          if (s.y === 0) s.vy = 0;
          s.obs.forEach((o) => (o.x -= s.speed * dt));
          s.obs = s.obs.filter((o) => o.x > -60);
          s.nextGap -= s.speed * dt;
          if (s.nextGap <= 0) {
            const hard = s.t > 20;
            const kind = Math.floor(Math.random() * (hard ? 5 : 3));
            s.obs.push({ x: s.worldW + 10, kind });
            if (hard && Math.random() < 0.22) s.obs.push({ x: s.worldW + 10 + a.obs[kind].width + 4, kind: 0 });
            s.nextGap = s.speed * (0.7 + Math.random() * 0.9) + 60;
          }
          // Xoc: caixes una mica més petites que el dibuix (just i perdonador).
          const tw = a.tio.width;
          const th = a.tio.height;
          const tb = { x0: TIO_X + tw * 0.22, x1: TIO_X + tw * 0.78, y0: GROUND + s.y - th * 0.82, y1: GROUND + s.y };
          for (const o of s.obs) {
            const img = a.obs[o.kind];
            const ob = { x0: o.x + 3, x1: o.x + img.width - 3, y0: GROUND - img.height + 3, y1: GROUND };
            if (tb.x0 < ob.x1 && tb.x1 > ob.x0 && tb.y0 < ob.y1 && tb.y1 > ob.y0) {
              s.phase = 'over';
              s.shake = reduce ? 0 : 0.25;
              setPhase('over');
              setHitBy(OBSTACLES[o.kind].name);
              navigator.vibrate?.([40, 40, 80]);
              const sc = Math.floor(s.dist / 20);
              setBest((b) => {
                const nb = Math.max(b, sc);
                window.localStorage.setItem(BEST_KEY, String(nb));
                return nb;
              });
              break;
            }
          }
          setScore(Math.floor(s.dist / 20));
        }
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);

        const ctx = cv.getContext('2d')!;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.save();
        ctx.translate(s.shake > 0 ? Math.round(Math.sin(s.shake * 80) * k * 2) : 0, offY);
        ctx.fillStyle = ink;
        // Terra (2 px d'art, com les línies del tió) i marques que passen.
        ctx.fillRect(0, GROUND * k, cv.width, 2 * k);
        const span = s.worldW + 40;
        for (let i = 0; i < Math.ceil(s.worldW / 18); i++) {
          const x = Math.round(((((i * 53 - s.dist) % span) + span) % span) - 20);
          ctx.fillRect(x * k, (GROUND + 6 + (i % 3) * 4) * k, (2 + (i % 2) * 2) * k, 2 * k);
        }
        for (const o of s.obs) {
          const img = a.obs[o.kind];
          ctx.drawImage(img, Math.round(o.x) * k, (GROUND - img.height) * k, img.width * k, img.height * k);
        }
        // El tió mira a la dreta (sprite emmirallat); bot de córrer quan és a terra.
        const img = s.phase === 'over' ? a.tioHit : a.tio;
        const bob = s.phase === 'play' && s.y === 0 ? (Math.floor(s.dist / 14) % 2) * 2 : 0;
        ctx.save();
        ctx.translate((TIO_X + img.width) * k, Math.round(GROUND + s.y - img.height - bob) * k);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, img.width * k, img.height * k);
        ctx.restore();
        ctx.restore();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduce, ink, paper]);

  const pad = (n: number) => String(n).padStart(5, '0');
  const muted = night ? 'text-white/60' : 'text-muted';
  return (
    <div className={`absolute inset-0 select-none ${night ? 'bg-ink text-white' : 'bg-white text-ink'}`} style={{ touchAction: 'manipulation' }} onPointerDown={(e) => e.button === 0 && press()}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-label="Joc: el tió salta elements de Nadal" role="img" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-3 py-2.5 font-pixel text-[15px] tabular-nums">
        <span className={muted}>Rècord {pad(best)}</span>
        <span className="flex items-center gap-3">
          {pad(score)}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onExit}
            className={`pointer-events-auto h-9 rounded-full px-3.5 font-sans text-[13px] font-medium transition-transform active:scale-[0.96] ${night ? 'bg-white/15' : 'bg-soft'}`}
          >
            Surt
          </button>
        </span>
      </div>
      {/* Avisos a dalt, sota el marcador: mai no toquen el tió (que corre a baix) */}
      {phase !== 'play' && (
        <div className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center gap-1 px-4 text-center sm:top-16">
          {phase === 'over' ? (
            <>
              <p className="font-pixel text-[22px] text-red">Ai! Has xocat amb {hitBy}.</p>
              <p className={`text-[13px] ${muted}`}>Prem espai o toca per tornar-hi.</p>
            </>
          ) : (
            <>
              <p className="font-pixel text-[24px]">Salta, tió!</p>
              <p className={`text-[13px] ${muted}`}>Prem espai o toca per saltar. Cada cop anirà més de pressa.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
