/* Router mínim amb History API: «/» portada · «/crea» configura · «/postal» resultat · «/t#…» qui rep. */
import { useEffect, useState } from 'react';

export type Route = 'home' | 'crea' | 'postal' | 'rep';

const parse = (): Route => {
  const p = window.location.pathname.replace(/\/$/, '');
  if (p === '/t') return 'rep';
  if (p === '/crea') return 'crea';
  if (p === '/postal') return 'postal';
  return 'home';
};

export function navigate(to: string, replace = false) {
  if (replace) window.history.replaceState(null, '', to);
  else window.history.pushState(null, '', to);
  window.dispatchEvent(new Event('app:navigate'));
  window.scrollTo({ top: 0 });
}

export function useRoute(): Route {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const on = () => setR(parse());
    window.addEventListener('popstate', on);
    window.addEventListener('app:navigate', on);
    window.addEventListener('hashchange', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('app:navigate', on);
      window.removeEventListener('hashchange', on);
    };
  }, []);
  return r;
}
