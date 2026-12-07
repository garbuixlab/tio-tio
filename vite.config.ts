import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

/*
 * Les xarxes i els xats volen la imatge de la targeta amb l'adreça sencera.
 * SITE_URL si es defineix; si no, el domini de producció que dona Vercel en compilar.
 */
const SITE =
  process.env.SITE_URL?.replace(/\/$/, '') ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');

/** Targetes per compartir: la general (index.html) i la del regal (t.html, servida a /t: vegeu vercel.json). */
function shareCards(): Plugin {
  return {
    name: 'share-cards',
    enforce: 'post',
    transformIndexHtml: (html) => html.split('%SITE%').join(SITE),
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') return;
      const gift = String(index.source)
        .replace(/(og:title" content=")[^"]*/, '$1Tens un regal!')
        .replace(/(og:description" content=")[^"]*/, "$1Algú t'ha amagat un regal dins un tió. Agafa el pal i fes-lo cagar!")
        .replace(/(og:image" content="[^"]*\/)og\.jpg/, '$1og-regal.jpg')
        .replace(/(og:image:alt" content=")[^"]*/, '$1Tens un regal! El tió i un regal dins una manta blava');
      this.emitFile({ type: 'asset', fileName: 't.html', source: gift });
    },
  };
}

export default defineConfig({ plugins: [react(), shareCards()], server: { port: 5174, host: '127.0.0.1' } });
