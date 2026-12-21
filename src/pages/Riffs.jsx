import { useEffect, useMemo, useRef } from 'react';
import { TUNING, STRINGS } from '../music.js';
import { click, pluck, useMetronome } from '../audio.js';
import { useStored } from '../store.js';
import { RIFFS, timeline } from '../riffs.js';

const W = 38;      // largeur d'une croche
const X0 = 44;     // marge des noms de cordes
const Y0 = 40;     // première corde (Mi aigu)
const GAP = 24;    // écart entre cordes
const yOf = (s) => Y0 + (5 - s) * GAP; // Mi aigu en haut, comme une vraie tablature
const COUNT_IN = 8;

function playEvent(e, t) {
  const vol = e.t ? 0.32 : 0.45;
  e.n.forEach(([s, f], i) => pluck(TUNING[s] + f, t + i * 0.006, e.n.length > 1 ? vol * 0.75 : vol, e.pm ? 0.18 : 0));
}

function Tab({ riff, cur, fr }) {
  const { starts, total } = useMemo(() => timeline(riff), [riff]);
  const width = X0 + total * W + 20;
  const wrap = useRef(null);
  // Garde la note jouée visible
  useEffect(() => {
    if (cur < 0 || !wrap.current) return;
    const x = X0 + starts[cur] * W;
    const el = wrap.current;
    if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 80) el.scrollTo({ left: Math.max(0, x - 120), behavior: 'smooth' });
  }, [cur, starts]);

  return (
    <div className="scroll tab-wrap" ref={wrap}>
      <svg className="tab" viewBox={`0 0 ${width} ${Y0 + 5 * GAP + 34}`} style={{ width, minWidth: width }} role="img"
        aria-label={`Tablature : ${riff.name}`}>
        {Array.from({ length: Math.floor(total / 8) + 1 }, (_, b) => (
          <line key={'b' + b} x1={X0 + b * 8 * W} x2={X0 + b * 8 * W} y1={yOf(5)} y2={yOf(0)} className="tab-bar" />
        ))}
        {STRINGS.map((s, i) => (
          <g key={i}>
            <line x1={X0} x2={X0 + total * W} y1={yOf(i)} y2={yOf(i)} className="tab-line" />
            <text x={X0 - 14} y={yOf(i) + 5} className="tab-str">{i === 5 ? (fr ? 'mi' : 'e') : fr ? s.fr : s.en}</text>
          </g>
        ))}
        {riff.events.map((e, k) => {
          const x = X0 + starts[k] * W + W / 2;
          const on = k === cur;
          return (
            <g key={k} className={'tab-ev' + (on ? ' on' : '')} onClick={() => playEvent(e, 0)}>
              {on && <rect x={x - W / 2 + 2} y={yOf(5) - 14} width={W * e.d - 4} height={5 * GAP + 28} rx="8" className="tab-now" />}
              {e.pm && <text x={x} y={Y0 - 18} className="tab-tech">PM</text>}
              {e.t && <text x={x} y={Y0 - 18} className="tab-tech">{e.t}</text>}
              {e.n.map(([s, f]) => (
                <g key={s}>
                  <rect x={x - 12} y={yOf(s) - 11} width="24" height="22" rx="5" className="tab-bg" />
                  <text x={x} y={yOf(s) + 6} className="tab-fret">{f}</text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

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
        <Tab riff={riff} cur={cur} fr={fr} />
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
