import { useEffect, useMemo, useState } from 'react';
import { CHORD } from '../music.js';
import { TIMER0, addDays, dayKey, elapsed, fmtClock, parseDay, useStored } from '../store.js';

const TAGS = ['Accordage', 'Accords', 'Changements', 'Rythme', 'Chansons', 'Gammes', 'Oreille', 'Technique'];
const GOALS = [5, 10, 15, 20, 30, 45, 60];
const WEEKS = 16;
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const fmtDay = (k, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => parseDay(k).toLocaleDateString('fr-FR', opts);
const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);

function Tags({ value, onChange, idPrefix }) {
  return (
    <div className="chips wrapchips" role="group" aria-label="Travaillé pendant la séance">
      {TAGS.map((t) => (
        <button type="button" key={t} id={idPrefix + '-' + t} aria-pressed={value.includes(t)}
          onClick={() => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t])}>{t}</button>
      ))}
    </div>
  );
}

function SessionForm({ title, initial, withDay, onSave, onCancel, idPrefix }) {
  const [day, setDay] = useState(initial.day);
  const [min, setMin] = useState(initial.min);
  const [tags, setTags] = useState(initial.tags ?? []);
  const [note, setNote] = useState(initial.note ?? '');
  const today = dayKey();
  return (
    <form className="stage-box save-form" onSubmit={(e) => {
      e.preventDefault();
      const m = Math.max(1, Math.min(600, Math.round(+min || 0)));
      onSave({ day: day && day <= today ? day : today, min: m, tags, note: note.trim() });
    }}>
      <h3>{title}</h3>
      <div className="row">
        {withDay && (
          <label className="field">Date<input type="date" id={idPrefix + '-day'} value={day} max={today} onChange={(e) => setDay(e.target.value)} /></label>
        )}
        <label className="field">Durée (minutes)<input type="number" id={idPrefix + '-min'} min="1" max="600" value={min} onChange={(e) => setMin(e.target.value)} /></label>
      </div>
      <span className="field">Travaillé</span>
      <Tags value={tags} onChange={setTags} idPrefix={idPrefix + '-tag'} />
      <label className="field">Note (facultatif)
        <input id={idPrefix + '-note'} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. : le Fa commence à sonner, Do → Sol encore lent" />
      </label>
      <div className="row">
        <button type="submit" className="primary">Enregistrer</button>
        <button type="button" className="ghost" onClick={onCancel}>{withDay ? 'Annuler' : 'Ne pas enregistrer'}</button>
      </div>
    </form>
  );
}

export default function Journal() {
  const [timer, setTimer] = useStored('practice-timer', TIMER0);
  const [sessions, setSessions] = useStored('practice-sessions', []);
  const [goal, setGoal] = useStored('practice-goal', 15);
  const [hist] = useStored('challenge-history', []);
  const [pair, setPair] = useState(null);
  const [adding, setAdding] = useState(false);
  const [armed, setArmed] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!timer.start) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer.start]);

  const ms = elapsed(timer, now);
  const today = dayKey();

  // Minutes par jour
  const byDay = useMemo(() => {
    const m = new Map();
    sessions.forEach((s) => m.set(s.day, (m.get(s.day) ?? 0) + s.min));
    return m;
  }, [sessions]);
  const live = timer.stopped ? 0 : Math.floor(ms / 60000);
  const todayMin = (byDay.get(today) ?? 0) + live;

  let d = new Date();
  if (!byDay.get(dayKey(d))) d = addDays(d, -1);
  let streak = 0;
  while (byDay.get(dayKey(d)) > 0) { streak++; d = addDays(d, -1); }
  if (!byDay.get(today) && todayMin > 0) streak++;

  const days = [...byDay.keys()].sort();
  let bestStreak = 0;
  let run = 0;
  days.forEach((k, i) => {
    run = i > 0 && dayKey(addDays(parseDay(days[i - 1]), 1)) === k ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
  });
  bestStreak = Math.max(bestStreak, streak);

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const k = dayKey(addDays(new Date(), i - 6));
    return { k, min: (byDay.get(k) ?? 0) + (k === today ? live : 0) };
  });
  const weekMin = last7.reduce((a, x) => a + x.min, 0);
  const totalMin = sessions.reduce((a, s) => a + s.min, 0) + live;
  const scale = Math.max(goal, ...last7.map((x) => x.min));

  // Calendrier : WEEKS semaines, lundi en haut
  const t0 = new Date();
  const monday = addDays(t0, -((t0.getDay() + 6) % 7));
  const first = addDays(monday, -7 * (WEEKS - 1));
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const date = addDays(first, i);
    const k = dayKey(date);
    const min = (byDay.get(k) ?? 0) + (k === today ? live : 0);
    const lvl = k > today ? -1 : min === 0 ? 0 : min < goal / 2 ? 1 : min < goal ? 2 : 3;
    return { k, min, lvl };
  });
  // Nom du mois sur la première semaine qui le commence (au moins 3 semaines d'écart)
  const months = [];
  let lastLabel = -9;
  for (let w = 0; w < WEEKS; w++) {
    const date = addDays(first, w * 7);
    const prev = addDays(date, -7);
    const isNew = prev.getMonth() !== date.getMonth();
    const show = isNew && w - lastLabel >= 3;
    if (show) lastLabel = w;
    months.push(show ? date.toLocaleDateString('fr-FR', { month: 'short' }) : '');
  }

  // Défi 1 minute : évolution par paire
  const pairs = [...new Set(hist.map((h) => h.key))];
  const curPair = pairs.includes(pair) ? pair : pairs[pairs.length - 1];
  const tries = hist.filter((h) => h.key === curPair).slice(-24);
  const maxTry = Math.max(1, ...tries.map((h) => h.score));
  const pairName = (k) => k.split('|').map((id) => CHORD[id]?.name ?? id).join(' ↔ ');

  const sorted = [...sessions].sort((a, b) => (a.day === b.day ? b.t - a.t : a.day < b.day ? 1 : -1));
  const shown = showAll ? sorted : sorted.slice(0, 12);

  useEffect(() => {
    const onExport = (e) => e.detail?.setRows?.('#sessions', sorted.map((s) => ({
      Date: s.day, Minutes: String(s.min), Travaillé: s.tags.join(', '), Note: s.note,
    })));
    window.addEventListener('claude:export', onExport);
    return () => window.removeEventListener('claude:export', onExport);
  }, [sorted]);

  const start = () => setTimer((t) => ({ ...t, start: Date.now(), stopped: false }));
  const pause = () => setTimer((t) => ({ ...t, start: null, acc: elapsed(t) }));
  const finish = () => setTimer((t) => ({ start: null, acc: elapsed(t), stopped: true }));
  const save = (s) => {
    setSessions((ss) => [...ss, { id: newId(), t: Date.now(), ...s }]);
    setTimer(TIMER0);
    setAdding(false);
  };

  return (
    <section className="journal">
      <div className="j-top">
        <div className="j-timer">
          <h2>Journal</h2>
          <div className={'clock' + (timer.start ? ' running' : '')} aria-live="off">{fmtClock(ms)}</div>
          <div className="row tight">
            {!timer.start && !timer.stopped && (
              <button type="button" id="practice-start" className="primary big" onClick={start}>{ms > 0 ? 'Reprendre' : 'Démarrer une séance'}</button>
            )}
            {timer.start && <button type="button" id="practice-pause" className="big" onClick={pause}>Pause</button>}
            {(timer.start || (ms > 0 && !timer.stopped)) && (
              <button type="button" id="practice-stop" className="primary big" onClick={finish}>Terminer</button>
            )}
          </div>
          <p className="muted small">Le chrono continue quand tu changes d’onglet : lance-le, puis va t’entraîner.</p>
          <div className="goal">
            <div className="goal-head">
              <span>Aujourd’hui <b>{todayMin}</b> / {goal} min</span>
              <label className="field inline">Objectif
                <select id="practice-goal" value={goal} onChange={(e) => setGoal(+e.target.value)}>
                  {GOALS.map((g) => <option key={g} value={g}>{g} min</option>)}
                </select>
              </label>
            </div>
            <div className="bar slim" aria-hidden="true"><span style={{ width: `${Math.min(100, (todayMin / goal) * 100)}%` }} /></div>
            {todayMin >= goal && <p className="ok-line">Objectif du jour atteint.</p>}
          </div>
        </div>
        <div className="j-stats">
          <div className="stat main"><b>{streak}</b><span>jour{streak > 1 ? 's' : ''} d’affilée</span></div>
          <div className="stat"><b>{fmtMin(weekMin)}</b><span>sur 7 jours</span></div>
          <div className="stat"><b>{fmtMin(totalMin)}</b><span>au total</span></div>
          <div className="stat"><b>{bestStreak}</b><span>meilleure série</span></div>
        </div>
      </div>

      {timer.stopped && (
        <SessionForm title={`Séance de ${Math.max(1, Math.round(ms / 60000))} min`} idPrefix="practice"
          initial={{ day: today, min: Math.max(1, Math.round(ms / 60000)) }} onSave={save} onCancel={() => setTimer(TIMER0)} />
      )}

      <div className="j-grid">
        <div>
          <h3 className="h3">7 derniers jours</h3>
          <div className="days">
            {last7.map((x) => (
              <div key={x.k} className={'day' + (x.k === today ? ' today' : '')}>
                <span className="dname">{x.k === today ? 'Aujourd’hui' : fmtDay(x.k, { weekday: 'short', day: 'numeric' })}</span>
                <span className="dbar">
                  <i style={{ width: `${(x.min / scale) * 100}%` }} className={x.min >= goal ? 'full' : ''} />
                  <em style={{ left: `${(goal / scale) * 100}%` }} aria-hidden="true" />
                </span>
                <b>{x.min ? x.min : '–'}</b>
              </div>
            ))}
          </div>
          <p className="muted small">Le trait vertical marque ton objectif de {goal} min.</p>
        </div>
        <div>
          <h3 className="h3">{WEEKS} dernières semaines</h3>
          <div className="heat-wrap">
            <div className="heat-months" aria-hidden="true"><span />{months.map((m, i) => <span key={i}>{m}</span>)}</div>
            <div className="heat" role="img" aria-label={`Calendrier de pratique : ${days.length} jours joués`}>
                {['lun', '', 'mer', '', 'ven', '', 'dim'].map((l, i) => <span key={'d' + i} className="hd">{l}</span>)}
                {cells.map((c) => (
                  <i key={c.k} className={'l' + c.lvl + (c.k === today ? ' now' : '')} title={c.lvl < 0 ? '' : `${fmtDay(c.k)} : ${c.min} min`} />
                ))}
            </div>
          </div>
          <p className="muted small heat-legend">
            <i className="l0" /> rien <i className="l1" /> moins de la moitié <i className="l2" /> presque <i className="l3" /> objectif atteint
          </p>
        </div>
      </div>

      <h3 className="h3">Défi 1 minute : ta progression</h3>
      {tries.length ? (
        <div className="stage-box">
          <div className="row tight">
            <label className="field">Paire d’accords
              <select id="journal-pair" value={curPair} onChange={(e) => setPair(e.target.value)}>
                {pairs.map((k) => <option key={k} value={k}>{pairName(k)}</option>)}
              </select>
            </label>
            <p className="progress-line">
              {tries.length > 1
                ? <>De <b>{tries[0].score}</b> à <b>{tries[tries.length - 1].score}</b> changements en {tries.length} essais · record <b>{maxTry}</b></>
                : <>Premier essai : <b>{tries[0].score}</b> changements. Refais le défi demain pour voir la courbe.</>}
            </p>
          </div>
          <div className="tries">
            {tries.map((h, i) => (
              <div key={i} className="try" title={new Date(h.t).toLocaleDateString('fr-FR')}>
                <b>{h.score}</b>
                <span className="tcol"><i style={{ height: `${(h.score / maxTry) * 100}%` }} className={h.score === maxTry ? 'best' : ''} /></span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="muted">Pas encore d’essai. Fais le <a href="#exercices">défi 1 minute</a> dans Exercices : chaque essai s’affichera ici.</p>
      )}

      <div className="section-head j-list-head">
        <h3 className="h3">Séances</h3>
        {!adding && <button type="button" id="session-add" onClick={() => setAdding(true)}>Ajouter une séance passée</button>}
      </div>
      {adding && (
        <SessionForm title="Séance sans chrono" idPrefix="add" withDay initial={{ day: today, min: 15 }}
          onSave={save} onCancel={() => setAdding(false)} />
      )}
      {sorted.length ? (
        <ul id="sessions" className="sessions">
          {shown.map((s) => (
            <li key={s.id}>
              <span className="s-day">{fmtDay(s.day)}</span>
              <b className="s-min">{fmtMin(s.min)}</b>
              <span className="s-body">
                {s.tags.length > 0 && <span className="s-tags">{s.tags.map((t) => <em key={t}>{t}</em>)}</span>}
                {s.note && <span className="s-note">{s.note}</span>}
              </span>
              {armed === s.id
                ? <button type="button" className="danger" onClick={() => { setSessions((ss) => ss.filter((x) => x.id !== s.id)); setArmed(null); }}>Confirmer</button>
                : <button type="button" className="ghost" aria-label={`Supprimer la séance du ${fmtDay(s.day)}`} onClick={() => setArmed(s.id)}>Supprimer</button>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="stage-box empty">
          <p><b>Aucune séance pour l’instant.</b></p>
          <p className="muted">Lance le chrono en haut avant de jouer, ou ajoute une séance que tu as faite sans l’app.</p>
        </div>
      )}
      {sorted.length > 12 && (
        <button type="button" className="ghost" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Afficher moins' : `Afficher les ${sorted.length} séances`}
        </button>
      )}
    </section>
  );
}
