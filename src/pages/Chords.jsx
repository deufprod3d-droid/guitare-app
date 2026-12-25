import { useRef, useState } from 'react';
import { CHORDS, CATS, chordNotes } from '../music.js';
import { arpeggio, strum } from '../audio.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import ChordListen from '../components/ChordListen.jsx';
import { useStored } from '../store.js';

export default function Chords({ fr }) {
  const [cat, setCat] = useState('Tous');
  const [tid, setTid] = useStored('chord-target', null);
  const target = CHORDS.find((c) => c.id === tid) ?? null;
  const api = useRef(null);
  function check(c) {
    setTid(c.id);
    const st = api.current?.status;
    if (st !== 'mic' && st !== 'studio') api.current?.start();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const list = CHORDS.filter((c) => cat === 'Tous' || c.cat === cat);
  return (
    <section>
      <div className="section-head">
        <h2>Accords</h2>
        <p className="muted">Touche un diagramme pour l’entendre. Corde de Mi grave à gauche, o = à vide, × = ne pas jouer.</p>
      </div>
      <ChordListen target={target} setTarget={(c) => setTid(c?.id ?? null)} fr={fr} api={api} />
      <div className="chips scroll" role="group" aria-label="Catégories">
        {CATS.map((c) => (
          <button type="button" key={c} id={'cat-' + c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="chord-grid">
        {list.map((c) => (
          <article className={'chord-card' + (c.id === tid ? ' target' : '')} key={c.id}>
            <button type="button" className="chord-play" onClick={() => strum(chordNotes(c))} aria-label={`Écouter ${c.name}`}>
              <ChordDiagram chord={c} width={128} />
            </button>
            <div className="chord-meta">
              <h3>{c.name} <span>{c.fr}</span></h3>
              <p>{c.tip}</p>
              <div className="row tight">
                <button type="button" onClick={() => strum(chordNotes(c))}>Gratter</button>
                <button type="button" onClick={() => arpeggio(chordNotes(c))}>Note par note</button>
                <button type="button" id={'check-' + c.id} aria-pressed={c.id === tid} onClick={() => check(c)}>🎤 Vérifier</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
