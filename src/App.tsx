import Editor from './views/Editor';
import Receive from './views/Receive';

/** Dues pàgines: «/» (crea) i «/t#…» (qui rep l'enllaç). */
export default function App() {
  return window.location.pathname.replace(/\/$/, '') === '/t' ? <Receive /> : <Editor />;
}
