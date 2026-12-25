import { useEffect, useRef, useState } from 'react';
import { STRINGS, TUNING, noteName } from '../music.js';
import { ac, pluck } from '../audio.js';
import { useStored } from '../store.js';
import { timeline } from '../riffs.js';
import { ev, where } from '../tabs.js';
import TabView, { playEvent } from '../components/TabView.jsx';
import MiniNeck from '../components/MiniNeck.jsx';

// ---------- Décoder une tab, sans guitare ----------
const COUNT = 8;
function phrase() {
  const out = [];
  while (out.length < COUNT) {
    const n = [Math.floor(Math.random() * 6), Math.floor(Math.random() * 5)];
    const last = out.at(-1);
    if (!last || last[0] !== n[0] || last[1] !== n[1]) out.push(n);
  }
  return out.map((n) => ev([n]));
}

export function Decode({ fr }) {
  const [flip, setFlip] = useStored('tabs-flip', false);
  const [events, setEvents] = useState(phrase);
  const [k, setK] = useState(0);
  const [marks, setMarks] = useState([]);
  const [msg, setMsg] = useState(null);
  const finished = k >= COUNT;
  const okCount = marks.filter((m) => m === 'ok').length;

  function restart() { setEvents(phrase()); setK(0); setMarks([]); setMsg(null); }
  function pick(s, f) {
    if (finished) return;
    const [ts, tf] = events[k].n[0];
    pluck(TUNING[s] + f);
    if (s === ts && f === tf) {
      setMarks((m) => { const c = [...m]; if (c[k] !== 'bad') c[k] = 'ok'; return c; });
      setMsg({ ok: true, t: `✓ Oui : ${where(ts, tf)}. C’est un ${noteName(TUNING[ts] + tf, fr)}.` });
      setK(k + 1);
      return;
    }
    setMarks((m) => { const c = [...m]; c[k] = 'bad'; return c; });
    const line = 6 - ts;
    let t = `Regarde d’abord la ligne : c’est la ${line === 1 ? '1ʳᵉ' : line + 'ᵉ'} en partant du haut de la tab, donc la corde de ${STRINGS[ts].label}.`;
    if (s === ts) t = `Bonne corde ! Mais le chiffre est ${tf} : ${tf === 0 ? 'corde à vide, touche la colonne 0' : 'touche la colonne ' + tf}.`;
    else if (f === tf) t = 'Bonne case, mais pas la bonne corde. ' + t;
    setMsg({ ok: false, t });
  }

  return (
    <>
      <p>Pas besoin de guitare. Pour chaque chiffre en surbrillance : <b>1.</b> trouve la corde (la ligne), <b>2.</b> trouve la case (le chiffre), <b>3.</b> touche cet endroit sur le manche.</p>
      <div className="seg" role="group" aria-label="Sens du manche">
        <button type="button" id="neck-tab" aria-pressed={!flip} onClick={() => setFlip(false)}>Même sens que la tab</button>
        <button type="button" id="neck-real" aria-pressed={flip} onClick={() => setFlip(true)}>Comme je vois ma guitare</button>
      </div>
      <p className="muted small">{flip ? 'La grosse corde est en haut, comme quand tu baisses les yeux sur ta guitare : l’inverse de la tab.' : 'La corde fine est en haut, comme sur la tab. Quand c’est facile, essaie « Comme je vois ma guitare ».'}</p>
      <TabView events={events} cur={finished ? -1 : k} marks={marks} fr={fr} label="Tablature à décoder" />
      <MiniNeck frets={4} flip={flip} fr={fr} onPick={finished ? undefined : pick} label="Manche : touche la bonne case" />
      {msg && <p className={msg.ok ? 'good-txt' : 'warn'} role="status">{msg.t}</p>}
      {finished
        ? <p className="good-txt tabs-done" role="status">🎉 {okCount} sur {COUNT} du premier coup. {okCount >= 7 ? 'Tu sais lire une tab : passe à « Note par note » avec ta guitare.' : 'Refais une série : ça rentre très vite.'}</p>
        : <p className="muted small">Note {k + 1} / {COUNT}</p>}
      <div className="row">
        <button type="button" id="decode-new" className={finished ? 'primary' : ''} onClick={restart}>↺ Nouvelle série</button>
      </div>
    </>
  );
}

// ---------- Aide-mémoire ----------
const SIGNS = [
  { id: 'num', s: '3', name: 'Un chiffre', what: 'Pose un doigt sur cette case et gratte la corde de la ligne.', ev: [ev([[1, 3]])] },
  { id: 'zero', s: '0', name: 'Corde à vide', what: 'Gratte la corde sans poser de doigt.', ev: [ev([[1, 0]])] },
  { id: 'stack', s: '2\n2\n0', name: 'Chiffres empilés', what: 'Gratte ces cordes en même temps : c’est un accord.', ev: [ev([[0, 0], [1, 2], [2, 2]], 4)] },
  { id: 'bar', s: '|', name: 'Barre verticale', what: 'Fin d’une mesure. Rien à jouer : elle sert à te repérer.' },
  { id: 'x', s: 'x', name: 'Note étouffée', what: 'Touche la corde sans l’enfoncer, puis gratte : ça fait « tchk ».', later: true },
  { id: 'h', s: '5h7', name: 'Hammer-on', what: 'Gratte la case 5, puis tape un doigt sur la case 7 sans regratter.', later: true, ev: [ev([[3, 5]], 1), ev([[3, 7]], 3, { t: 'h' })] },
  { id: 'p', s: '7p5', name: 'Pull-off', what: 'L’inverse : gratte la case 7, puis retire le doigt pour entendre la case 5.', later: true, ev: [ev([[3, 7]], 1), ev([[3, 5]], 3, { t: 'p' })] },
  { id: 'sl', s: '5/7', name: 'Slide', what: 'Gratte, puis fais glisser le doigt jusqu’à l’autre case sans le lever. / monte, \\ descend.', later: true, ev: [ev([[2, 5]], 1), ev([[2, 7]], 3, { t: '/' })] },
  { id: 'b', s: '8b10', name: 'Bend', what: 'Joue la case 8 et pousse la corde jusqu’à entendre la note de la case 10.', later: true, ev: [ev([[4, 8]], 2), ev([[4, 10]], 2, { t: 'b' })] },
  { id: 'v', s: '5~', name: 'Vibrato', what: 'Fais trembler doucement la corde avec le doigt pendant que la note sonne.', later: true },
  { id: 't', s: 't12', name: 'Tapping', what: 'Tape la case avec un doigt de la main qui gratte.', later: true },
  { id: 'harm', s: '<12>', name: 'Harmonique', what: 'Effleure la corde juste au-dessus de la barrette, sans appuyer, puis gratte : un son de cloche.', later: true },
  { id: 'pm', s: 'PM', name: 'Palm mute', what: 'Pose le bord de la main qui gratte près du chevalet : le son devient sourd.', later: true, ev: [0, 1, 2, 3].map(() => ev([[0, 0]], 1, { pm: 1 })) },
];

// Les formats de tab qu'on rencontre, et où les utiliser dans l'app
const FORMATS = [
  { name: 'La tab en texte', what: '6 lignes de tirets avec des chiffres. La plus courante sur Internet, mais sans le rythme.', go: 'coller', label: 'Coller une tab' },
  { name: 'La tab de logiciel', what: 'Faite avec Guitar Pro ou TuxGuitar : les durées sont écrites et le logiciel joue le morceau. L’app n’ouvre pas ces fichiers.' },
  { name: 'Les accords et les paroles', what: 'Le nom de l’accord est écrit au-dessus du mot où tu changes. Idéal pour accompagner le chant.', href: '#chansons', label: 'Ouvrir les chansons' },
];
const openPart = (p) => window.dispatchEvent(new CustomEvent('tabs-mode', { detail: p }));

const FAQ = [
  ['Faut-il connaître le solfège ?', 'Non. La tab te dit où poser les doigts, sans passer par le nom des notes. Tu pourras apprendre les notes plus tard, avec l’onglet Manche.'],
  ['Tablature ou partition ?', 'La partition donne les notes et leur durée, pour tous les instruments. La tab est faite pour la guitare : elle donne la corde et la case, mais souvent pas la durée. Pour débuter, la tab suffit.'],
  ['Pourquoi la grosse corde est-elle en bas de la tab ?', 'Parce que la tab met les sons aigus en haut et les graves en bas. Sur ta guitare, tu vois l’inverse. Entraîne-toi dans « Jouer », puis « Décoder ».'],
  ['Pourquoi je lis juste mais je ne reconnais pas la chanson ?', 'C’est presque toujours le rythme. Écoute le morceau plusieurs fois, chante-le, puis joue-le très lentement. Dans « Suivre une tab », les durées sont écrites sous les cordes.'],
  ['Et si la tab est trop dure ?', 'Joue seulement les deux premières mesures, deux fois plus lentement. Ignore les petites lettres (h, p, b) : gratte simplement chaque note.'],
];

export function Memo({ fr }) {
  const [now, setNow] = useState(null);
  const srcs = useRef([]);
  const stop = () => { srcs.current.forEach((s) => { try { s.stop(); } catch { /* déjà finie */ } }); srcs.current = []; };
  useEffect(() => stop, []);
  function listen(sign) {
    stop();
    const t0 = ac().currentTime + 0.05;
    const { starts } = timeline({ events: sign.ev });
    srcs.current = sign.ev.flatMap((e, i) => playEvent(e, t0 + starts[i] * 0.3));
    setNow(sign.id);
  }
  const group = (later) => (
    <ul className="signs">
      {SIGNS.filter((x) => !!x.later === later).map((x) => (
        <li key={x.id} className={now === x.id ? 'on' : ''}>
          <code>{x.s}</code>
          <div><b>{x.name}</b><p>{x.what}</p></div>
          {x.ev && <button type="button" id={'sign-' + x.id} aria-label={'Écouter : ' + x.name} onClick={() => listen(x)}>▶</button>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="stage-box tabs-memo">
      <h3>La méthode, à chaque nouvelle tab</h3>
      <ol className="method">
        <li><b>La corde.</b> Sur quelle ligne est le chiffre ?</li>
        <li><b>La case.</b> Quel est le chiffre ?</li>
        <li><b>La suite.</b> Avance vers la droite, une note à la fois.</li>
        <li><b>Le tempo.</b> Joue très lentement, et accélère seulement quand c’est propre.</li>
      </ol>
      <h3>Les lettres des cordes</h3>
      <div className="letters">
        {STRINGS.map((x, i) => (
          <button type="button" key={x.n} aria-label={`Écouter la corde ${x.label}`} onClick={() => pluck(x.midi)}><b>{i === 5 ? 'e' : x.en}</b><span>{x.label}</span></button>
        ))}
      </div>
      <p className="muted small">De la plus grosse corde (à gauche) à la plus fine. Touche une lettre pour l’entendre.</p>
      <h3>À connaître tout de suite</h3>
      {group(false)}
      <h3>Pour plus tard</h3>
      <p className="muted">Si tu débutes, laisse ces signes de côté et gratte simplement chaque note.</p>
      {group(true)}
      <h3>Les trois sortes de tab</h3>
      <ul className="signs formats">
        {FORMATS.map((x) => (
          <li key={x.name}><div><b>{x.name}</b><p>{x.what}</p>
            {x.go && <a className="go" href="#tabs" onClick={() => openPart(x.go)}>{x.label} →</a>}
            {x.href && <a className="go" href={x.href}>{x.label} →</a>}
          </div></li>
        ))}
      </ul>
      <h3>Les questions qu’on se pose tous</h3>
      <div className="faq">
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div>
      <p className="muted small">D’autres explications : <a href="https://www.myguitare.com/guide/comment-lire-une-tablature/" target="_blank" rel="noreferrer">le guide de MyGuitare</a> et <a href="https://www.guitare.org/lire-tablature-guitare/" target="_blank" rel="noreferrer">celui de Guitare.org</a>.</p>
    </div>
  );
}
