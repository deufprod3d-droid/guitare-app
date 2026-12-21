import { useRef, useState } from 'react';
import { useStored } from '../store.js';
import { AcousticArt, ElectricArt } from './GuitarArt.jsx';

const SPECS = {
  acoustique: 'Électro-acoustique à pan coupé, finition noire satinée « Black Out », préampli et sortie jack.',
  electrique: 'Type RG, finition noire mate « Black Flat », deux micros humbuckers, sélecteur 5 positions, vibrato à double blocage.',
};

// Réduit la photo (1400 px max) pour qu'elle tienne dans le stockage du navigateur.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function GuitarHero({ guitar }) {
  const key = 'photo-' + guitar.id;
  const [photo, setPhoto] = useStored(key, null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const Art = guitar.id === 'electrique' ? ElectricArt : AcousticArt;

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setBusy(true);
    try {
      const data = await shrink(file);
      try {
        localStorage.setItem('guitare:' + key, JSON.stringify(data));
      } catch {
        setErr('La photo n’a pas pu être enregistrée (stockage du navigateur plein). Elle s’affiche, mais disparaîtra en fermant l’app.');
      }
      setPhoto(data);
    } catch {
      setErr('Cette image n’a pas pu être ouverte. Essaie une photo au format JPEG ou PNG.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="guitar-hero" key={guitar.id}>
      <div className={'gh-pic' + (photo ? ' is-photo' : '')}>
        {photo ? <img src={photo} alt={`Ma guitare : ${guitar.model}`} /> : <Art />}
      </div>
      <div className="gh-text">
        <span className="label">Ta guitare {guitar.id === 'electrique' ? 'électrique' : 'acoustique'}</span>
        <h3>{guitar.model}</h3>
        <p className="muted">{SPECS[guitar.id]}</p>
        <div className="row tight">
          <button type="button" id={'photo-' + guitar.id} onClick={() => input.current?.click()} disabled={busy}>
            {busy ? 'Chargement…' : photo ? 'Changer la photo' : 'Mettre ma photo'}
          </button>
          {photo && <button type="button" className="ghost" onClick={() => { setPhoto(null); setErr(''); }}>Revenir au dessin</button>}
        </div>
        <input ref={input} type="file" accept="image/*" hidden onChange={onFile} aria-label="Choisir une photo de ma guitare" />
        {err && <p className="note-box small">{err}</p>}
        {!photo && <p className="muted small">La photo reste sur cet appareil, elle n’est envoyée nulle part.</p>}
      </div>
    </div>
  );
}
