# Caga tió · Bon Nadal

Envia el teu missatge de Nadal fent cagar el tió. Mobile first (l'escriptori, després).

- **/** Portada: «Bon Nadal», el tió (es pot picar amb el pal), neu i la tonada de «Caga tió».
- **/crea** Configura el regal: títol, text, nom, quants cops i quin tió.
- **/postal** Resultat: la postal, mida del títol, copiar l'enllaç i «Mira com ho rebrà».
- **/t#…** Qui rep: pica el tió (caga coses a l'atzar) fins que caga el regal → s'obre → postal → compartir la imatge o fer el teu regal.

Tot el regal viatja dins el fragment de l'enllaç (`/t#…`): sense servidor ni comptes.

Codi:
- `src/views/` les 4 pantalles · `src/components/` neu, pal+tió (`TioStage`), postal, regal que s'obre.
- `src/lib/sound.ts` música 8 bits (Web Audio) i efectes; la melodia és editable a `MELODY`.
- `src/lib/postalImage.ts` genera el PNG 1080×1350 per compartir a xarxes.
- `public/SVG/` els vectors del disseny. La versió anterior és a la branca `main`.

```bash
npm install
npm run dev     # http://127.0.0.1:5174
npm run build
```
