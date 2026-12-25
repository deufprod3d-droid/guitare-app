// Lecture et écoute d'une tablature, partagées par l'onglet Tablatures et la séance du jour.
import { useEffect, useMemo, useRef, useState } from 'react';
import { noteName } from '../music.js';
import { ac } from '../audio.js';
import { pitchesOf, where } from '../tabs.js';
import { timeline } from '../riffs.js';
import { usePitch, useKeepListening, Judge } from '../pitch.js';
import TabView, { playEvent } from './TabView.jsx';
import MiniNeck from './MiniNeck.jsx';

// joue une suite d'évènements ; renvoie de quoi suivre la position et arrêter
function playAll(events, bpm, from = 0) {
  const c = ac();
  const eighth = 30 / bpm;
  const { starts } = timeline({ events });
  const t0 = c.currentTime + 0.1;
  const base = starts[from] ?? 0;
  const srcs = events.flatMap((e, i) => {
    if (i < from) return [];
    const notes = playEvent(e, t0 + (starts[i] - base) * eighth);
    // un silence coupe la note qui le précède
    if (events[i + 1] && !events[i + 1].n.length) notes.forEach((s) => s.stop(t0 + (starts[i + 1] - base) * eighth));
    return notes;
  });
  return { t0, eighth, starts, base, srcs };
}

export function usePlayer(events, bpm) {
  const [pos, setPos] = useState(-1);
  const run = useRef(null);
  // cut : coupe aussi les notes déjà programmées (sinon la dernière finit de sonner)
  function stop(cut = true) {
    if (run.current) {
      cancelAnimationFrame(run.current.raf);
      if (cut) run.current.srcs.forEach((s) => { try { s.stop(); } catch { /* déjà finie */ } });
    }
    run.current = null;
    setPos(-1);
  }
  function play(from = 0) {
    stop();
    const p = playAll(events, bpm, from);
    const tick = () => {
      const t = (ac().currentTime - p.t0) / p.eighth + p.base;
      let k = -1;
      for (let i = 0; i < p.starts.length; i++) if (p.starts[i] <= t) k = i;
      const end = (p.starts.at(-1) ?? 0) + (events.at(-1)?.d ?? 0);
      if (t > end) { stop(false); return; }
      setPos(t < p.base ? -1 : k);
      run.current.raf = requestAnimationFrame(tick);
    };
    run.current = { raf: requestAnimationFrame(tick), srcs: p.srcs };
  }
  useEffect(() => () => stop(), [events]);
  return { pos, playing: pos >= 0 || !!run.current, play, stop };
}

// ---------- Écoute de la guitare ----------
export function Listen({ pitch, heard, fr }) {
  const label = { off: 'Écoute coupée', mic: 'J’écoute avec le micro', studio: 'J’écoute la guitare branchée (Studio)', error: 'Micro refusé' }[pitch.status];
  return (
    <div className="tabs-listen">
      <span className={'tabs-led' + (pitch.status === 'mic' || pitch.status === 'studio' ? ' on' : '')} aria-hidden="true" />
      <span>{label}</span>
      {(pitch.status === 'mic' || pitch.status === 'studio')
        ? <>
          <b className="tabs-heard" aria-live="polite">{heard != null ? noteName(heard, fr) : '…'}</b>
          <button type="button" onClick={pitch.stop}>Couper</button>
        </>
        : <button type="button" id="listen-start" className="primary" onClick={pitch.start}>🎤 Écouter ma guitare</button>}
      {pitch.status === 'error' && <p className="warn small">Autorise le micro (cadenas à gauche de l’adresse), ou branche ta guitare dans l’onglet Studio.</p>}
      {pitch.status === 'off' && <p className="muted small">Guitare électrique : branche-la d’abord dans l’onglet Studio, l’app l’écoutera directement. Acoustique : le micro de l’ordinateur suffit.</p>}
    </div>
  );
}

// Une tab à jouer note par note, avec le manche dessous
export function PlayTab({ events, bpm, bar = 8, rhythm = false, fr, keep }) {
  const n = events.length;
  const [k, setK] = useState(0);
  const [marks, setMarks] = useState([]);
  const [msg, setMsg] = useState('');
  const [heard, setHeard] = useState(null);
  const [loops, setLoops] = useState(0);
  const judge = useRef(new Judge());
  const player = usePlayer(events, bpm);
  const finished = k >= n;
  const all = useMemo(() => events.flatMap((e) => e.n), [events]);
  function advance() { setMsg(''); if (k === n - 1) setLoops((x) => x + 1); setK(k + 1); }
  const pitch = usePitch((fz) => {
    setHeard(fz.midi != null ? Math.round(fz.midi) : null);
    if (finished || player.playing) return;
    const r = judge.current.frame(fz, pitchesOf(events[k]));
    if (r === 'hit') {
      setMarks((m) => { const c = [...m]; if (c[k] !== 'bad') c[k] = 'ok'; return c; });
      advance();
    } else if (r) {
      setMarks((m) => { const c = [...m]; c[k] = 'bad'; return c; });
      setMsg(`Tu joues ${noteName(r[1], fr)}. Il faut ${where(...events[k].n[0])}.`);
    }
  });
  useKeepListening(pitch, keep);
  const on = pitch.status === 'mic' || pitch.status === 'studio';
  const shown = events[Math.min(player.playing && player.pos >= 0 ? player.pos : k, n - 1)];
  const ok = marks.filter((m) => m === 'ok').length;
  function again() { player.stop(); setK(0); setMarks([]); setMsg(''); judge.current.reset(); }
  return (
    <>
      <Listen pitch={pitch} heard={heard} fr={fr} />
      <TabView events={events} cur={player.playing ? player.pos : finished ? -1 : k} marks={marks} fr={fr} bar={bar} rhythm={rhythm} label="Tablature à jouer" />
      <p className="neck-cap"><span className="muted">{finished && !player.playing ? 'Dernière note :' : 'À jouer :'}</span> <b>{where(...shown.n[0])}</b></p>
      <MiniNeck notes={shown.n} all={all} fr={fr} label={'Manche : ' + where(...shown.n[0])} />
      {msg && <p className="warn" role="status">{msg}</p>}
      {finished && <p className="good-txt" role="status">✓ Tu es allé au bout{ok ? ` : ${ok} notes sur ${n} du premier coup` : ''}. {loops < 3 ? 'Recommence, un peu plus régulier.' : `Déjà ${loops} fois !`}</p>}
      <div className="row">
        <button type="button" id="pt-listen" onClick={() => (player.playing ? player.stop() : player.play(0))}>{player.playing ? '■ Arrêter' : '▶ Écouter l’exemple'}</button>
        {finished
          ? <button type="button" id="pt-again" onClick={again}>↺ Recommencer</button>
          : <button type="button" id="pt-next" onClick={() => { player.stop(); judge.current.reset(); advance(); }}>{on ? 'Passer cette note' : 'Jouée → suivante'}</button>}
      </div>
    </>
  );
}
