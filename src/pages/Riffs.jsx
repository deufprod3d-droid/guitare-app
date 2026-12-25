import { useEffect, useMemo } from 'react';
import { click, useMetronome } from '../audio.js';
import TabView, { playEvent } from '../components/TabView.jsx';
import { useStored } from '../store.js';
import { RIFFS, timeline } from '../riffs.js';

const COUNT_IN = 8;

export default function Riffs({ fr }) {
  const [rid, setRid] = useStored('riff-current', RIFFS[0].id);
  const [speed, setSpeed] = useStored('riff-speed', 60);
  const [loop, setLoop] = useStored('riff-loop', true);
  const [clk, setClk] = useStored('riff-click', true);
  const riff = RIFFS.find((r) => r.id === rid) ?? RIFFS[0];
  const { starts, total } = useMemo(() => timeline(riff), [riff]);
  const bpm = Math.max(30, Math.round((riff.bpm * speed) / 100));

  const metro = useMetronome(bpm, 2, (n, t) => {
    const k = n - COUNT_IN;
    if (clk && n % 2 === 0) click(t, k < 0 ? n === 0 : k % 8 === 0);
    if (k < 0) return;
    if (!loop && k >= total) return;
    const pos = k % total;
    const i = starts.indexOf(pos);
    if (i >= 0) playEvent(riff.events[i], t);
  });

  const k = metro.step - COUNT_IN;
  const counting = metro.running && k < 0;
  const pos = k >= 0 ? k % total : -1;
  let cur = -1;
  if (pos >= 0) for (let i = 0; i < starts.length; i++) if (starts[i] <= pos) cur = i;

  useEffect(() => {
    if (metro.running && !loop && k >= total) metro.stop();
  }, [k, loop, total, metro.running]);

  return (
    <section>
      <div className="section-head">
        <h2>Riffs</h2>
        <p className="muted">Une ligne par corde, Mi grave en bas. Le chiffre est la case à jouer, 0 = corde à vide. Touche une note pour l’entendre.</p>
      </div>
      <div className="chips scroll" role="group" aria-label="Riffs">
        {RIFFS.map((r) => (
          <button type="button" key={r.id} aria-pressed={r.id === riff.id} onClick={() => { metro.stop(); setRid(r.id); }}>
            {r.name} <span className="ex">· {r.level}</span>
          </button>
        ))}
      </div>

      <div className="stage-box riff-box">
        <div className="riff-head">
          <h3 className="song-title">{riff.name}</h3>
          <p className="muted">{counting ? 'Décompte…' : riff.tip}</p>
        </div>
        <TabView events={riff.events} cur={cur} fr={fr} label={`Tablature : ${riff.name}`} />
        <div className="row riff-ctl">
          <button type="button" id="riff-play" className="primary big" onClick={metro.toggle}>{metro.running ? 'Arrêter' : 'Jouer'}</button>
          <label className="field riff-speed">Vitesse : {speed} % ({bpm} BPM)
            <input type="range" id="riff-speed" min="25" max="120" step="5" value={speed} onChange={(e) => setSpeed(+e.target.value)} />
          </label>
          <div className="row tight">
            {[50, 75, 100].map((v) => <button type="button" key={v} aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v} %</button>)}
          </div>
          <label className="toggle"><input type="checkbox" id="riff-loop" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> En boucle</label>
          <label className="toggle"><input type="checkbox" id="riff-click" checked={clk} onChange={(e) => setClk(e.target.checked)} /> Clic</label>
        </div>
      </div>
      <p className="muted small">
        PM = palm mute (tranchant de la main posé sur les cordes près du chevalet). h = hammer-on, p = pull-off.
        Commence à 50 %, et n’accélère que quand c’est propre trois fois de suite.
      </p>
    </section>
  );
}
