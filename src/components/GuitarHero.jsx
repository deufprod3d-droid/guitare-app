import { useRef, useState } from 'react';
import { useStored } from '../store.js';
import { AcousticArt, ElectricArt } from './GuitarArt.jsx';

const SPECS = {
  acoustique: 'Électro-acoustique à pan coupé, finition noire satinée « Black Out », préampli et sortie jack.',
  electrique: 'Type RG, finition noire mate « Black Flat », deux micros humbuckers, sélecteur 5 positions, vibrato à double blocage.',
};

// Fond clair et uni (photo de catalogue, mur blanc) : on le rend transparent en partant
// des bords, pour que la guitare se détache sur le fond noir de l'app.
function removeLightBackground(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const lum = (i) => Math.min(d[i], d[i + 1], d[i + 2]);
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  if (!corners.every((p) => lum(p * 4) > 225)) return false;
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  let cleared = 0;
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    const l = lum(p * 4);
    if (l < 200) continue;
    // 235 et plus : transparent ; entre 200 et 235 : bord adouci
    d[p * 4 + 3] = l >= 235 ? 0 : Math.round(((235 - l) / 35) * 255);
    cleared++;
    const x = p % w;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
  if (cleared < w * h * 0.15) return false; // presque rien à retirer : on garde la photo telle quelle
  ctx.putImageData(img, 0, 0);
  return true;
}

// Réduit la photo pour qu'elle tienne dans le stockage du navigateur,
// et retire un fond blanc uni s'il y en a un.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    // Image déjà détourée (fond transparent) : on garde la transparence
    const edge = ctx.getImageData(0, 0, c.width, 1).data;
    let transparent = false;
    for (let i = 3; i < edge.length; i += 4) if (edge[i] < 250) { transparent = true; break; }
    if (transparent || removeLightBackground(ctx, c.width, c.height)) return c.toDataURL('image/png');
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
      <div className={'gh-pic' + (photo ? (photo.startsWith('data:image/png') ? ' is-cutout' : ' is-photo') : '')}>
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
        {!photo && <p className="muted small">La photo reste sur cet appareil, elle n’est envoyée nulle part. Un fond blanc uni est retiré automatiquement.</p>}
      </div>
    </div>
  );
}
