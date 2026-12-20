import { useEffect, useRef, useState } from 'react';
import { CHORDS, CHORD, PROGRESSIONS, chordNotes } from '../music.js';
import { click, strum, useMetronome } from '../audio.js';
import { useStored } from '../store.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { Tempo } from './Rhythm.jsx';

function Progression() {
  const [seq, setSeq] = useStored('trainer-seq', PROGRESSIONS[1].seq);
  const [bars, setBars] = useStored('trainer-bars', 2);
  const [bpm, setBpm] = useStored('trainer-bpm', 70);
  const [play, setPlay] = useStored('trainer-strum', true);
  const list = seq.filter((id) => CHORD[id]);

  // 1 mesure de décompte, puis "bars" mesures de 4 temps par accord
  const metro = useMetronome(bpm, 1, (n, t) => {
    click(t, n % 4 === 0);
    if (n >= 4 && n % 4 === 0 && play && list.length) {
      const idx = Math.floor((n - 4) / 4 / bars) % list.length;
      strum(chordNotes(CHORD[list[idx]]), true, t);
    }
  });

  const n = metro.step;
  const counting = n >= 0 && n < 4;
  const idx = n >= 4 ? Math.floor((n - 4) / 4 / bars) % Math.max(1, list.length) : 0;
  const cur = list.length ? CHORD[list[idx]] : null;
  const nxt = list.length ? CHORD[list[(idx + 1) % list.length]] : null;
  const beat = n < 0 ? -1 : n % 4;

  const add = (id) => { metro.stop(); setSeq([...list, id].slice(-16)); };

  return (
    <>
      <div className="stage-box trainer">
        <div className="now-chord">
          {cur ? (
            <>
              <div className="now-main">
                <span className="label">{counting ? 'Prépare-toi' : 'Joue'}</span>
                <b>{cur.name}</b>
                <ChordDiagram chord={cur} width={150} />
              </div>
              <div className="now-next">
                <span className="label">Ensuite</span>
                <b>{nxt.name}</b>
                <ChordDiagram chord={nxt} width={96} />
              </div>
            </>
          ) : <p className="muted">Ajoute des accords ci-dessous.</p>}
        </div>
        <div className="beats" aria-hidden="true">
          {[0, 1, 2, 3].map((b) => <i key={b} className={beat === b ? 'on' : ''}>{b + 1}</i>)}
        </div>
        <div className="seq scroll">
          {list.map((id, i) => <span key={i} className={'seq-chip' + (n >= 4 && i === idx ? ' on' : '')}>{CHORD[id].name}</span>)}
        </div>
        <div className="controls">
          <Tempo bpm={bpm} setBpm={setBpm} idPrefix="trainer" />
          <div className="row">
            <button type="button" id="trainer-play" className="primary big" onClick={metro.toggle} disabled={!list.length}>
              {metro.running ? 'Arrêter' : 'Démarrer'}
            </button>
            <label className="field">Mesures par accord
              <select id="trainer-bars" value={bars} onChange={(e) => setBars(+e.target.value)}>
                {[1, 2, 4].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label className="toggle"><input type="checkbox" id="trainer-strum" checked={play} onChange={(e) => setPlay(e.target.checked)} /> Jouer l’accord</label>
          </div>
        </div>
      </div>

      <h3 className="h3">Grilles toutes prêtes</h3>
      <div className="chips wrapchips">
        {PROGRESSIONS.map((p) => (
          <button type="button" key={p.id} aria-pressed={p.seq.join() === list.join()}
            onClick={() => { metro.stop(); setSeq(p.seq); setBars(p.bars); }}>{p.name}</button>
        ))}
      </div>
      <h3 className="h3">Ta grille</h3>
      <p className="muted small">Touche un accord pour l’ajouter à la fin.</p>
      <div className="chips wrapchips">
        {CHORDS.map((c) => <button type="button" key={c.id} onClick={() => add(c.id)}>{c.name}{c.id === 'Fbarre' ? ' barré' : ''}</button>)}
        <button type="button" className="ghost" onClick={() => { metro.stop(); setSeq(list.slice(0, -1)); }}>Retirer le dernier</button>
        <button type="button" className="ghost" onClick={() => { metro.stop(); setSeq([]); }}>Tout effacer</button>
      </div>
    </>
  );
}

function Challenge() {
  const [a, setA] = useStored('challenge-a', 'Em');
  const [b, setB] = useStored('challenge-b', 'Am');
  const [best, setBest] = useStored('challenge-best', {});
  const [, setHist] = useStored('challenge-history', []);
  const [left, setLeft] = useState(null); // secondes restantes, null = arrêté
  const [score, setScore] = useState(0);
  const [last, setLast] = useState(null);
  const end = useRef(0);
  const key = [a, b].sort().join('|');

  useEffect(() => {
    if (left == null) return undefined;
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000));
      setLeft(s);
    }, 100);
    return () => clearInterval(id);
  }, [left == null]);

  useEffect(() => {
    if (left !== 0) return;
    setLast(score);
    setBest((bs) => (score > (bs[key] ?? 0) ? { ...bs, [key]: score } : bs));
    if (score > 0) setHist((h) => [...h, { key, score, t: Date.now() }].slice(-500));
    setLeft(null);
  }, [left]);

  function start() { end.current = Date.now() + 60000; setScore(0); setLast(null); setLeft(60); }
  const records = Object.entries(best).sort((x, y) => y[1] - x[1]);

  return (
    <>
      <div className="stage-box challenge">
        <div className="pair">
          <figure><ChordDiagram chord={CHORD[a]} width={110} /><figcaption>{CHORD[a].name}</figcaption></figure>
          <span className="swap">↔</span>
          <figure><ChordDiagram chord={CHORD[b]} width={110} /><figcaption>{CHORD[b].name}</figcaption></figure>
        </div>
        <div className="timer">
          <b>{left ?? 60}</b><span>secondes</span>
        </div>
        {left != null ? (
          <button type="button" id="challenge-plus" className="primary huge" onClick={() => setScore((s) => s + 1)}>
            +1 changement <span>{score}</span>
          </button>
        ) : (
          <div className="row">
            <label className="field">Accord 1
              <select id="challenge-a" value={a} onChange={(e) => setA(e.target.value)}>
                {CHORDS.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.fr}</option>)}
              </select>
            </label>
            <label className="field">Accord 2
              <select id="challenge-b" value={b} onChange={(e) => setB(e.target.value)}>
                {CHORDS.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.fr}</option>)}
              </select>
            </label>
            <button type="button" id="challenge-start" className="primary big" onClick={start}>Lancer 60 s</button>
          </div>
        )}
        {last != null && (
          <p className="result">{last} changements{last >= (best[key] ?? 0) && last > 0 ? ' : nouveau record !' : ` · record ${best[key]}`}</p>
        )}
      </div>
      <h3 className="h3">Tes records</h3>
      {records.length ? (
        <div className="records">
          {records.map(([k, v]) => {
            const [x, y] = k.split('|');
            return (
              <div key={k} className="rec">
                <span>{CHORD[x]?.name} ↔ {CHORD[y]?.name}</span>
                <span className="rec-bar"><i style={{ width: `${Math.min(100, (v / 60) * 100)}%` }} /></span>
                <b>{v}</b>
              </div>
            );
          })}
        </div>
      ) : <p className="muted">Pas encore de record. Un changement compte quand les deux accords sonnent proprement.</p>}
    </>
  );
}

export default function Trainer() {
  const [mode, setMode] = useStored('trainer-mode', 'prog');
  return (
    <section>
      <div className="section-head">
        <h2>Exercices</h2>
        <div className="seg" role="group" aria-label="Exercice">
          <button type="button" aria-pressed={mode === 'prog'} onClick={() => setMode('prog')}>Enchaînements</button>
          <button type="button" aria-pressed={mode === 'defi'} onClick={() => setMode('defi')}>Défi 1 minute</button>
        </div>
      </div>
      {mode === 'prog' ? <Progression /> : <Challenge />}
    </section>
  );
}
