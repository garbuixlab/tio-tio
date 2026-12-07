/*
 * L'esborrany del regal es guarda al navegador perquè no es perdi en recarregar o tornar enrere.
 * Quan s'envia (es copia o es comparteix l'enllaç) queda marcat com a enviat: el pròxim «Comença» parteix de zero.
 * Si es torna a editar abans, deixa de ser enviat i es conserva.
 */
import { useCallback, useEffect, useState } from 'react';
import { EMPTY_GIFT, type Gift } from './model';

const KEY = 'tio:draft:v3';
const SENT_KEY = 'tio:draft:sent';

/** Marca l'esborrany com a enviat. */
export function markSent() {
  try {
    localStorage.setItem(SENT_KEY, '1');
  } catch {
    /* ignora */
  }
}

function takeSent() {
  try {
    const sent = localStorage.getItem(SENT_KEY) === '1';
    localStorage.removeItem(SENT_KEY);
    return sent;
  } catch {
    return false;
  }
}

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
  const update = useCallback((patch: Partial<Gift>) => {
    takeSent(); // editar-lo vol dir que encara no és el definitiu
    setGift((g) => ({ ...g, ...patch }));
  }, []);
  /** Comença un regal: si l'últim ja es va enviar, en blanc; si no, continua l'esborrany. */
  const startNew = useCallback(() => {
    if (takeSent()) setGift(EMPTY_GIFT);
  }, []);
  /** Regal en blanc: esborra el text i torna als valors inicials. */
  const reset = useCallback(() => {
    takeSent();
    setGift(EMPTY_GIFT);
  }, []);
  return [gift, update, startNew, reset] as const;
}
