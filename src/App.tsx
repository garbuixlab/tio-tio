import { useEffect } from 'react';
import { useRoute } from './lib/router';
import { useDraft } from './lib/draft';
import { unlockAudio } from './lib/sound';
import Snow from './components/Snow';
import { SoundToggle } from './components/ui';
import Home from './views/Home';
import Configure from './views/Configure';
import Result from './views/Result';
import Receive from './views/Receive';

/**
 * Quatre pantalles (mobile first):
 *  «/» portada · «/crea» configura el regal · «/postal» resultat · «/t#…» qui rep el regal.
 */
export default function App() {
  const route = useRoute();
  const [gift, update] = useDraft();

  // La música només pot sonar després del primer gest de l'usuari.
  useEffect(() => {
    const go = () => unlockAudio();
    window.addEventListener('pointerdown', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
    return () => {
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
    };
  }, []);

  return (
    <div className="relative min-h-dvh bg-cream">
      <Snow />
      <div className="fixed right-[max(8px,env(safe-area-inset-right))] top-[max(8px,env(safe-area-inset-top))] z-40 lg:hidden">
        <SoundToggle />
      </div>
      <div className="relative z-10">
        {route === 'home' && <Home tio={gift.tio} />}
        {route === 'crea' && <Configure gift={gift} update={update} />}
        {route === 'postal' && <Result gift={gift} update={update} />}
        {route === 'rep' && <Receive />}
      </div>
    </div>
  );
}
