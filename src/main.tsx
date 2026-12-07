import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { Analytics, type BeforeSend } from '@vercel/analytics/react';
import '@fontsource/jacquarda-bastarda-9/latin-400.css';
import '@fontsource/jacquarda-bastarda-9/latin-ext-400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-serif/latin-400.css';
import '@fontsource/ibm-plex-serif/latin-400-italic.css';
import '@fontsource/ibm-plex-serif/latin-500-italic.css';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './index.css';
import App from './App';

/*
 * Analítiques de Vercel: sense galetes ni dades personals, només quines pàgines es visiten.
 * El regal viatja dins l'enllaç (/t#…): abans d'enviar res es treu tot el que va després de la ruta,
 * perquè a Vercel només hi arribi «/t» i mai el contingut del regal.
 */
const onlyPath: BeforeSend = (event) => ({ ...event, url: event.url.split(/[?#]/)[0] });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
      <Analytics beforeSend={onlyPath} />
    </MotionConfig>
  </React.StrictMode>,
);
