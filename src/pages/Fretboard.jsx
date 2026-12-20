import { STRINGS, NOTES_EN, NOTES_FR, SCALES, noteName } from '../music.js';
import { pluck } from '../audio.js';
import { useStored } from '../store.js';

const FRETS = 15;
const W = 60;
const X0 = 54; // position du sillet
const fx = (f) => (f === 0 ? 26 : X0 + (f - 0.5) * W);
const sy = (i) => 30 + (5 - i) * 30; // Mi aigu en haut, comme une tablature

export default function Fretboard({ fr }) {
  const [root, setRoot] = useStored('fb-root', 9); // La
  const [sid, setSid] = useStored('fb-scale', 'pmin');
  const [names, setNames] = useStored('fb-names', true);
  const scale = SCALES.find((s) => s.id === sid) ?? SCALES[0];
  const width = X0 + FRETS * W + 16;

  const notes = [];
  STRINGS.forEach((s, i) => {
    for (let f = 0; f <= FRETS; f++) {
      const m = s.midi + f;
      const deg = (((m - root) % 12) + 12) % 12;
      if (!scale.iv.includes(deg)) continue;
      notes.push({ i, f, m, root: deg === 0 });
    }
  });

  return (
    <section>
      <div className="section-head">
        <h2>Manche</h2>
        <p className="muted">Touche une note pour l’entendre. Les toniques sont en couleur.</p>
      </div>
      <div className="row">
        <label className="field">Tonique
          <select id="fb-root" value={root} onChange={(e) => setRoot(+e.target.value)}>
            {NOTES_EN.map((n, i) => <option key={n} value={i}>{fr ? NOTES_FR[i] : n}</option>)}
          </select>
        </label>
        <label className="field">Gamme
          <select id="fb-scale" value={sid} onChange={(e) => setSid(e.target.value)}>
            {SCALES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="toggle"><input type="checkbox" id="fb-names" checked={names} onChange={(e) => setNames(e.target.checked)} /> Noms des notes</label>
      </div>
      <div className="scroll fb-wrap">
        <svg className="fretboard" viewBox={`0 0 ${width} 236`} style={{ minWidth: 860 }} role="group" aria-label="Manche de guitare">
          <rect x={X0} y="18" width={FRETS * W} height="174" rx="3" className="fb-wood" />
          {[3, 5, 7, 9, 15].map((f) => <circle key={f} cx={fx(f)} cy="105" r="7" className="fb-inlay" />)}
          <circle cx={fx(12)} cy="75" r="7" className="fb-inlay" />
          <circle cx={fx(12)} cy="135" r="7" className="fb-inlay" />
          {Array.from({ length: FRETS }, (_, k) => (
            <line key={k} x1={X0 + (k + 1) * W} x2={X0 + (k + 1) * W} y1="18" y2="192" className="fb-fret" />
          ))}
          <rect x={X0 - 6} y="16" width="8" height="178" className="fb-nut" />
          {STRINGS.map((s, i) => (
            <line key={i} x1="8" x2={width - 8} y1={sy(i)} y2={sy(i)} className="fb-string" strokeWidth={3 - i * 0.4} />
          ))}
          {Array.from({ length: FRETS + 1 }, (_, f) => (
            <text key={f} x={fx(f)} y="222" className="fb-num">{f === 0 ? 'à vide' : f}</text>
          ))}
          {notes.map((n) => (
            <g key={n.i + '-' + n.f} className={'fb-note' + (n.root ? ' root' : '')} tabIndex={0} role="button"
              aria-label={`${noteName(n.m, fr)}, corde ${STRINGS[n.i].n}, case ${n.f}`}
              onClick={() => pluck(n.m)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pluck(n.m); } }}>
              <circle cx={fx(n.f)} cy={sy(n.i)} r="13" />
              {names && <text x={fx(n.f)} y={sy(n.i) + 4.5}>{noteName(n.m, fr)}</text>}
            </g>
          ))}
        </svg>
      </div>
      <p className="muted small">
        Pentatonique mineure de La : la forme la plus jouée démarre case 5 sur le Mi grave. Joue de la corde 6 à la corde 1,
        deux notes par corde, puis redescends.
      </p>
    </section>
  );
}
