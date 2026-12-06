/* Peu de pàgina: logo de Garbuix, informació i enllaç a Rumia. */
import { GARBUIX_SRC } from '../lib/model';

export const RUMIA_URL = 'https://rumia.site';

export default function Footer({ className = '' }: { className?: string }) {
  return (
    <footer className={`bg-[#7E1A36] text-white ${className}`}>
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-5 pb-[env(safe-area-inset-bottom)]">
        <img src={GARBUIX_SRC} alt="Garbuix" className="h-5 w-auto brightness-0 invert" draggable={false} />
        <p className="text-[14px]">
          Altres projectes:{' '}
          <a href={RUMIA_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline-offset-4 hover:underline">
            Rumia
          </a>
        </p>
      </div>
    </footer>
  );
}
