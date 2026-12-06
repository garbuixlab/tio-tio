/*
 * Pixel art sobre retícula: cada «#» d'un sprite és un píxel de `P` px CSS (enter), així tot queda alineat.
 *  - runsPath: converteix un sprite en un sol <path> (trams horitzontals), lleuger encara que sigui gran.
 *  - usePixel: mida del píxel segons la pantalla (sempre un enter, perquè els contorns siguin nets).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TREE, TREE_PERIOD } from '../lib/pixelart';

export function runsPath(rows: readonly string[], ox = 0, oy = 0): string {
  let d = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== '#') {
        x++;
        continue;
      }
      const s = x;
      while (x < row.length && row[x] === '#') x++;
      d += `M${ox + s} ${oy + y}h${x - s}v1h${s - x}z`;
    }
  });
  return d;
}

/** Píxel de la pàgina: ~1/95 de l'amplada (mòbil: 4 px), limitat per l'alçada, entre 3 i 7 px. */
export function usePixel() {
  const calc = () => Math.max(3, Math.min(7, Math.floor(Math.min(window.innerWidth / 95, window.innerHeight / 150))));
  const [p, setP] = useState(calc);
  useEffect(() => {
    const on = () => setP(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return p;
}

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

const TREE_H = TREE.length;

/**
 * Bosc verd (l'arbre del disseny repetit): omple el contenidor amb píxels de mida `p`.
 * Els arbres reposen a baix de tot; si no hi caben sencers, es retallen per dalt.
 */
export function PixelForest({ p, className = '' }: { p: number; className?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const cols = Math.ceil(w / p) + TREE_PERIOD;
  const rows = Math.floor(h / p);
  const top = Math.max(0, TREE_H - rows);
  const tree = runsPath(TREE.slice(top));
  const visible = TREE_H - top;
  const n = Math.ceil(cols / TREE_PERIOD) + 1;
  // Centrat: un arbre al mig de la pantalla.
  const offset = Math.round((Math.ceil(w / p) - (n * TREE_PERIOD - 2)) / 2);
  return (
    <div ref={ref} className={`overflow-hidden ${className || 'relative'}`} aria-hidden>
      {w > 0 && rows > 0 && (
        <svg
          className="absolute bottom-0 left-1/2 -translate-x-1/2"
          width={cols * p}
          height={visible * p}
          viewBox={`0 0 ${cols} ${visible}`}
          shapeRendering="crispEdges"
        >
          <defs>
            <path id="forest-tree" d={tree} />
          </defs>
          {Array.from({ length: n }, (_, i) => (
            <use key={i} href="#forest-tree" x={offset + i * TREE_PERIOD + Math.floor(TREE_PERIOD / 2)} fill="#45B72E" />
          ))}
        </svg>
      )}
    </div>
  );
}
