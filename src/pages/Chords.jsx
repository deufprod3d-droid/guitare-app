import { useState } from 'react';
import { CHORDS, CATS, chordNotes } from '../music.js';
import { arpeggio, strum } from '../audio.js';
import ChordDiagram from '../components/ChordDiagram.jsx';

export default function Chords() {
  const [cat, setCat] = useState('Tous');
  const list = CHORDS.filter((c) => cat === 'Tous' || c.cat === cat);
  return (
    <section>
      <div className="section-head">
        <h2>Accords</h2>
        <p className="muted">Touche un diagramme pour l’entendre. Corde de Mi grave à gauche, o = à vide, × = ne pas jouer.</p>
      </div>
      <div className="chips scroll" role="group" aria-label="Catégories">
        {CATS.map((c) => (
          <button type="button" key={c} id={'cat-' + c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="chord-grid">
        {list.map((c) => (
          <article className="chord-card" key={c.id}>
            <button type="button" className="chord-play" onClick={() => strum(chordNotes(c))} aria-label={`Écouter ${c.name}`}>
              <ChordDiagram chord={c} width={128} />
            </button>
            <div className="chord-meta">
              <h3>{c.name} <span>{c.fr}</span></h3>
              <p>{c.tip}</p>
              <div className="row tight">
                <button type="button" onClick={() => strum(chordNotes(c))}>Gratter</button>
                <button type="button" onClick={() => arpeggio(chordNotes(c))}>Note par note</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
