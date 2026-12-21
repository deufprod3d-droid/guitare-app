import { useRef } from 'react';
import { CHORDS, CHORD, PATTERNS, chordNotes } from '../music.js';
import { click, strum, useMetronome } from '../audio.js';
import { useStored } from '../store.js';

const COUNTS = ['1', 'et', '2', 'et', '3', 'et', '4', 'et'];

export function Tempo({ bpm, setBpm, idPrefix }) {
  const taps = useRef([]);
  const set = (v) => setBpm(Math.max(40, Math.min(200, Math.round(v))));
  function tap() {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now].slice(-5);
    const t = taps.current;
    if (t.length > 1) set((60000 * (t.length - 1)) / (t[t.length - 1] - t[0]));
  }
  return (
    <div className="tempo">
      <button type="button" className="round" aria-label="Moins 5 BPM" onClick={() => set(bpm - 5)}>−</button>
      <div className="bpm"><b>{bpm}</b><span>BPM</span></div>
      <button type="button" className="round" aria-label="Plus 5 BPM" onClick={() => set(bpm + 5)}>+</button>
      <input type="range" id={idPrefix + '-bpm'} min="40" max="200" value={bpm} aria-label="Tempo"
        onChange={(e) => set(+e.target.value)} />
      <button type="button" id={idPrefix + '-tap'} onClick={tap}>Tap tempo</button>
    </div>
  );
}

export default function Rhythm({ guitar }) {
  const elec = guitar?.id === 'electrique';
  const [bpm, setBpm] = useStored('rhythm-bpm', 70);
  const [pid, setPid] = useStored('rhythm-pattern', 'folk');
  const [chord, setChord] = useStored(elec ? 'rhythm-chord-elec' : 'rhythm-chord', elec ? 'E5' : 'Em');
  const [play, setPlay] = useStored('rhythm-strum', true);
  const [clk, setClk] = useStored('rhythm-click', true);
  const pattern = PATTERNS.find((p) => p.id === pid) ?? PATTERNS[0];

  const metro = useMetronome(bpm, 2, (n, t) => {
    const slot = n % 8;
    if (clk && slot % 2 === 0) click(t, slot === 0);
    const s = pattern.slots[slot];
    if (play && s !== '_') strum(chordNotes(CHORD[chord] ?? CHORDS[0]), s !== 'U', t, 0.018, s === 'M');
  });
  const cur = metro.step < 0 ? -1 : metro.step % 8;

  return (
    <section>
      <div className="section-head">
        <h2>Rythme</h2>
        <p className="muted">↓ = vers le bas, ↑ = vers le haut, PM = palm mute. La main bouge en continu, même sur les cases vides.</p>
      </div>

      <div className="stage-box">
        <div className="slots" aria-label={`Rythme ${pattern.name}`}>
          {COUNTS.map((c, i) => {
            const s = pattern.slots[i];
            return (
              <div key={i} className={'slot' + (cur === i ? ' now' : '') + (s === '_' ? ' rest' : '')}>
                <span className="arrow">{s === 'D' || s === 'M' ? '↓' : s === 'U' ? '↑' : '·'}</span>
                {s === 'M' && <span className="pm">PM</span>}
                <span className="count">{c}</span>
              </div>
            );
          })}
        </div>
        <div className="controls">
          <Tempo bpm={bpm} setBpm={setBpm} idPrefix="rhythm" />
          <div className="row">
            <button type="button" id="rhythm-play" className="primary big" onClick={metro.toggle}>
              {metro.running ? 'Arrêter' : 'Démarrer'}
            </button>
            <label className="field">Accord
              <select id="rhythm-chord" value={chord} onChange={(e) => setChord(e.target.value)}>
                {CHORDS.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.fr}</option>)}
              </select>
            </label>
            <label className="toggle"><input type="checkbox" id="rhythm-strum" checked={play} onChange={(e) => setPlay(e.target.checked)} /> Jouer l’accord</label>
            <label className="toggle"><input type="checkbox" id="rhythm-click" checked={clk} onChange={(e) => setClk(e.target.checked)} /> Clic</label>
          </div>
        </div>
      </div>

      <h3 className="h3">Motifs</h3>
      <div className="pattern-grid">
        {PATTERNS.map((p) => (
          <button type="button" key={p.id} className="pattern" aria-pressed={p.id === pid} onClick={() => setPid(p.id)}>
            <strong>{p.name}</strong>
            <span className="mini-slots">{[...p.slots].map((s, i) => <i key={i} className={s === 'M' ? 'm' : ''}>{s === 'D' || s === 'M' ? '↓' : s === 'U' ? '↑' : '·'}</i>)}</span>
            <span className="muted">{p.hint}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
