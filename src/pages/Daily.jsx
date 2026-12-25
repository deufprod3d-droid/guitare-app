import { useEffect, useMemo, useRef, useState } from 'react';
import { CHORD, STRINGS, chordNotes, noteName } from '../music.js';
import { pluck, strum } from '../audio.js';
import { TIMER0, dayKey, elapsed, useStored } from '../store.js';
import { usePitch, useKeepListening } from '../pitch.js';
import { LEVELS0, RATES, applyRates, program } from '../session.js';
import { PlayTab } from '../components/TabPlay.jsx';
import ChordDiagram from '../components/ChordDiagram.jsx';
import ChordListen from '../components/ChordListen.jsx';

// État de la séance : { day, guitar, step, rates, done } ; il survit à un changement d'onglet.
function useDaily(guitar) {
  const [st, setSt] = useStored('daily', null);
  const [levels, setLevels] = useStored('daily-levels', LEVELS0);
  const today = dayKey();
  const mine = st && st.day === today ? st : null;
  const running = !!mine && !mine.done && mine.guitar === guitar.id;
  const steps = useMemo(() => program(levels, guitar.id, today), [levels, guitar.id, today]);
  return { st: mine, setSt, levels, setLevels, today, running, steps };
}

const Minutes = ({ steps }) => steps.reduce((a, s) => a + s.min, 0);

// Carte en haut de la page d'accueil
export function DailyCard({ guitar }) {
  const { st, running, steps } = useDaily(guitar);
  const done = st?.done;
  return (
    <div className={'daily-card' + (done ? ' done' : '')}>
      <div>
        <h2>{done ? 'Séance du jour faite ✓' : 'Ma séance du jour'}</h2>
        <p>{done ? 'Bravo. Reviens demain : la suite est prête.' : steps.map((s) => s.kind === 'tune' ? s.title : s.item.name).join(' · ')}</p>
      </div>
      <a className="daily-go" href="#seance">{done ? 'Voir la suite' : running ? 'Reprendre' : <>Commencer · <Minutes steps={steps} /> min</>}</a>
    </div>
  );
}

// ---------- Étape 1 : accorder ----------
function TuneStep({ fr, elec, keep }) {
  const [cur, setCur] = useState(0);
  const [ok, setOk] = useState([]);
  const [diff, setDiff] = useState(null); // écart en demi-tons
  const mem = useRef({ hist: [], run: 0, quiet: 0, wait: false });
  const nOk = ok.filter(Boolean).length;
  function choose(i) { setCur(i); setDiff(null); Object.assign(mem.current, { hist: [], run: 0, wait: false }); pluck(STRINGS[i].midi); }
  const pitch = usePitch(({ midi }) => {
    const m = mem.current;
    if (midi == null) { m.run = 0; if (++m.quiet > 8) { m.wait = false; m.hist = []; setDiff(null); } return; }
    m.quiet = 0;
    let d = midi - STRINGS[cur].midi;
    if (Math.abs(d - 12) < 1.5) d -= 12; // l'octave est parfois entendue à la place de la note
    if (m.wait && Math.abs(d) > 2) return; // la corde d'avant résonne encore
    m.wait = false;
    m.hist = [...m.hist, d].slice(-5);
    const med = [...m.hist].sort((a, b) => a - b)[m.hist.length >> 1];
    setDiff(med);
    m.run = Math.abs(med) < 0.07 ? m.run + 1 : 0;
    if (m.run >= 8) {
      const next = [...ok]; next[cur] = true; setOk(next);
      const to = [1, 2, 3, 4, 5].map((x) => (cur + x) % 6).find((i) => !next[i]);
      Object.assign(m, { hist: [], run: 0, wait: true });
      setDiff(null);
      if (to != null) setCur(to);
    }
  });
  useKeepListening(pitch, keep);
  const on = pitch.status === 'mic' || pitch.status === 'studio';
  const s = STRINGS[cur];
  let msg = on ? `Gratte la corde de ${s.label}, seule.` : 'Active l’écoute, ou touche une corde pour entendre sa note et accorder à l’oreille.';
  if (nOk === 6) msg = '✓ Les 6 cordes sont justes. Tu peux passer à la suite.';
  else if (on && diff != null) {
    if (Math.abs(diff) > 2.5) msg = `J’entends ${noteName(s.midi + diff, fr)}. Vérifie que tu joues la corde de ${s.label} ; si c’est bien elle, elle est beaucoup trop ${diff < 0 ? 'basse' : 'haute'}.`;
    else msg = Math.abs(diff) < 0.07 ? 'Juste ! Laisse sonner…' : diff < 0 ? 'Trop bas : tends un peu la corde.' : 'Trop haut : détends un peu la corde.';
  }
  return (
    <>
      <div className="tabs-listen">
        <span className={'tabs-led' + (on ? ' on' : '')} aria-hidden="true" />
        <span>{{ off: 'Écoute coupée', mic: 'J’écoute avec le micro', studio: 'J’écoute la guitare branchée (Studio)', error: 'Micro refusé' }[pitch.status]}</span>
        {on ? <button type="button" onClick={pitch.stop}>Couper</button>
          : <button type="button" id="tune-start" className="primary" onClick={pitch.start}>🎤 Écouter ma guitare</button>}
        {pitch.status === 'error' && <p className="warn small">Autorise le micro (cadenas à gauche de l’adresse), ou accorde à l’oreille.</p>}
        {pitch.status === 'off' && elec && <p className="muted small">Pour écouter ta guitare branchée, connecte-la d’abord dans <a href="#studio">le Studio</a>, puis reviens ici : ta séance t’attend.</p>}
      </div>
      <div className="tune-strings" role="group" aria-label="Cordes">
        {STRINGS.map((x, i) => (
          <button type="button" key={x.n} aria-pressed={i === cur} className={ok[i] ? 'ok' : ''} onClick={() => choose(i)}>
            <b>{ok[i] ? '✓' : fr ? x.fr : x.en}</b><span>{x.label}</span>
          </button>
        ))}
      </div>
      <div className="tune-meter" aria-hidden="true"><em />{diff != null && <i className={Math.abs(diff) < 0.07 ? 'ok' : ''} style={{ left: `${50 + Math.max(-1, Math.min(1, diff)) * 46}%` }} />}</div>
      <p className="tabs-ask" role="status">{msg}</p>
      {elec && <p className="muted small">Avec ton vibrato, tendre une corde fait baisser les autres : refais un tour à la fin. Si les trois pièces du sillet sont serrées, accorde avec les petites vis du chevalet.</p>}
    </>
  );
}

// ---------- Étape 3 : accord ou changement ----------
function ChordStep({ item, fr, keep }) {
  const [hits, setHits] = useState(0);
  const two = item.chords.length > 1;
  const goal = two ? 8 : 5;
  const target = CHORD[item.chords[hits % item.chords.length]];
  return (
    <>
      <p>{two
        ? 'Joue le premier accord, puis l’autre, et ainsi de suite. Va lentement : un changement propre vaut mieux que trois ratés.'
        : 'Pose les doigts, gratte, écoute. Puis enlève la main et repose les doigts : c’est ce geste qu’on apprend.'}</p>
      <div className="daily-chords">
        {item.chords.map((id) => {
          const c = CHORD[id];
          return (
            <figure key={id} className={two && c === target ? 'now' : ''}>
              <ChordDiagram chord={c} width={150} />
              <figcaption><b>{c.name}</b> <span className="muted">{c.fr}</span></figcaption>
              <button type="button" onClick={() => strum(chordNotes(c))}>🔊 Écouter</button>
            </figure>
          );
        })}
        <div className="daily-tips">
          {item.chords.map((id) => <p key={id}><b>{CHORD[id].name} :</b> {CHORD[id].tip}</p>)}
          <p className="muted small">1 = index, 2 = majeur, 3 = annulaire, 4 = auriculaire.</p>
        </div>
      </div>
      <div className="daily-count">
        <div className="tabs-dots" aria-hidden="true">{Array.from({ length: goal }, (_, i) => <i key={i} className={i < hits ? 'ok' : ''} />)}</div>
        <span role="status">{hits >= goal ? `✓ ${hits} réussis, objectif atteint !` : `${hits} / ${goal} ${two ? 'changements' : 'fois'}${two ? ` · à toi : ${target.name}` : ''}`}</span>
        <button type="button" id="chord-plus" onClick={() => setHits((h) => h + 1)}>+1 réussi</button>
      </div>
      <ChordListen target={target} fr={fr} keep={keep} onHit={() => setHits((h) => h + 1)} />
    </>
  );
}

// Temps conseillé pour l'étape
function StepClock({ min }) {
  const [t0] = useState(Date.now);
  const [now, setNow] = useState(t0);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const part = Math.min(1, (now - t0) / (min * 60000));
  const left = Math.max(1, Math.ceil(min * (1 - part)));
  return (
    <div className="step-clock">
      <div className="bar slim" aria-hidden="true"><span style={{ width: `${part * 100}%` }} /></div>
      <span className="muted small">{part >= 1 ? 'Temps conseillé écoulé : passe à la suite quand tu veux.' : `Encore ${left} min environ`}</span>
    </div>
  );
}

const rateLabel = (id) => RATES.find((r) => r.id === id)?.short;

// Ce qui change la prochaine fois, en une phrase
function tomorrow(s, after, rate) {
  const n = after[s.key]?.n ?? 0;
  if (n >= s.list.length) return 'tout est vu, on révise';
  const name = s.list[n].name;
  if (!rate) return `on fera ${name}`;
  return s.list[n].id === s.item.id ? `on refait ${name}` : `${rate === 'dur' ? 'on revient à' : 'on passe à'} ${name}`;
}

function Report({ steps, rates, levels, onSave, onBack }) {
  const [timer] = useStored('practice-timer', TIMER0);
  const [min, setMin] = useState(() => Math.max(1, Math.round(elapsed(timer) / 60000)));
  const after = applyRates(levels, steps, rates);
  const count = rates.filter(Boolean).length;
  return (
    <form className="stage-box daily-report" onSubmit={(e) => { e.preventDefault(); onSave(Math.max(1, Math.min(600, Math.round(+min || 1))), after); }}>
      <h3>{count === steps.length ? 'Séance terminée, bravo !' : 'Bilan'}</h3>
      <ul className="daily-list">
        {steps.map((s, i) => (
          <li key={s.kind} className={rates[i] ? 'ok' : ''}>
            <i aria-hidden="true">{rates[i] ? '✓' : '–'}</i>
            <div><b>{s.title}</b> <span className="muted">{s.item.name}{!rates[i] ? ' · pas fait' : s.key ? ` · ${rateLabel(rates[i])}` : ''}</span>
              {s.key && <p>La prochaine fois : {tomorrow(s, after, rates[i])}.</p>}</div>
          </li>
        ))}
      </ul>
      {count > 0 && <div className="row">
        <label className="field">Durée (minutes)<input type="number" id="daily-min" min="1" max="600" value={min} onChange={(e) => setMin(e.target.value)} /></label>
      </div>}
      <div className="row">
        <button type="submit" id="daily-save" className="primary big">{count ? 'Enregistrer dans le journal' : 'Quitter, je la ferai plus tard'}</button>
        <button type="button" className="ghost" onClick={onBack}>← Revenir à la séance</button>
      </div>
    </form>
  );
}

export default function Daily({ fr, guitar }) {
  const { st, setSt, levels, setLevels, today, running, steps } = useDaily(guitar);
  const [timer, setTimer] = useStored('practice-timer', TIMER0);
  const [, setSessions] = useStored('practice-sessions', []);
  const elec = guitar.id === 'electrique';
  const top = useRef(null);
  const keep = useRef(false); // écoute déjà activée à l'étape d'avant
  const step = running ? st.step : -1;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    top.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  // le chrono du journal tourne pendant la séance (un temps non enregistré est conservé)
  const runTimer = () => setTimer((t) => (t.start ? t : { ...t, start: Date.now(), stopped: false }));
  function start() { runTimer(); setSt({ day: today, guitar: guitar.id, step: 0, rates: [], done: false, again: !!st?.done || !!st?.again }); }
  function go(rate) {
    const rates = [...st.rates]; rates[st.step] = rate;
    for (let i = 0; i < steps.length; i++) rates[i] ??= null;
    setSt({ ...st, rates, step: st.step + 1 });
  }
  function save(min, after) {
    const did = steps.map((s, i) => [s, st.rates[i]]).filter(([, r]) => r);
    if (!did.length) { // rien de fait : la séance reste à faire, le temps du chrono est gardé
      setTimer((t) => ({ ...t, start: null, acc: elapsed(t) }));
      setSt(st.again ? { ...st, done: true } : null); // une première séance a pu être faite aujourd'hui
      return;
    }
    setSessions((ss) => [...ss, {
      id: 'p' + Date.now().toString(36), t: Date.now(), day: today, min, tags: did.map(([s]) => s.tag),
      note: 'Séance guidée : ' + did.filter(([s]) => s.key).map(([s, r]) => `${s.item.name} (${rateLabel(r)})`).join(', '),
    }]);
    setLevels(after);
    setTimer(TIMER0);
    setSt({ ...st, done: true });
  }

  if (!running) {
    const done = !!st?.done;
    return (
      <section className="daily" ref={top}>
        <div className="section-head">
          <h2>{done ? 'C’est fait pour aujourd’hui' : 'Ma séance du jour'}</h2>
          <p className="muted">{done ? 'Ta séance est dans le journal. Voici la prochaine.' : 'Une étape à la fois. Tu n’as rien à choisir : suis l’app.'}</p>
        </div>
        <div className="stage-box">
          <ol className="daily-list plan">
            {steps.map((s, i) => (
              <li key={s.kind}><i aria-hidden="true">{i + 1}</i><div><b>{s.title}</b> <span className="muted">{s.min} min</span><p>{s.item.name}{s.review ? ' (révision)' : ''}</p></div></li>
            ))}
          </ol>
          <div className="row">
            <button type="button" id="daily-start" className={done ? '' : 'primary big'} onClick={start}>{done ? 'La faire maintenant' : <>Commencer · <Minutes steps={steps} /> min</>}</button>
            {done && <a className="go" href="#journal">Voir le journal →</a>}
          </div>
          <p className="muted small">À la fin de chaque étape, tu dis si c’était dur ou facile : la séance suivante s’adapte.</p>
        </div>
      </section>
    );
  }

  if (st.step >= steps.length) {
    return (
      <section className="daily" ref={top}>
        <Report steps={steps} rates={st.rates} levels={levels} onSave={save}
          onBack={() => { const i = st.rates.findIndex((r) => !r); setSt({ ...st, step: i < 0 ? steps.length - 1 : i }); }} />
      </section>
    );
  }

  const s = steps[st.step];
  return (
    <section className="daily" ref={top}>
      <ol className="daily-steps" aria-label="Étapes">
        {steps.map((x, i) => <li key={x.kind} className={i === st.step ? 'cur' : st.rates[i] ? 'ok' : ''} aria-current={i === st.step ? 'step' : undefined}>{x.title}</li>)}
      </ol>
      <div className="stage-box tabs-play">
        <h2>{s.kind === 'tune' ? 'Accorde ta guitare' : s.item.name}</h2>
        <StepClock key={st.step} min={s.min} />
        {!timer.start && <p className="note-box">Le chrono est en pause. <button type="button" onClick={runTimer}>Reprendre</button></p>}
        {s.kind !== 'tune' && s.item.tip && <p>{s.item.tip}</p>}
        {s.kind === 'tune' && <TuneStep fr={fr} elec={elec} keep={keep} />}
        {s.kind === 'warm' && <PlayTab key="warm" events={s.item.events} bpm={s.item.bpm} fr={fr} keep={keep} />}
        {s.kind === 'chord' && <ChordStep item={s.item} fr={fr} keep={keep} />}
        {s.kind === 'melody' && <PlayTab key="melody" events={s.item.events} bpm={s.item.bpm} bar={s.item.bar} rhythm fr={fr} keep={keep} />}
      </div>
      <div className="daily-foot">
        {s.kind === 'tune'
          ? <button type="button" id="rate-ok" className="primary big" onClick={() => go('ok')}>C’est accordé →</button>
          : (
            <div className="daily-rate" role="group" aria-label="Comment c’était ?">
              <b>C’est fait ? Dis-moi comment c’était :</b>
              {RATES.map((r) => <button type="button" key={r.id} id={'rate-' + r.id} onClick={() => go(r.id)}>{r.label}</button>)}
            </div>
          )}
        <div className="row tight">
          {st.step > 0 && <button type="button" className="ghost" onClick={() => setSt({ ...st, step: st.step - 1 })}>← Étape d’avant</button>}
          <button type="button" id="daily-skip" className="ghost" onClick={() => go(null)}>Passer cette étape</button>
          <button type="button" id="daily-stop" className="ghost" onClick={() => setSt({ ...st, step: steps.length })}>Arrêter là</button>
        </div>
      </div>
    </section>
  );
}
