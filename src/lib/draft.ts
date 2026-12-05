/* L'esborrany del regal es guarda al navegador perquè no es perdi en recarregar o tornar enrere. */
import { useCallback, useEffect, useState } from 'react';
import { EMPTY_GIFT, type Gift } from './model';

const KEY = 'tio:draft:v3';

function load(): Gift {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...EMPTY_GIFT, ...(JSON.parse(raw) as Partial<Gift>) };
  } catch {
    /* sense emmagatzematge: comencem de zero */
  }
  return EMPTY_GIFT;
}

export function useDraft() {
  const [gift, setGift] = useState<Gift>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(gift));
    } catch {
      /* ignora */
    }
  }, [gift]);
  const update = useCallback((patch: Partial<Gift>) => setGift((g) => ({ ...g, ...patch })), []);
  return [gift, update] as const;
}
