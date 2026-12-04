/*
 * Enllaç del tió: tota la configuració va codificada al fragment (#), sense servidor.
 * El fragment no s'envia mai al servidor; el regal només el veu qui té l'enllaç.
 * Format: /t#<base64url(JSON)>. Tot es valida en llegir-lo (mai no es confia en l'enllaç).
 */
import { TITLE_MAX, FOOD_MAX, FOODS, IMAGE_MAX_CHARS, IMAGES_MAX, MANTES, MESSAGE_MAX, MODES, SCENES, type Food, type Mode, type SharedTio } from './model';

const toB64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64Url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
};

/** Només http(s): res de javascript:, data:… */
export function safeUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Imatge pujada (data:image/jpeg|webp|png en base64, amb mida màxima) o enllaç http(s). */
export function safeImage(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw) return undefined;
  if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(raw)) return raw.length <= IMAGE_MAX_CHARS ? raw : undefined;
  return safeUrl(raw);
}

export function encodeTio(t: SharedTio): string {
  const compact = {
    v: 2,
    s: t.scene,
    m: t.manta,
    o: t.mode === 'actiu' ? 1 : 0,
    a: t.ate.slice(0, FOOD_MAX),
    h: t.gift.title || undefined,
    u: t.gift.url || undefined,
    i: t.gift.images.length ? t.gift.images.slice(0, IMAGES_MAX) : undefined,
    t: t.gift.message,
  };
  return toB64Url(JSON.stringify(compact));
}

export function decodeTio(hash: string): SharedTio | null {
  try {
    const o = JSON.parse(fromB64Url(hash.replace(/^#/, ''))) as Record<string, unknown>;
    if (o.v !== 1 && o.v !== 2) return null;
    const scene = SCENES.includes(o.s as never) ? (o.s as SharedTio['scene']) : 'casa';
    const manta = Number.isInteger(o.m) && (o.m as number) >= 0 && (o.m as number) < MANTES.length ? (o.m as number) : 0;
    const mode: Mode = o.o === 1 ? MODES[1] : MODES[0];
    const ate = Array.isArray(o.a) ? (o.a.filter((f) => FOODS.includes(f as Food)) as Food[]).slice(0, FOOD_MAX) : [];
    const message = typeof o.t === 'string' ? o.t.slice(0, MESSAGE_MAX) : '';
    const title = typeof o.h === 'string' ? o.h.slice(0, TITLE_MAX) : undefined;
    const url = safeUrl(typeof o.u === 'string' ? o.u : undefined);
    // v1 portava una sola imatge (cadena); v2, una llista.
    const rawImages = Array.isArray(o.i) ? o.i : o.i ? [o.i] : [];
    const images = rawImages.map(safeImage).filter((x): x is string => !!x).slice(0, IMAGES_MAX);
    if (!title && !message && !url && !images.length) return null;
    return { scene, manta, mode, ate, gift: { title: title || undefined, url, images, message } };
  } catch {
    return null;
  }
}

export const linkFor = (t: SharedTio) => `${window.location.origin}/t#${encodeTio(t)}`;
