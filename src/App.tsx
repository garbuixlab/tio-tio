import { useEffect } from 'react';
import { navigate, useRoute } from './lib/router';
import { useDraft } from './lib/draft';
import { audioRunning, unlockAudio } from './lib/sound';
import { SoundToggle } from './components/ui';
import { FRAME_INSET } from './components/FestiveFrame';
import { usePixel } from './components/PixelArt';
import Home from './views/Home';
import Configure from './views/Configure';
import Result from './views/Result';
import Receive from './views/Receive';
import Send from './views/Send';

/**
 * Quatre pantalles (mobile first):
 *  «/» portada · «/crea» configura el regal · «/postal» resultat · «/t#…» qui rep el regal.
 */
export default function App() {
  const route = useRoute();
  const [gift, update, startNew, reset] = useDraft();

  /*
   * La música sona des del principi (si no s'ha silenciat amb l'altaveu). Si el navegador bloqueja l'àudio
   * fins al primer gest, arrenca amb la primera interacció de qualsevol mena.
   */
  useEffect(() => {
    if (window.self !== window.top) return; // el simulador (iframe) no fa sonar una segona música
    unlockAudio();
    const evs = ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click'] as const;
    const go = () => {
      unlockAudio();
      if (audioRunning()) evs.forEach((e) => window.removeEventListener(e, go, true));
    };
    evs.forEach((e) => window.addEventListener(e, go, true));
    return () => evs.forEach((e) => window.removeEventListener(e, go, true));
  }, []);

  const p = usePixel();
  // Dins el simulador de la pantalla d'enviar (iframe) no cal el botó de so: ja hi és el de la pàgina.
  const embedded = window.self !== window.top;
  return (
    <div className="relative min-h-dvh bg-cream">
      {!embedded && (
      <div
        className={`fixed right-[max(8px,env(safe-area-inset-right))] top-[max(8px,env(safe-area-inset-top))] z-40 ${route === 'rep' ? 'lg:hidden' : ''}`}
        // A la pàgina de qui rep, dins del marc blau
        style={route === 'rep' ? { top: FRAME_INSET * p, right: FRAME_INSET * p } : undefined}
      >
        <SoundToggle />
      </div>
      )}
      <div className="relative z-10">
        {route === 'home' && <Home onStart={startNew} />}
        {route === 'crea' && <Configure gift={gift} update={update} />}
        {route === 'postal' && <Result gift={gift} update={update} />}
        {route === 'envia' && <Send gift={gift} onNew={() => (reset(), navigate('/crea'))} />}
        {route === 'rep' && <Receive onNew={reset} />}
      </div>
    </div>
  );
}
