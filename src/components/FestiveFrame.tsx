/*
 * Marc blau amb acabat nadalenc (en píxels): vora blava, una garlanda de punts al llarg de la vora,
 * flocs als quatre cantons i un llaç coral a dalt. El contingut va a dins.
 */
import type { ReactNode } from 'react';
import { runsPath } from './PixelArt';

const BLUE = '#A9D6EF';

const FLAKE = ['..#..', '#.#.#', '.###.', '#.#.#', '..#..'];
const BOW = ['.##.....##.', '#..#...#..#', '#...#.#...#', '.#...#...#.', '#...#.#...#', '#..#...#..#', '.##.....##.'];

function Sprite({ rows, color, className = '', style }: { rows: string[]; color: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" className={`absolute ${className}`} style={style} aria-hidden>
      <path d={runsPath(rows)} fill={color} />
    </svg>
  );
}

export default function FestiveFrame({ children, p = 4, className = '' }: { children: ReactNode; p?: number; className?: string }) {
  const b = p * 3; // gruix de la vora blava
  return (
    <div
      className={`relative ${className}`}
      style={{
        padding: b,
        backgroundColor: BLUE,
      }}
    >
      {/* Punts de la garlanda (un píxel blanc cada 3) sobre la vora blava */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `conic-gradient(#fff 0 25%, transparent 0 100%)`,
          backgroundSize: `${p * 3}px ${p * 3}px`,
          backgroundPosition: `${p}px ${p}px`,
        }}
      />
      <div className="relative bg-cream" style={{ padding: p * 2 }}>
        {children}
      </div>
      {/* Flocs als cantons */}
      {[
        { left: -p, top: -p },
        { right: -p, top: -p },
        { left: -p, bottom: -p },
        { right: -p, bottom: -p },
      ].map((pos, i) => (
        <Sprite key={i} rows={FLAKE} color="#FFFFFF" style={{ ...pos, width: p * 5, height: p * 5, background: BLUE }} />
      ))}
      {/* Llaç a dalt */}
      <Sprite rows={BOW} color="#FF716C" className="left-1/2 -translate-x-1/2" style={{ width: p * 11, height: p * 7, top: -p * 4 }} />
    </div>
  );
}
