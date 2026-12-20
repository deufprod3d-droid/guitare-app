import { useEffect, useState } from 'react';

// Bouton « Installer » quand le navigateur le propose (Chrome, Edge, Samsung Internet),
// et explication pour iPhone, où l'installation passe par le menu Partager de Safari.
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export default function Install() {
  const [prompt, setPrompt] = useState(null);
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(standalone);

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  if (prompt) {
    return (
      <button type="button" id="install-app" className="primary" onClick={async () => {
        prompt.prompt();
        try { await prompt.userChoice; } catch { /* ignoré */ }
        setPrompt(null);
      }}>Installer l’app</button>
    );
  }

  return (
    <div className="install-help">
      <button type="button" id="install-help" className="ghost" aria-expanded={help} onClick={() => setHelp((h) => !h)}>
        Installer sur mon téléphone
      </button>
      {help && (
        <div className="install-pop" role="dialog" aria-label="Installer l’app">
          {isIOS() ? (
            <ol>
              <li>Ouvre cette page dans <b>Safari</b>.</li>
              <li>Touche le bouton <b>Partager</b> (carré avec une flèche vers le haut).</li>
              <li>Choisis <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li>
            </ol>
          ) : (
            <ol>
              <li>Ouvre cette page dans <b>Chrome</b>.</li>
              <li>Touche le menu <b>⋮</b> en haut à droite.</li>
              <li>Choisis <b>Installer l’application</b> (ou « Ajouter à l’écran d’accueil »).</li>
            </ol>
          )}
          <p className="muted small">L’app doit être ouverte depuis son adresse web (en https), pas depuis un aperçu intégré. Une fois installée, elle marche aussi sans connexion.</p>
          <button type="button" className="ghost" onClick={() => setHelp(false)}>Fermer</button>
        </div>
      )}
    </div>
  );
}
