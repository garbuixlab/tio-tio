/* Peu de pàgina: logo de Garbuix, xarxes de Garbuix i, a la dreta de tot, l'enllaç a Rumia (icones en pixel art, àrea tàctil de 44 px). */
import { GARBUIX_SRC } from '../lib/model';
import { runsPath } from './PixelArt';

export const RUMIA_URL = 'https://rumia.site';

const SOCIAL = [
  {
    label: 'Garbuix a Instagram',
    href: 'https://www.instagram.com/garbuix.lab/',
    icon: ['.#######.', '#.......#', '#.....#.#', '#..###..#', '#..#.#..#', '#..###..#', '#.......#', '#.......#', '.#######.'],
  },
  {
    label: 'Garbuix a X',
    href: 'https://x.com/GarbuixLab',
    icon: ['#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#'],
  },
  {
    label: 'Garbuix a TikTok',
    href: 'https://www.tiktok.com/@somgarbuix',
    icon: ['....##...', '....#.#..', '....#..#.', '....#....', '....#....', '.####....', '#...#....', '#...#....', '.###.....'],
  },
];

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function Footer({ className = '' }: { className?: string }) {
  return (
    <footer className={`bg-[#7E1A36] text-white ${className}`}>
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-2 pb-[max(16px,calc(env(safe-area-inset-bottom)+8px))] px-6 pt-2">
        <img src={GARBUIX_SRC} alt="Garbuix" className="h-5 w-auto shrink-0 brightness-0 invert" draggable={false} />
        <nav aria-label="Garbuix a la xarxa" className="flex items-center">
          {SOCIAL.map((s) => (
            <a key={s.href} href={s.href} {...ext} aria-label={s.label} title={s.label} className="grid h-11 w-11 place-items-center transition-opacity hover:opacity-80 active:scale-95">
              <svg viewBox="0 0 9 9" width={18} height={18} shapeRendering="crispEdges" aria-hidden>
                <path d={runsPath(s.icon)} fill="currentColor" />
              </svg>
            </a>
          ))}
          <a href={RUMIA_URL} {...ext} className="-mr-3 grid h-11 place-items-center pl-2 pr-3 text-[15px] font-semibold underline-offset-4 hover:underline">
            Rumia
          </a>
        </nav>
      </div>
    </footer>
  );
}
