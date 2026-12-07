/*
 * Genera la postal com a imatge PNG 1080×1920 (9:16, format stories) per compartir-la.
 * Repinta el mateix disseny que <Postal> sobre un canvas, amb les mateixes proporcions (u = 1 % de l'amplada).
 */
import { shrinkStep, titleSize } from '../components/Postal';
import { FLAKE_SRC, GARBUIX_RATIO, GARBUIX_SRC, TIOS, type Gift } from './model';

const W = 1080;
const H = 1920;
const CORAL = '#FF716C';
const INK = '#2B201E';

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= max || !line) line = test;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

export async function renderPostal(gift: Gift): Promise<Blob> {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load('100px "Jacquarda Bastarda 9"'),
    document.fonts.load('italic 40px "IBM Plex Serif"'),
    document.fonts.load('30px "Pixelify Sans"'),
  ]).catch(() => undefined);
  const t = TIOS[gift.tio] ?? TIOS[0];
  const [tio, flake, logo] = await Promise.all([loadImg(t.src), loadImg(FLAKE_SRC), loadImg(GARBUIX_SRC)]);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.textBaseline = 'top';
  const u = W / 100;

  // Targeta blanca a sang i vores de punt de creu
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);
  const fs = 3.4 * u;
  for (let y = 1.6 * u; y + fs <= H; y += fs) {
    ctx.drawImage(flake, 0.6 * u + 0.3 * u, y, fs, fs);
    ctx.drawImage(flake, W - 0.6 * u - 0.3 * u - fs, y, fs, fs);
  }

  const px = 9 * u;
  const inner = W - 18 * u;
  const title = gift.title.trim();
  const from = gift.from.trim();
  const message = gift.message.trim();
  const setSpacing = (v: string) => {
    if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = v;
  };

  // Peu: tió + regal i text de detall
  const tw = inner * 0.5;
  const th = (tw * t.h) / t.w;
  const fromH = from ? 3 * u + 4.4 * u * 1.25 : 0;

  // Mateix ordre d'encongiment que a la pantalla: títol, després text de detall, després títol
  let k = 1;
  let m = 1;
  let size = 0;
  let lines: string[] = [];
  let msg: string[] = [];
  let msgSize = 0;
  let msgLh = 0;
  for (let i = 0; i < 40; i++) {
    msgSize = 4.6 * u * m;
    msgLh = msgSize * 1.375;
    ctx.font = `italic ${msgSize}px "IBM Plex Serif"`;
    msg = message ? wrap(ctx, message, inner) : [];
    size = (titleSize(title, gift.scale) / 100) * W * k;
    ctx.font = `${size}px "Jacquarda Bastarda 9"`;
    setSpacing(`${-0.04 * size}px`);
    lines = wrap(ctx, title, inner);
    const footH = th + (msg.length ? 4 * u + msg.length * msgLh : 0);
    const need = lines.length * size * 0.8 + fromH + 4 * u + footH;
    const next = need > H - 18 * u ? shrinkStep(k, m) : null;
    if (!next) break;
    [k, m] = next;
  }
  ctx.fillStyle = CORAL;
  let y = 9 * u;
  for (const line of lines) {
    ctx.fillText(line, px, y);
    y += size * 0.8;
  }
  setSpacing('0px');
  if (from) {
    ctx.font = `italic ${4.4 * u}px "IBM Plex Serif"`;
    ctx.fillText(`– ${from}`, px, y + 3 * u);
  }

  // Baix, de baix a dalt
  let by = H - 9 * u - msg.length * msgLh;
  ctx.fillStyle = INK;
  ctx.font = `italic ${msgSize}px "IBM Plex Serif"`;
  msg.forEach((l, i) => ctx.fillText(l, px, by + i * msgLh + 0.6 * u));
  if (msg.length) by -= 4 * u;
  // El tió, en mirall (mira cap a la dreta), sense el regal
  ctx.save();
  ctx.translate(px + tw, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(tio, 0, by - th, tw, th);
  ctx.restore();
  // Les ZZZ del dormilega, sense girar (si no, serien SSS): es tapen les girades i es pinten les originals al seu lloc.
  if ('zzz' in t) {
    const [zx, zy, zw, zh] = t.zzz;
    const k = tw / t.w;
    const dx = px + (t.w - zx - zw) * k;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dx, by - th + zy * k, zw * k, zh * k);
    ctx.drawImage(tio, (zx / t.w) * tio.naturalWidth, (zy / t.h) * tio.naturalHeight, (zw / t.w) * tio.naturalWidth, (zh / t.h) * tio.naturalHeight, dx, by - th + zy * k, zw * k, zh * k);
  }

  // Firma del web, discreta a baix
  ctx.fillStyle = CORAL;
  ctx.globalAlpha = 0.7;
  ctx.font = `${2.4 * u}px "Pixelify Sans"`;
  ctx.textAlign = 'center';
  ctx.fillText(`CAGA TIÓ · ${window.location.host.toUpperCase()}`, W / 2, H - 5.2 * u);
  ctx.globalAlpha = 1;

  // Logo de Garbuix, petit, a baix a la dreta (com a la postal)
  const lw = 15 * u;
  const lh = lw / GARBUIX_RATIO;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(logo, W - 9 * u - lw, H - 3.4 * u - lh, lw, lh);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No s’ha pogut crear la imatge'))), 'image/png'));
}

/** Comparteix la imatge (full de compartir del mòbil) o, si no es pot, la descarrega. */
export async function sharePostalImage(gift: Gift): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderPostal(gift);
  const file = new File([blob], 'postal-caga-tio.png', { type: 'image/png' });
  const data = { files: [file], title: 'Caga, tió!', text: 'Mira què m’ha cagat el tió 🎁' };
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
