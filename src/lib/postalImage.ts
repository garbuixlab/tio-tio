/*
 * Genera la postal com a imatge PNG 1080×1350 (4:5, format d'imatge de les xarxes) per compartir-la.
 * Repinta el mateix disseny que <Postal> sobre un canvas, amb les mateixes proporcions (u = 1 % de l'amplada).
 */
import { solveFit, titleSize } from '../components/Postal';
import { FLAKE_SRC, GARBUIX_RATIO, GARBUIX_SRC, TIOS, type Gift } from './model';

const W = 1080;
const H = 1350;
const CORAL = '#FF716C';
const INK = '#2B201E';

/** Espai entre paraules del títol: més estret que el normal (com el `word-spacing` de <Postal>), en em. */
const TITLE_WORD_SPACING = -0.15;
/** Adreça que surt al peu de la imatge. */
const SITE_LABEL = 'TIO.GARBUIX.SITE';

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });

/** Amplada d'una línia amb `ws` px de més (o de menys) a cada espai entre paraules. */
const lineWidth = (ctx: CanvasRenderingContext2D, line: string, ws: number) => ctx.measureText(line).width + (line.split(' ').length - 1) * ws;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, ws = 0): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (lineWidth(ctx, test, ws) <= max || !line) line = test;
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
  ctx.textBaseline = 'alphabetic';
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
  /*
   * Pinta una línia com ho fa el navegador: dins una caixa de línia d'alçada `lh` que comença a `top`,
   * amb el text centrat verticalment segons les mètriques de la font (així queda igual que a la pantalla).
   * `ws`: px de més a cada espai (es pinta paraula a paraula, perquè no tots els navegadors tenen wordSpacing al canvas).
   */
  const drawLine = (text: string, x: number, top: number, lh: number, ws = 0) => {
    const m = ctx.measureText('Hg');
    const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
    const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    const base = top + (lh - (asc + desc)) / 2 + asc;
    if (!ws) return ctx.fillText(text, x, base);
    const space = ctx.measureText(' ').width + ws;
    for (const word of text.split(' ')) {
      ctx.fillText(word, x, base);
      x += ctx.measureText(word).width + space;
    }
  };

  // Peu: tió + regal i text de detall
  const tw = inner * 0.4;
  const th = (tw * t.h) / t.w;
  const fromH = from ? 3 * u + 4.4 * u * 1.25 : 0;

  // Mateix ordre d'encongiment que a la pantalla (títol, després text de detall, després títol), de manera contínua.
  let size = 0;
  let lines: string[] = [];
  let msg: string[] = [];
  let msgSize = 0;
  let msgLh = 0;
  const layout = (k: number, m: number) => {
    msgSize = 4.6 * u * m;
    msgLh = msgSize * 1.375;
    ctx.font = `italic ${msgSize}px "IBM Plex Serif"`;
    setSpacing('0px'); // el text de detall no té l'espaiat de lletres del títol
    msg = message ? wrap(ctx, message, inner) : [];
    size = (titleSize(title, gift.scale) / 100) * W * k;
    ctx.font = `${size}px "Jacquarda Bastarda 9"`;
    setSpacing(`${-0.04 * size}px`);
    lines = wrap(ctx, title, inner, TITLE_WORD_SPACING * size);
    const footH = th + (msg.length ? 4 * u + msg.length * msgLh : 0);
    return lines.length * size * 0.8 + fromH + 4 * u + footH <= H - 18 * u;
  };
  const [k, m] = solveFit(layout);
  layout(k, m);
  ctx.fillStyle = CORAL;
  let y = 9 * u;
  for (const line of lines) {
    drawLine(line, px, y, size * 0.8, TITLE_WORD_SPACING * size);
    y += size * 0.8;
  }
  setSpacing('0px');
  if (from) {
    ctx.font = `italic ${4.4 * u}px "IBM Plex Serif"`;
    drawLine(`– ${from}`, px, y + 3 * u, 4.4 * u * 1.25);
  }

  // Baix, de baix a dalt
  let by = H - 9 * u - msg.length * msgLh;
  ctx.fillStyle = INK;
  ctx.font = `italic ${msgSize}px "IBM Plex Serif"`;
  msg.forEach((l, i) => drawLine(l, px, by + i * msgLh, msgLh));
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

  // Peu: l'adreça del web a baix a l'esquerra i el logo de Garbuix a baix a la dreta (com a la postal), centrats a la mateixa alçada.
  const lw = 15 * u;
  const lh = lw / GARBUIX_RATIO;
  const footY = H - 3.4 * u - lh; // dalt del logo
  ctx.fillStyle = CORAL;
  ctx.globalAlpha = 0.7;
  ctx.font = `${2.4 * u}px "Pixelify Sans"`;
  drawLine(SITE_LABEL, px, footY, lh);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(logo, W - 9 * u - lw, footY, lw, lh);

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
