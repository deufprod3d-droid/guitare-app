import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(<App />);

// Hors connexion : le service worker garde l'app en cache après la première visite.
// Il n'est pas disponible partout (aperçu intégré, navigation privée) : on ignore l'échec.
if ('serviceWorker' in navigator && window.isSecureContext && window.self === window.top) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
