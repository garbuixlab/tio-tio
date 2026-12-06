/* Router mínim amb History API: «/» portada · «/crea» configura · «/postal» resultat · «/t#…» qui rep. */
import { useEffect, useState } from 'react';

export type Route = 'home' | 'crea' | 'postal' | 'envia' | 'rep';

const parse = (): Route => {
  const p = window.location.pathname.replace(/\/$/, '');
  if (p === '/t') return 'rep';
  if (p === '/crea') return 'crea';
  if (p === '/postal') return 'postal';
  if (p === '/envia') return 'envia';
  return 'home';
};

type NavState = { idx: number; prev: string | null } | null;

const here = () => window.location.pathname + window.location.hash;
const state = (): NavState => window.history.state as NavState;

// La primera entrada de l'app (enllaç directe, recàrrega…) no té pàgina anterior dins l'app.
if (!state()) window.history.replaceState({ idx: 0, prev: null }, '');

/**
 * Navega dins l'app. Si la destinació és just la pàgina anterior, fa «enrere» en lloc d'afegir una entrada:
 * així la fletxa enrere del navegador sempre desfà el camí (postal → editor → portada) i no fa bucles.
 */
/** En canviar de pantalla no es deixa cap camp amb el focus (si no, el mòbil obriria el teclat sol). */
function dropFocus() {
  const a = document.activeElement as HTMLElement | null;
  if (a && a !== document.body) a.blur();
}
if (typeof window !== 'undefined') window.addEventListener('popstate', dropFocus);

export function navigate(to: string, replace = false) {
  dropFocus();
  const st = state();
  if (!replace && st?.prev === to) {
    window.history.back();
    return;
  }
  const next = { idx: replace ? st?.idx ?? 0 : (st?.idx ?? 0) + 1, prev: replace ? st?.prev ?? null : here() };
  if (replace) window.history.replaceState(next, '', to);
  else window.history.pushState(next, '', to);
  window.dispatchEvent(new Event('app:navigate'));
  window.scrollTo({ top: 0 });
}

/**
 * Fletxa «enrere» cap a una pàgina fixa (p. ex. de l'editor sempre a la portada):
 * si `to` és la pàgina anterior, fa enrere de debò; si no, substitueix l'entrada actual per `to`.
 */
export function backTo(to: string) {
  if (state()?.prev === to) window.history.back();
  else navigate(to, true);
}

export function useRoute(): Route {
  const [r, setR] = useState(parse);
  useEffect(() => {
    const on = () => {
      setR(parse());
    };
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
