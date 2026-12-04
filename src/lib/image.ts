/**
 * Imatge pujada → JPEG petit en base64 (viatja dins l'enllaç, sense servidor).
 * Es redueix fins que hi càpiga (costat màxim i qualitat decreixents).
 */
import { IMAGE_MAX_CHARS, IMAGE_MAX_SIDE } from './model';

export async function shrinkImage(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Només PNG, JPG o WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Màxim 10 MB.');
  const bmp = await createImageBitmap(file);
  for (const side of [IMAGE_MAX_SIDE, 300, 240]) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.72, 0.6, 0.48]) {
      const url = c.toDataURL('image/jpeg', q);
      if (url.length <= IMAGE_MAX_CHARS) return url;
    }
  }
  throw new Error('La imatge és massa gran fins i tot reduïda.');
}
