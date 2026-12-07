/*
 * El regal del disseny (Group 82.svg) partit en dues peces —tapa i capsa— per poder-lo obrir.
 * Coordenades copiades del SVG original.
 */
import { motion, useReducedMotion } from 'framer-motion';

type R = readonly [number, number, number, number];

const LID: R[] = [
  [0, 14, 50.87, 2.8],
  [0, 25.2, 50.87, 2.8],
  [0, 16.8, 2.8, 8.4],
  [48.07, 16.8, 2.8, 8.4],
  [15.87, 16.8, 2.8, 8.87],
  [32.2, 16.8, 2.8, 8.87],
  // llaç
  [10.73, 8.4, 2.8, 2.8],
  [38.73, 8.4, 2.8, 2.8],
  [24.73, 11.2, 2.8, 2.8],
  [19.13, 2.8, 2.8, 2.8],
  [30.33, 2.8, 2.8, 2.8],
  [7.93, 2.8, 2.8, 5.6],
  [41.53, 2.8, 2.8, 5.6],
  [21.93, 5.6, 2.8, 5.6],
  [27.53, 5.6, 2.8, 5.6],
  [13.53, 11.2, 8.4, 2.8],
  [30.33, 11.2, 8.4, 2.8],
  [10.73, 0, 8.4, 2.8],
  [33.13, 0, 8.4, 2.8],
];

const BODY: R[] = [
  // vora de dalt de la capsa (tapada per la tapa quan és tancada; es veu en obrir-la)
  [2.8, 25.2, 45.27, 2.8],
  [2.8, 53.2, 45.27, 2.8],
  [2.8, 25.2, 2.8, 28],
  [45.27, 25.2, 2.8, 28],
  [11.2, 28, 2.8, 25.2],
  [24.73, 28, 2.8, 25.2],
  [36.87, 28, 2.8, 25.2],
];

const rects = (rs: R[]) => rs.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill="#FF716C" />);

/** Capsa que tremola i després obre la tapa (open=true). */
export default function GiftBox({ open, className = '', tight = false }: { open: boolean; className?: string; tight?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox={tight ? '0 0 51 56' : '-10 -40 71 96'} className={`pixelated overflow-visible ${className}`} aria-hidden>
      <rect x="2.8" y="28" width="45.27" height="25.2" fill="#FFF8EB" />
      <g>{rects(BODY)}</g>
      <motion.g
        style={{ originX: '50%', originY: '100%' }}
        initial={false}
        animate={open ? (reduce ? { opacity: 0 } : { y: -34, x: 14, rotate: 24, opacity: [1, 1, 0] }) : { y: 0, x: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.2, 0.9, 0.3, 1] }}
      >
        <rect x="0" y="16.8" width="50.87" height="8.4" fill="#FFF8EB" />
        {rects(LID)}
      </motion.g>
    </svg>
  );
}
