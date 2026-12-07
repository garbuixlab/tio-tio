/*
 * L'enllaç del regal: tot va codificat al fragment (#), sense servidor ni comptes.
 * Format: /t#<base64url(JSON)>. Tot es valida en llegir-lo (mai no ens fiem de l'enllaç).
 */
import { FRAMES, limitLines, clamp, HITS_MAX, HITS_MIN, MESSAGE_MAX, NAME_MAX, SCALE_MAX, SCALE_MIN, TIOS, TITLE_MAX, type Gift } from './model';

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

export function encodeGift(g: Gift): string {
  return toB64Url(
    JSON.stringify({
      v: 3,
      h: g.title.trim(),
      t: g.message.trim() || undefined,
      f: g.from.trim() || undefined,
      n: g.hits,
      m: g.tio,
      k: g.frame || undefined,
      s: g.scale === 1 ? undefined : Math.round(g.scale * 100) / 100,
    }),
  );
}

export function decodeGift(hash: string): Gift | null {
  try {
    const o = JSON.parse(fromB64Url(hash.replace(/^#/, ''))) as Record<string, unknown>;
    if (o.v !== 3) return null;
    const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '');
    const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
    const title = str(o.h, TITLE_MAX);
    if (!title.trim()) return null;
    return {
      title,
      message: limitLines(str(o.t, MESSAGE_MAX)),
      from: str(o.f, NAME_MAX),
      hits: Math.round(clamp(num(o.n, 10), HITS_MIN, HITS_MAX)),
      tio: Math.round(clamp(num(o.m, 0), 0, TIOS.length - 1)),
      scale: clamp(num(o.s, 1), SCALE_MIN, SCALE_MAX),
      frame: Math.round(clamp(num(o.k, 0), 0, FRAMES.length - 1)),
    };
  } catch {
    return null;
  }
}

export const linkFor = (g: Gift) => `${window.location.origin}/t#${encodeGift(g)}`;
