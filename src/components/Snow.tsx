import { useMemo } from 'react';
import { FLAKE_SRC } from '../lib/model';

/** Flocs de neu (SVG del disseny) caient lentament al fons. Purament decoratiu. */
export default function Snow({ count = 22 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 10 + Math.round(Math.random() * 10);
        return {
          i,
          left: Math.random() * 100,
          size,
          dur: 12 + Math.random() * 14,
          delay: -Math.random() * 26,
          drift: (Math.random() - 0.5) * 80,
          rest: Math.random() * 90,
          opacity: 0.25 + Math.random() * 0.35,
        };
      }),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {flakes.map((f) => (
        <img
          key={f.i}
          src={FLAKE_SRC}
          alt=""
          className="flake pixelated"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              '--dur': `${f.dur}s`,
              '--delay': `${f.delay}s`,
              '--drift': `${f.drift}px`,
              '--rest': `${f.rest}vh`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
