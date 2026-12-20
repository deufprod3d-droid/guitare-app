import { useCallback, useEffect, useRef, useState } from 'react';
import { CHORD, CHORDS, STRINGS, chordNotes, noteName } from '../music.js';
import { ac, pluck, strum } from '../audio.js';
import { useStored } from '../store.js';

const INTERVALS = [
  [1, 'Seconde mineure'], [2, 'Seconde majeure'], [3, 'Tierce mineure'], [4, 'Tierce majeure'],
  [5, 'Quarte'], [6, 'Triton'], [7, 'Quinte'], [8, 'Sixte mineure'], [9, 'Sixte majeure'],
  [10, 'Septième mineure'], [11, 'Septième majeure'], [12, 'Octave'],
];
const INT_LEVELS = { facile: [4, 7, 12], moyen: [3, 4, 5, 7, 12], tout: INTERVALS.map((i) => i[0]) };
const QUALITY = { maj: ['Majeur', [0, 7, 12, 16, 19]], min: ['Mineur', [0, 7, 12, 15, 19]], dom7: ['Septième', [0, 7, 10, 16, 19]] };
const CHORD_PRESETS = [['Em', 'Am'], ['Em', 'G'], ['G', 'C', 'D'], ['A', 'D', 'E'], ['Am', 'F', 'C', 'G'], ['E', 'E7']];

const MODES = [
  { id: 'majmin', name: 'Majeur ou mineur', hint: 'Joyeux ou triste ? La base de toute l’oreille musicale.' },
  { id: 'chords', name: 'Quel accord ?', hint: 'Reconnaître les accords que tu sais jouer, pour retrouver une chanson à l’oreille.' },
  { id: 'strings', name: 'Quelle corde ?', hint: 'Les six cordes à vide : utile pour accorder sans appareil.' },
  { id: 'intervals', name: 'Intervalles', hint: 'L’écart entre deux notes, de la seconde à l’octave.' },
];

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export default function Ear({ fr }) {
  const [mode, setMode] = useStored('ear-mode', 'majmin');
  const [withSeventh, setWithSeventh] = useStored('ear-seventh', false);
  const [chordSet, setChordSet] = useStored('ear-chords', ['Em', 'Am', 'G', 'C']);
  const [style, setStyle] = useStored('ear-style', 'strum');
  const [refE, setRefE] = useStored('ear-ref', true);
  const [level, setLevel] = useStored('ear-int-level', 'facile');
  const [auto, setAuto] = useStored('ear-auto', true);
  const [stats, setStats] = useStored('ear-stats', {});
  const [best, setBest] = useStored('ear-best', {});
  const [q, setQ] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | asking | right | wrong
  const [picked, setPicked] = useState(null);
  const [sess, setSess] = useState({ ok: 0, n: 0, streak: 0 });
  const nextTimer = useRef(0);

  // Réponses possibles du mode courant
  const items = mode === 'majmin' ? ['maj', 'min', ...(withSeventh ? ['dom7'] : [])]
    : mode === 'chords' ? chordSet.filter((id) => CHORD[id])
    : mode === 'strings' ? [0, 1, 2, 3, 4, 5].map(String)
    : INT_LEVELS[level].map(String);

  const label = (it) => {
    if (mode === 'majmin') return QUALITY[it][0];
    if (mode === 'chords') return CHORD[it].name + (it === 'Fbarre' ? ' barré' : '');
    if (mode === 'strings') { const s = STRINGS[+it]; return `${fr ? s.fr : s.en} · corde ${s.n}`; }
    return INTERVALS.find((i) => i[0] === +it)[1];
  };

  const play = useCallback((item, root) => {
    const c = ac();
    const t = c.currentTime + 0.05;
    if (mode === 'majmin') {
      strum(QUALITY[item][1].map((x) => root + x), true, t, 0.03);
    } else if (mode === 'chords') {
      const notes = chordNotes(CHORD[item]);
      if (style === 'arp') notes.forEach((m, i) => pluck(m, t + i * 0.22, 0.45));
      else strum(notes, true, t, 0.025);
    } else if (mode === 'strings') {
      if (refE) { pluck(40, t, 0.5); pluck(STRINGS[+item].midi, t + 1.2, 0.5); }
      else pluck(STRINGS[+item].midi, t, 0.5);
    } else {
      pluck(root, t, 0.5);
      pluck(root + +item, t + 0.8, 0.5);
      pluck(root, t + 1.9, 0.4);
      pluck(root + +item, t + 1.9, 0.4);
    }
  }, [mode, style, refE]);

  const statKey = (it) => `${mode}:${it}`;
  const fresh = q && q.mode === mode && items.includes(q.answer);
  const st = fresh ? status : 'idle';
  const acc = (it) => { const s = stats[statKey(it)]; return s && s.n ? s.ok / s.n : 0.5; };

  function ask() {
    clearTimeout(nextTimer.current);
    if (items.length < 2) return;
    // Les réponses souvent ratées reviennent plus souvent
    const weights = items.map((it) => 1 + 2 * (1 - acc(it)));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let answer = items[items.length - 1];
    for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) { answer = items[i]; break; } }
    const root = mode === 'intervals' ? rnd(45, 60) : rnd(40, 52);
    setQ({ answer, root, mode });
    setPicked(null);
    setStatus('asking');
    play(answer, root);
  }

  function answer(it) {
    if (st !== 'asking') return;
    const ok = it === q.answer;
    setPicked(it);
    setStatus(ok ? 'right' : 'wrong');
    setStats((s) => {
      const k = statKey(q.answer);
      const cur = s[k] ?? { ok: 0, n: 0 };
      return { ...s, [k]: { ok: cur.ok + (ok ? 1 : 0), n: cur.n + 1 } };
    });
    const streak = ok ? sess.streak + 1 : 0;
    setSess({ ok: sess.ok + (ok ? 1 : 0), n: sess.n + 1, streak });
    if (streak > (best[mode] ?? 0)) setBest((bs) => ({ ...bs, [mode]: streak }));
    if (ok && auto) nextTimer.current = setTimeout(ask, 1100);
  }

  // Changer de mode ou de réglage : nouvelle série
  useEffect(() => {
    clearTimeout(nextTimer.current);
    setQ(null); setStatus('idle'); setPicked(null); setSess({ ok: 0, n: 0, streak: 0 });
  }, [mode, items.join()]);
  useEffect(() => () => clearTimeout(nextTimer.current), []);

  // Clavier : chiffres pour répondre, espace pour écouter
  const live = useRef({});
  live.current = { ask, answer, items, status: st, q, play };
  useEffect(() => {
    const onKey = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      const L = live.current;
      if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
        e.preventDefault();
        if (L.status === 'asking' && L.q) L.play(L.q.answer, L.q.root); else L.ask();
      } else if (/^[1-9]$/.test(e.key) && L.items[+e.key - 1] != null) {
        L.answer(L.items[+e.key - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const m = MODES.find((x) => x.id === mode);
  const say = (it) => (mode === 'majmin' || mode === 'intervals' ? label(it).toLowerCase() : label(it));
  const pct = sess.n ? Math.round((sess.ok / sess.n) * 100) : null;
  const msg = st === 'idle' ? 'Appuie sur Écouter pour commencer.'
    : st === 'asking' ? 'Qu’est-ce que tu entends ?'
    : st === 'right' ? `Oui, ${say(q.answer)} !`
    : `Non : c’était ${say(q.answer)}.`;
  const rootName = q && (mode === 'majmin' || mode === 'intervals') ? noteName(q.root, fr) : null;

  return (
    <section className="ear">
      <div className="section-head">
        <h2>Oreille</h2>
        <p className="muted">{m.hint}</p>
      </div>
      <div className="chips scroll" role="group" aria-label="Exercice">
        {MODES.map((x) => (
          <button type="button" key={x.id} id={'ear-mode-' + x.id} aria-pressed={x.id === mode} onClick={() => setMode(x.id)}>{x.name}</button>
        ))}
      </div>

      <div className={'stage-box ear-box ' + st}>
        <div className="ear-left">
          <button type="button" id="ear-play" className="listen" onClick={() => (st === 'asking' ? play(q.answer, q.root) : ask())}
            disabled={items.length < 2}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l11-9v30l-11-9H8z" /><path d="M32 17a9 9 0 0 1 0 14M36 12a15 15 0 0 1 0 24" className="wave" /></svg>
            <span>{st === 'asking' ? 'Réécouter' : st === 'idle' ? 'Écouter' : 'Suivant'}</span>
          </button>
          <div className="ear-score">
            <div><b>{sess.streak}</b><span>série</span></div>
            <div><b>{pct == null ? '–' : pct + ' %'}</b><span>{sess.ok}/{sess.n} juste</span></div>
            <div><b>{best[mode] ?? 0}</b><span>record de série</span></div>
          </div>
        </div>
        <div className="ear-right">
          <p className="ear-msg" aria-live="polite">{msg}</p>
          <div className="answers">
            {items.map((it, i) => {
              const cls = st === 'right' || st === 'wrong'
                ? (it === q.answer ? ' good' : it === picked ? ' bad' : ' dim') : '';
              return (
                <button type="button" key={it} className={'answer' + cls} onClick={() => answer(it)}
                  disabled={st === 'idle'}>
                  <kbd>{i + 1}</kbd>{label(it)}
                </button>
              );
            })}
          </div>
          {items.length < 2 && <p className="note-box">Choisis au moins deux accords ci-dessous.</p>}
          {st === 'wrong' && (
            <div className="row tight">
              <button type="button" onClick={() => play(picked, q.root)}>Écouter ta réponse</button>
              <button type="button" onClick={() => play(q.answer, q.root)}>Réécouter la bonne</button>
            </div>
          )}
          {rootName && st !== 'asking' && st !== 'idle' && (
            <p className="muted small">Note de départ : {rootName}</p>
          )}
        </div>
      </div>

      <div className="row ear-settings">
        {mode === 'majmin' && (
          <label className="toggle"><input type="checkbox" id="ear-seventh" checked={withSeventh} onChange={(e) => setWithSeventh(e.target.checked)} /> Ajouter les accords de septième</label>
        )}
        {mode === 'chords' && (
          <label className="field">Jeu
            <select id="ear-style" value={style} onChange={(e) => setStyle(e.target.value)}>
              <option value="strum">Gratté</option>
              <option value="arp">Note par note</option>
            </select>
          </label>
        )}
        {mode === 'strings' && (
          <label className="toggle"><input type="checkbox" id="ear-ref" checked={refE} onChange={(e) => setRefE(e.target.checked)} /> Jouer le Mi grave d’abord comme repère</label>
        )}
        {mode === 'intervals' && (
          <label className="field">Niveau
            <select id="ear-int-level" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="facile">Facile : tierce majeure, quinte, octave</option>
              <option value="moyen">Moyen : + tierce mineure, quarte</option>
              <option value="tout">Tous les intervalles</option>
            </select>
          </label>
        )}
        <label className="toggle"><input type="checkbox" id="ear-auto" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Question suivante automatique</label>
      </div>

      {mode === 'chords' && (
        <>
          <h3 className="h3">Accords à reconnaître</h3>
          <div className="chips wrapchips">
            {CHORD_PRESETS.map((p) => (
              <button type="button" key={p.join()} aria-pressed={p.join() === chordSet.join()} onClick={() => setChordSet(p)}>{p.map((id) => CHORD[id].name).join(' · ')}</button>
            ))}
          </div>
          <p className="muted small">Ou compose ta liste (2 à 9 accords) :</p>
          <div className="chips wrapchips">
            {CHORDS.map((c) => (
              <button type="button" key={c.id} aria-pressed={chordSet.includes(c.id)}
                onClick={() => setChordSet((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id].slice(-9)))}>
                {c.name}{c.id === 'Fbarre' ? ' barré' : ''}
              </button>
            ))}
          </div>
        </>
      )}

      <h3 className="h3">Ta précision</h3>
      <div className="acc-rows">
        {items.map((it) => {
          const s = stats[statKey(it)];
          const p = s && s.n ? Math.round((s.ok / s.n) * 100) : null;
          return (
            <div key={it} className="acc-row">
              <span>{label(it)}</span>
              <span className="acc-bar"><i style={{ width: `${p ?? 0}%` }} className={p != null && p >= 80 ? 'hi' : ''} /></span>
              <b>{p == null ? '–' : p + ' %'}</b>
              <span className="muted small">{s ? `${s.ok}/${s.n}` : 'pas encore'}</span>
            </div>
          );
        })}
      </div>
      <p className="muted small">
        Raccourcis clavier : espace pour écouter, 1 à {items.length} pour répondre. Les réponses que tu rates le plus reviennent plus souvent.
        Au-dessus de 80 %, ajoute un accord ou passe au niveau suivant.
      </p>
    </section>
  );
}
