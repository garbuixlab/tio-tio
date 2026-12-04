/*
 * Enllaç del tió: tota la configuració va codificada al fragment (#), sense servidor.
 * El fragment no s'envia mai al servidor; el regal només el veu qui té l'enllaç.
 * Format: /t#<base64url(JSON)>. Tot es valida en llegir-lo (mai no es confia en l'enllaç).
 */
import { BELLY, CODE_MAX, FOODS, IMAGE_MAX_CHARS, MANTES, MESSAGE_MAX, SCENES, type Food, type SharedTio } from './model';

const toB64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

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

/** Imatge: enllaç http(s) o imatge pujada (data:image/jpeg|webp|png en base64, amb mida màxima). */
export function safeImage(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(raw)) return raw.length <= IMAGE_MAX_CHARS ? raw : undefined;
  return safeUrl(raw);
}

export function encodeTio(t: SharedTio): string {
  const compact = {
    v: 1,
    s: t.scene,
    m: t.manta,
    l: t.lights ? 1 : 0,
    c: t.rug ? 1 : 0,
    a: t.ate.slice(0, BELLY),
    u: t.gift.url || undefined,
    i: t.gift.image || undefined,
    k: t.gift.code || undefined,
    t: t.gift.message,
  };
  return toB64Url(JSON.stringify(compact));
}

export function decodeTio(hash: string): SharedTio | null {
  try {
    const o = JSON.parse(fromB64Url(hash.replace(/^#/, ''))) as Record<string, unknown>;
    if (o.v !== 1) return null;
    const scene = SCENES.includes(o.s as never) ? (o.s as SharedTio['scene']) : 'casa';
    const manta = Number.isInteger(o.m) && (o.m as number) >= 0 && (o.m as number) < MANTES.length ? (o.m as number) : 0;
    const ate = Array.isArray(o.a) ? (o.a.filter((f) => FOODS.includes(f as Food)) as Food[]).slice(0, BELLY) : [];
    const message = typeof o.t === 'string' ? o.t.slice(0, MESSAGE_MAX) : '';
    const url = safeUrl(typeof o.u === 'string' ? o.u : undefined);
    const image = safeImage(typeof o.i === 'string' ? o.i : undefined);
    const code = typeof o.k === 'string' ? o.k.slice(0, CODE_MAX) : undefined;
    if (!message && !url && !image && !code) return null;
    return { scene, manta, lights: o.l === 1, rug: o.c === 1, ate, gift: { url, image, code: code || undefined, message } };
  } catch {
    return null;
  }
}

export const linkFor = (t: SharedTio) => `${window.location.origin}/t#${encodeTio(t)}`;
