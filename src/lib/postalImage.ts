/*
 * Genera la postal com a imatge PNG (1080×1350, format feed de xarxes) per compartir-la.
 * Repinta el mateix disseny que <Postal> sobre un canvas.
 */
import { titleSize } from '../components/Postal';
import { FLAKE_SRC, GIFT_SRC, TIOS, type Gift } from './model';

const W = 1080;
const H = 1350;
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
  const [tio, box, flake] = await Promise.all([loadImg(t.src), loadImg(GIFT_SRC), loadImg(FLAKE_SRC)]);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Fons crema i targeta blanca
  ctx.fillStyle = '#FFF8EB';
  ctx.fillRect(0, 0, W, H);
  const cx = 70;
  const cy = 70;
  const cw = W - cx * 2;
  const ch = H - cy * 2 - 50;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx, cy, cw, ch);

  // Vores de punt de creu
  const fs = 30;
  for (let y = cy + 12; y + fs <= cy + ch - 6; y += fs + 2) {
    ctx.drawImage(flake, cx + 8, y, fs, fs);
    ctx.drawImage(flake, cx + cw - 8 - fs, y, fs, fs);
  }

  const px = cx + 80;
  const inner = cw - 160;

  // Títol
  const size = (titleSize(gift.title, gift.scale) / 100) * inner;
  ctx.fillStyle = CORAL;
  ctx.textBaseline = 'top';
  ctx.font = `${size}px "Jacquarda Bastarda 9"`;
  let y = cy + 70;
  for (const line of wrap(ctx, gift.title.trim(), inner)) {
    ctx.fillText(line, px, y);
    y += size * 0.98;
  }
  if (gift.from.trim()) {
    ctx.font = 'italic 40px "IBM Plex Serif"';
    ctx.fillText(`– ${gift.from.trim()}`, px, y + 36);
  }

  // Peu: text, tió i regal (de baix a dalt)
  ctx.font = 'italic 40px "IBM Plex Serif"';
  const msg = gift.message.trim() ? wrap(ctx, gift.message.trim(), inner) : [];
  let by = cy + ch - 70 - msg.length * 52;
  ctx.fillStyle = INK;
  msg.forEach((l, i) => ctx.fillText(l, px, by + i * 52));
  const tw = inner * 0.52;
  const th = (tw * t.h) / t.w;
  const gw = inner * 0.16;
  const gh = (gw * 56) / 51;
  by -= 36;
  ctx.drawImage(tio, px, by - th, tw, th);
  ctx.drawImage(box, px + tw + 30, by - gh - 2, gw, gh);

  // Firma del web
  ctx.fillStyle = CORAL;
  ctx.font = '30px "Pixelify Sans"';
  ctx.textAlign = 'center';
  ctx.fillText(`CAGA TIÓ · ${window.location.host.toUpperCase()}`, W / 2, H - 92);

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No s’ha pogut crear la imatge'))), 'image/png'));
}

/** Comparteix la imatge (full de compartir del mòbil) o, si no es pot, la descarrega. */
export async function sharePostalImage(gift: Gift): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderPostal(gift);
  const file = new File([blob], 'postal-caga-tio.png', { type: 'image/png' });
  const data = { files: [file], title: 'Caga tió!', text: 'Mira què m’ha cagat el tió 🎁' };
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
