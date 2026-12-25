import { useEffect, useMemo, useRef, useState } from 'react';
import { STRINGS, TUNING, noteName } from '../music.js';
import { ac, pluck } from '../audio.js';
import { useStored } from '../store.js';
import TabView, { playEvent } from '../components/TabView.jsx';
import MiniNeck from '../components/MiniNeck.jsx';
import { Decode, Memo } from './TabsExtra.jsx';
import { MELODIES, ev, parseTab, pitchesOf, where } from '../tabs.js';
import { RIFFS, timeline } from '../riffs.js';
import { usePitch, Judge } from '../pitch.js';

// ---------- Leçons ----------
// Les 6 premières suffisent pour jouer ; les autres peuvent attendre.
const ESSENTIAL = 6;
const LESSONS = [
  {
    id: 'lignes', title: 'Les 6 lignes = les 6 cordes',
    text: 'Une tablature dessine les 6 cordes. La ligne du haut est la corde la plus fine (Mi aigu), la ligne du bas la plus grosse (Mi grave). C’est le piège classique : en baissant les yeux sur ta guitare, tu vois la grosse corde en haut. Touche une ligne pour entendre sa corde.',
    events: [0, 1, 2, 3, 4, 5].map((s) => ev([[s, 0]])),
    strings: true,
    quiz: { q: 'Un chiffre est écrit sur la ligne du bas. Sur quelle corde le joues-tu ?', options: ['Mi grave, la plus grosse', 'Mi aigu, la plus fine', 'La corde de Sol'], a: 0 },
  },
  {
    id: 'noms', title: 'Les lettres : E A D G B e',
    text: 'À gauche de la tab, chaque ligne porte une lettre : c’est le nom anglais de la corde. De la plus grosse à la plus fine : E = Mi, A = La, D = Ré, G = Sol, B = Si, e = Mi. Le grand E est la grosse corde, le petit e la corde fine. Attention au piège : B veut dire Si, pas Do. Touche une ligne pour l’entendre.',
    events: [0, 1, 2, 3, 4, 5].map((s) => ev([[s, 0]])),
    strings: true,
    quiz: { q: 'La ligne marquée A, c’est quelle corde ?', options: ['La corde de La', 'La corde de Mi', 'La corde de Si'], a: 0 },
  },
  {
    id: 'cases', title: 'Le chiffre = la case',
    text: 'Le chiffre dit sur quelle case poser le doigt, sur la corde de sa ligne. 0 veut dire corde à vide : tu grattes sans poser de doigt. 3 veut dire 3ᵉ case : le doigt juste derrière la 3ᵉ frette.',
    events: [ev([[1, 0]]), ev([[1, 2]]), ev([[1, 3]]), ev([[2, 0]]), ev([[2, 2]]), ev([[2, 3]])],
    quiz: { q: 'Un 2 sur la 5ᵉ ligne en partant du haut, c’est…', options: ['La corde de La, case 2', 'La corde de Si, case 2', 'Jouer deux fois la corde de La'], a: 0 },
  },
  {
    id: 'ordre', title: 'On lit de gauche à droite',
    text: 'Comme un texte : une note après l’autre, de gauche à droite, même quand le chiffre change de ligne. Voici le début d’« Au clair de la lune » : écoute-le, puis touche chaque chiffre pour l’entendre seul.',
    events: MELODIES[0].events.slice(0, 11),
    quiz: { q: 'Dans quel ordre joues-tu les chiffres ?', options: ['De gauche à droite', 'De haut en bas', 'De droite à gauche'], a: 0 },
  },
  {
    id: 'methode', title: 'La méthode : corde, case, suivante',
    text: 'Devant chaque chiffre, pose-toi toujours les questions dans le même ordre. 1 : sur quelle ligne est-il ? C’est la corde. 2 : quel est le chiffre ? C’est la case. 3 : joue, puis passe au chiffre de droite. Lis d’abord toute la ligne sans jouer, puis joue très lentement. Touche les notes une par une et vérifie sur le manche.',
    events: [[1, 3], [2, 0], [2, 2], [3, 0], [2, 2], [2, 0], [1, 3]].map((p) => ev([p])),
    quiz: { q: 'Que cherches-tu en premier devant un chiffre ?', options: ['La corde, donc la ligne', 'Le nom de la note', 'La vitesse du morceau'], a: 0 },
  },
  {
    id: 'accord', title: 'Chiffres empilés = en même temps',
    text: 'Quand plusieurs chiffres sont l’un au-dessus de l’autre, tu les grattes ensemble : c’est un accord. Ici : Mi mineur, puis le power chord E5, puis Mi mineur joué note par note (arpège).',
    events: [ev([[0, 0], [1, 2], [2, 2], [3, 0], [4, 0], [5, 0]], 4), ev([[0, 0], [1, 2]], 4), ...[[0, 0], [1, 2], [2, 2], [3, 0], [4, 0], [5, 0]].map((p) => ev([p], 1)), ev([[3, 0]], 1), ev([[2, 2]], 1)],
    quiz: { q: 'Des chiffres alignés à la verticale, ça veut dire…', options: ['Je les joue en même temps', 'Je les joue de haut en bas', 'Je choisis l’un des deux'], a: 0 },
  },
  {
    id: 'doigts', title: 'Quel doigt utiliser ?',
    text: 'La tab dit où jouer, pas avec quel doigt. Règle simple : un doigt par case. Entre les cases 1 et 4 : index en 1, majeur en 2, annulaire en 3, auriculaire en 4. Pour les cases 5 à 8, décale toute la main : l’index va en 5.',
    events: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 1], [1, 2], [1, 3], [1, 4], [0, 5], [0, 6], [0, 7], [0, 8]].map((p) => ev([p], 1)),
    quiz: { q: 'Des notes en cases 5, 6, 7 et 8 : où va l’index ?', options: ['Case 5', 'Case 1', 'Case 8'], a: 0 },
  },
  {
    id: 'manche', title: 'Du manche à la tab',
    text: 'Tu verras souvent des dessins de manche avec des points, surtout pour les gammes. La tab dit la même chose, mais dans l’ordre où il faut jouer. Voici le début de la gamme pentatonique de La : les points gris montrent toutes les notes, le point coloré celle que tu joues.',
    events: [[0, 5], [0, 8], [1, 5], [1, 7], [2, 5], [2, 7], [3, 5], [3, 7]].map((p) => ev([p])),
    quiz: { q: 'Qu’est-ce que la tab dit de plus qu’un dessin de manche ?', options: ['L’ordre des notes', 'Le nom des notes', 'La marque de la guitare'], a: 0 },
  },
  {
    id: 'rythme', title: 'Et le rythme ?',
    text: 'La plupart des tabs trouvées sur Internet ne disent pas combien de temps dure chaque note : l’espace entre les chiffres donne seulement une idée. Les barres verticales séparent les mesures. Écoute toujours le morceau original pour le rythme. Dans l’app, plus un chiffre est suivi d’espace, plus la note dure, et la durée est dessinée sous les cordes.',
    events: MELODIES[1].events.slice(0, 11), rhythm: true,
    quiz: { q: 'Comment connaître le rythme d’une tab trouvée sur Internet ?', options: ['En écoutant le morceau', 'En comptant les tirets', 'Toutes les notes durent pareil'], a: 0 },
  },
  {
    id: 'compter', title: 'Compter les durées',
    text: 'Certaines tabs dessinent la durée sous les cordes. Compte à voix haute « 1 et 2 et 3 et 4 et ». Un rond vide sans barre (ronde) dure 4 temps. Un rond vide avec une barre (blanche) dure 2 temps. Un rond plein avec une barre (noire) dure 1 temps. Avec un petit crochet en plus (croche), il dure un demi-temps. Écoute : quatre mesures, de plus en plus serrées.',
    events: [[8, 1], [4, 2], [2, 4], [1, 8]].flatMap(([d, n]) => Array.from({ length: n }, () => ev([[2, 0]], d))), rhythm: true,
    quiz: { q: 'Combien de croches dans une noire ?', options: ['2', '4', '1'], a: 0 },
  },
  {
    id: 'silences', title: 'Les silences',
    text: 'Le rythme, c’est aussi les moments où l’on ne joue pas. Le soupir, un petit zigzag, dure 1 temps, comme une noire. Il existe un signe pour chaque durée. Pendant un silence, pose doucement la main sur les cordes pour les arrêter, et continue à compter dans ta tête.',
    events: [ev([[2, 0]]), ev([]), ev([[2, 0]]), ev([]), ev([[2, 0]]), ev([[2, 0]]), ev([[2, 0]]), ev([])], rhythm: true,
    quiz: { q: 'Que fais-tu pendant un soupir ?', options: ['J’arrête le son et je compte 1 temps', 'Je laisse sonner la note', 'Je passe tout de suite à la note suivante'], a: 0 },
  },
  {
    id: 'techniques', title: 'Les petites lettres (facultatif)',
    text: 'Tu débutes ? Écoute l’exemple par curiosité et passe à la pratique : tu reviendras ici plus tard. h = hammer-on : gratte la 1ʳᵉ note, puis frappe la suivante avec un doigt sans regratter. p = pull-off : retire le doigt en accrochant la corde. / et \\ = glisser vers le haut ou le bas du manche. b = bend : tire la corde pour monter la note. ~ = vibrato. x = note étouffée (un « tchk »). PM = palm mute : tranchant de la main posé près du chevalet.',
    events: [ev([[3, 5]], 1), ev([[3, 7]], 1, { t: 'h' }), ev([[3, 5]], 2, { t: 'p' }), ev([[2, 5]], 1), ev([[2, 7]], 3, { t: '/' }), ev([[4, 8]], 2), ev([[4, 10]], 2, { t: 'b' }), ev([[5, 5]], 4, { t: '~' }), ev([[0, 'x'], [1, 'x'], [2, 'x']], 1), ev([[0, 0]], 1, { pm: 1 }), ev([[0, 0]], 1, { pm: 1 })],
    quiz: { q: 'Que veut dire « 5h7 » ?', options: ['Je gratte la case 5, puis je frappe la case 7 sans regratter', 'Je gratte la case 5, puis je regratte la case 7', 'Je glisse de la case 5 à la case 7'], a: 0 },
  },
];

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

function usePlayer(events, bpm) {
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

function Quiz({ quiz, done, onDone }) {
  const [pick, setPick] = useState(null);
  useEffect(() => setPick(null), [quiz]);
  // réponses mélangées (ordre fixe pour une même question)
  const order = useMemo(() => {
    const idx = quiz.options.map((_, i) => i);
    const r = [...quiz.q].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
    return idx.map((i) => [i, (r >> (i * 3)) % 97]).sort((x, y) => x[1] - y[1]).map(([i]) => i);
  }, [quiz]);
  const ok = pick === quiz.a;
  return (
    <div className="tabs-quiz">
      <p><b>Question :</b> {quiz.q}</p>
      <div className="tabs-opts">
        {order.map((i) => quiz.options[i]).map((o, j) => [o, order[j]]).map(([o, i]) => (
          <button type="button" key={o} className={pick === i ? (ok ? 'good' : 'bad') : ''} aria-pressed={pick === i}
            onClick={() => { setPick(i); if (i === quiz.a) onDone(); }}>{o}</button>
        ))}
      </div>
      {pick != null && <p className={ok ? 'good-txt' : 'warn'} role="status">{ok ? '✓ Exact !' : 'Pas tout à fait : relis le texte et réessaie.'}</p>}
      {pick == null && done && <p className="muted small">✓ Déjà réussie</p>}
    </div>
  );
}

// Ce que veut dire la note montrée, en toutes lettres
function explain(e, fr) {
  if (!e.n.length) return 'Silence : ne joue rien et compte.';
  const played = e.n.filter(([, f]) => typeof f === 'number');
  if (!played.length) return 'Cordes étouffées : gratte sans enfoncer, ça fait « tchk ».';
  if (played.length > 1) return `${played.length} cordes en même temps : c’est un accord.`;
  const [s, f] = played[0];
  return `${where(s, f)} · note ${noteName(TUNING[s] + f, fr)}`.replace(/^c/, 'C');
}

function Learn({ fr }) {
  const [i, setI] = useStored('tabs-lesson', 0);
  const [done, setDone] = useStored('tabs-done', {});
  const L = LESSONS[Math.min(i, LESSONS.length - 1)];
  const player = usePlayer(L.events, 80);
  const [hi, setHi] = useState(null);
  const [sel, setSel] = useState(0);
  const [, setMode] = useStored('tabs-practice', 'decode');
  const goPlay = () => { player.stop(); setMode('decode'); window.dispatchEvent(new CustomEvent('tabs-mode', { detail: 'jouer' })); };
  useEffect(() => setSel(0), [L]);
  const shown = Math.min(player.pos >= 0 ? player.pos : sel, L.events.length - 1);
  const allNotes = useMemo(() => L.events.flatMap((e) => e.n), [L]);
  const nDone = LESSONS.filter((l) => done[l.id]).length;
  return (
    <div className="stage-box tabs-learn">
      <div className="row between">
        <span className="muted small">{i < ESSENTIAL ? 'L’essentiel' : 'Pour aller plus loin'} · leçon {i + 1} / {LESSONS.length} · {nDone} réussie{nDone > 1 ? 's' : ''}</span>
        <div className="tabs-dots" aria-hidden="true">{LESSONS.map((l, k) => <i key={l.id} className={(done[l.id] ? 'ok' : '') + (k === i ? ' cur' : '')} />)}</div>
      </div>
      <h3>{L.title}</h3>
      <p>{L.text}</p>
      <TabView events={L.events} cur={shown} fr={fr} label={'Exemple : ' + L.title} hiStr={hi} rhythm={L.rhythm} onPick={setSel}
        onString={L.strings ? (s) => { setHi(s); setSel(s); pluck(TUNING[s]); } : undefined} />
      <p className="neck-cap"><span className="muted">Sur le manche :</span> <b>{explain(L.events[shown], fr)}</b></p>
      <MiniNeck notes={L.events[shown].n} all={allNotes} fr={fr} label={'Manche : ' + explain(L.events[shown], fr)} />
      <div className="row">
        <button type="button" id="lesson-play" onClick={() => (player.playing ? player.stop() : player.play())}>{player.playing ? '■ Arrêter' : '▶ Écouter l’exemple'}</button>
      </div>
      <Quiz quiz={L.quiz} done={!!done[L.id]} onDone={() => setDone({ ...done, [L.id]: true })} />
      {i === ESSENTIAL - 1 && (
        <div className="note-box">
          <b>Tu as vu l’essentiel.</b> Tu peux déjà t’entraîner : les leçons suivantes peuvent attendre.
          <div className="row tight"><button type="button" id="lesson-decode" onClick={goPlay}>M’entraîner à décoder →</button></div>
        </div>
      )}
      <div className="row between">
        <button type="button" id="lesson-prev" disabled={i === 0} onClick={() => { player.stop(); setHi(null); setI(i - 1); }}>← Précédente</button>
        {i < LESSONS.length - 1
          ? <button type="button" id="lesson-next" className="primary" onClick={() => { player.stop(); setHi(null); setI(i + 1); }}>Suivante →</button>
          : <button type="button" id="lesson-end" className="primary" onClick={goPlay}>Passer à la pratique →</button>}
      </div>
    </div>
  );
}

// ---------- Écoute de la guitare ----------
function Listen({ pitch, heard, fr }) {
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

const LEVELS = [
  { name: 'Cordes à vide', pick: () => [Math.floor(Math.random() * 6), 0] },
  { name: 'Cases 0 à 3, cordes graves', pick: () => [Math.floor(Math.random() * 3), Math.floor(Math.random() * 4)] },
  { name: 'Cases 0 à 3, toutes les cordes', pick: () => [Math.floor(Math.random() * 6), Math.floor(Math.random() * 4)] },
  { name: 'Cases 0 à 5', pick: () => [Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)] },
  { name: 'Cases 0 à 12', pick: () => [Math.floor(Math.random() * 6), Math.floor(Math.random() * 13)] },
];

function NoteDrill({ fr, pitch, setOnFrame }) {
  const [lvl, setLvl] = useStored('tabs-level', 0);
  const [note, setNote] = useState(() => LEVELS[0].pick());
  const [score, setScore] = useState({ ok: 0, bad: 0, streak: 0, best: 0 });
  const [msg, setMsg] = useState(null);
  const [show, setShow] = useState(false);
  const judge = useRef(new Judge());
  const target = TUNING[note[0]] + note[1];

  function next(l = lvl) {
    let n;
    do n = LEVELS[l].pick(); while (TUNING[n[0]] + n[1] === target);
    setNote(n); setShow(false);
  }
  useEffect(() => { next(lvl); }, [lvl]);

  setOnFrame((fz) => {
    const r = judge.current.frame(fz, [target]);
    if (r === 'hit') {
      setMsg({ ok: true, t: '✓ Bravo ! ' + where(note[0], note[1]) });
      setScore((s) => ({ ...s, ok: s.ok + 1, streak: s.streak + 1, best: Math.max(s.best, s.streak + 1) }));
      setTimeout(() => next(), 700);
    } else if (r) {
      setMsg({ ok: false, t: `Tu joues ${noteName(r[1], fr)} : essaie encore.` });
      setScore((s) => ({ ...s, bad: s.bad + 1, streak: 0 }));
    }
  });

  const listening = pitch.status === 'mic' || pitch.status === 'studio';
  return (
    <>
      <div className="row">
        <label className="field grow">Niveau
          <select id="drill-level" value={lvl} onChange={(e) => setLvl(+e.target.value)}>
            {LEVELS.map((l, k) => <option key={l.name} value={k}>{k + 1}. {l.name}</option>)}
          </select>
        </label>
      </div>
      <p className="tabs-ask">Joue cette note :</p>
      <TabView events={[ev([note], 4)]} fr={fr} label={'Note à jouer : ' + where(note[0], note[1])} hiStr={show ? note[0] : null} />
      {msg && <p className={msg.ok ? 'good-txt' : 'warn'} role="status">{msg.t}</p>}
      {show && <p className="tabs-answer">C’est la {where(note[0], note[1])}. Note : <b>{noteName(target, fr)}</b>.</p>}
      <div className="row">
        <button type="button" onClick={() => pluck(target)}>🔊 Écouter</button>
        <button type="button" id="drill-show" onClick={() => { setShow(true); pluck(target); }}>Réponse</button>
        <button type="button" id="drill-next" className={listening ? '' : 'primary'} onClick={() => { setMsg(null); next(); }}>{listening ? 'Passer' : 'Je l’ai jouée → suivante'}</button>
      </div>
      <p className="tabs-score">✓ {score.ok} · ✗ {score.bad} · série {score.streak} (record {score.best})</p>
    </>
  );
}

function FollowTab({ fr, pitch, setOnFrame, pasted }) {
  const songs = useMemo(() => {
    const list = MELODIES.map((m) => ({ ...m, kind: 'Mélodie' }));
    RIFFS.filter((r) => ['corde-mi', 'alterne', 'penta'].includes(r.id)).forEach((r) => list.push({ ...r, kind: 'Riff' }));
    if (pasted?.length) list.push({ id: 'paste', name: 'Ma tab collée', level: 'Perso', bpm: 80, events: pasted, kind: 'Perso', tip: 'La tab que tu as collée.' });
    return list;
  }, [pasted]);
  const [sid, setSid] = useStored('tabs-song', 'clair');
  const song = songs.find((x) => x.id === sid) ?? songs[0];
  const [k, setK] = useState(0);
  const [marks, setMarks] = useState([]);
  const [bad, setBad] = useState(0);
  const [t0, setT0] = useState(null);
  const [msg, setMsg] = useState('');
  const judge = useRef(new Judge());
  const player = usePlayer(song.events, song.bpm);
  const n = song.events.length;
  const finished = k >= n;

  function reset() { setK(0); setMarks([]); setBad(0); setT0(null); setMsg(''); judge.current.reset(); player.stop(); }
  useEffect(reset, [song.id, pasted]);

  // saute les évènements sans note à jouer (x seulement)
  function advance(from) {
    let j = from + 1;
    while (j < n && !pitchesOf(song.events[j]).length) j++;
    setK(j);
    return j;
  }
  useEffect(() => { if (k < n && !pitchesOf(song.events[k]).length) advance(k); }, [k, song]);

  setOnFrame((fz) => {
    if (finished || player.playing) return;
    const targets = pitchesOf(song.events[k] ?? { n: [] });
    const r = judge.current.frame(fz, targets);
    if (r === 'hit') {
      if (t0 == null) setT0(Date.now());
      setMarks((m) => { const c = [...m]; if (c[k] !== 'bad') c[k] = 'ok'; return c; });
      setMsg('');
      advance(k);
    } else if (r) {
      setBad((b) => b + 1);
      setMarks((m) => { const c = [...m]; c[k] = 'bad'; return c; });
      const e = song.events[k];
      setMsg(`Tu joues ${noteName(r[1], fr)}. Il faut ${e.n.length > 1 ? 'une note de l’accord' : where(e.n[0][0], e.n[0][1])}.`);
    }
  });

  const listening = pitch.status === 'mic' || pitch.status === 'studio';
  const secs = t0 ? Math.round((Date.now() - t0) / 1000) : 0;
  const okCount = marks.filter((m) => m === 'ok').length;
  return (
    <>
      <div className="chips scroll" role="group" aria-label="Morceaux">
        {songs.map((x) => (
          <button type="button" key={x.id} id={'song-' + x.id} aria-pressed={x.id === song.id} onClick={() => setSid(x.id)}>
            {x.name} <span className="ex">· {x.level}</span>
          </button>
        ))}
      </div>
      <p className="muted">{song.tip}</p>
      <TabView events={song.events} cur={player.playing ? player.pos : Math.min(k, n - 1)} marks={marks} fr={fr} bar={song.bar ?? 8} rhythm={song.kind === 'Mélodie'} label={'Tablature : ' + song.name} />
      {!finished && !player.playing && song.events[k] && (
        <p className="tabs-ask">
          {listening ? 'Joue la note en surbrillance' : 'Note suivante'} : {song.events[k].n.length > 1 ? 'accord (une des notes suffit pour l’app)' : where(song.events[k].n[0][0], song.events[k].n[0][1])}
          {' · '}<span className="muted">{Math.min(k + 1, n)} / {n}</span>
        </p>
      )}
      {msg && <p className="warn" role="status">{msg}</p>}
      {finished && (
        <p className="good-txt tabs-done" role="status">
          🎉 Terminé ! {okCount} notes du premier coup sur {marks.filter(Boolean).length}{bad ? `, ${bad} erreur${bad > 1 ? 's' : ''}` : ', sans erreur'}{secs ? `, en ${secs} s` : ''}.
        </p>
      )}
      <div className="row">
        <button type="button" id="follow-listen" onClick={() => (player.playing ? player.stop() : player.play(0))}>{player.playing ? '■ Arrêter' : '▶ Écouter le morceau'}</button>
        <button type="button" id="follow-reset" onClick={reset}>↺ Recommencer</button>
        {!finished && <button type="button" id="follow-next" className={listening ? '' : 'primary'} onClick={() => { judge.current.reset(); setMsg(''); advance(k); }}>{listening ? 'Passer cette note' : 'Note suivante →'}</button>}
      </div>
      <p className="muted small">L’app attend que tu joues la bonne note avant d’avancer : prends ton temps. Vert = juste du premier coup, rouge = il y a eu une erreur.</p>
    </>
  );
}

function Practice({ fr, pasted }) {
  const [mode, setMode] = useStored('tabs-practice', 'decode');
  const [heard, setHeard] = useState(null);
  const handler = useRef(null);
  const pitch = usePitch((fz) => {
    setHeard(fz.midi != null ? Math.round(fz.midi) : null);
    handler.current?.(fz);
  });
  const setOnFrame = (fn) => { handler.current = fn; };
  return (
    <div className="stage-box tabs-play">
      {mode !== 'decode' && <Listen pitch={pitch} heard={heard} fr={fr} />}
      <div className="seg" role="group" aria-label="Exercice">
        <button type="button" id="mode-decode" aria-pressed={mode === 'decode'} onClick={() => { handler.current = null; pitch.stop(); setMode('decode'); }}>Décoder, sans guitare</button>
        <button type="button" id="mode-note" aria-pressed={mode === 'note'} onClick={() => setMode('note')}>Note par note</button>
        <button type="button" id="mode-follow" aria-pressed={mode === 'follow'} onClick={() => setMode('follow')}>Suivre une tab</button>
      </div>
      {mode === 'decode' && <Decode fr={fr} />}
      {mode === 'note' && <NoteDrill fr={fr} pitch={pitch} setOnFrame={setOnFrame} />}
      {mode === 'follow' && <FollowTab fr={fr} pitch={pitch} setOnFrame={setOnFrame} pasted={pasted} />}
    </div>
  );
}

// ---------- Coller une tab ----------
const SAMPLE = `e|-----------------0-----|
B|-------------1---------|
G|---------0-------------|
D|-----2-----------------|
A|-3---------------------|
E|-----------------------|`;

function Paste({ fr, text, setText, onUse }) {
  const res = useMemo(() => (text.trim() ? parseTab(text) : null), [text]);
  const player = usePlayer(res?.events ?? [], 80);
  return (
    <div className="stage-box tabs-paste">
      <p>Copie une tablature depuis un site (les 6 lignes e|B|G|D|A|E avec des tirets) et colle-la ici. L’app la redessine, te la fait écouter, puis te la fait jouer note par note.</p>
      <textarea id="tab-text" rows={9} spellCheck={false} value={text} placeholder={SAMPLE} onChange={(e) => setText(e.target.value)} aria-label="Tablature à coller" />
      <div className="row">
        <button type="button" onClick={() => setText(SAMPLE)}>Essayer un exemple</button>
        {text && <button type="button" onClick={() => setText('')}>Effacer</button>}
      </div>
      {res?.error && <p className="warn">{res.error}</p>}
      {res?.events && (
        <>
          <p className="muted small">{res.events.length} notes ou accords trouvés. Le rythme est deviné d’après l’espacement : écoute le morceau original pour le vrai rythme.</p>
          <TabView events={res.events} cur={player.pos} fr={fr} label="Ta tablature" />
          <div className="row">
            <button type="button" id="paste-listen" onClick={() => (player.playing ? player.stop() : player.play())}>{player.playing ? '■ Arrêter' : '▶ Écouter'}</button>
            <button type="button" id="paste-use" className="primary" onClick={() => onUse(res.events)}>🎸 La jouer avec l’app</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Tabs({ fr }) {
  const [part, setPart] = useStored('tabs-part', 'apprendre');
  const [text, setText] = useStored('tabs-paste', '');
  const pasted = useMemo(() => (text.trim() ? parseTab(text).events : null), [text]);
  const [, setSong] = useStored('tabs-song', 'clair');
  const [, setMode] = useStored('tabs-practice', 'decode');
  useEffect(() => {
    const on = (e) => setPart(e.detail);
    window.addEventListener('tabs-mode', on);
    return () => window.removeEventListener('tabs-mode', on);
  }, []);
  return (
    <section>
      <div className="section-head">
        <h2>Tablatures</h2>
        <p className="muted">Apprends à lire une tab, puis joue-la : l’app écoute ta guitare et vérifie chaque note.</p>
      </div>
      <div className="seg" role="group" aria-label="Partie">
        <button type="button" id="part-apprendre" aria-pressed={part === 'apprendre'} onClick={() => setPart('apprendre')}>1. Apprendre</button>
        <button type="button" id="part-jouer" aria-pressed={part === 'jouer'} onClick={() => setPart('jouer')}>2. Jouer</button>
        <button type="button" id="part-coller" aria-pressed={part === 'coller'} onClick={() => setPart('coller')}>3. Coller une tab</button>
        <button type="button" id="part-memo" aria-pressed={part === 'memo'} onClick={() => setPart('memo')}>Aide-mémoire</button>
      </div>
      {part === 'apprendre' && <Learn fr={fr} />}
      {part === 'memo' && <Memo fr={fr} />}
      {part === 'jouer' && <Practice fr={fr} pasted={pasted} />}
      {part === 'coller' && <Paste fr={fr} text={text} setText={setText} onUse={() => { setSong('paste'); setMode('follow'); setPart('jouer'); }} />}
    </section>
  );
}
