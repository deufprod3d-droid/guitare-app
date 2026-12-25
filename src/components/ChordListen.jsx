import { useEffect, useRef, useState } from 'react';
import { STRINGS } from '../music.js';
import { useKeepListening } from '../pitch.js';
import { useChordListen, analyse, chordLabel, chordFr } from '../chords-listen.js';

// Écoute l'accord joué ; vérifie l'accord visé corde par corde
// onHit : appelé une fois par coup de médiator quand c'est le bon accord
export default function ChordListen({ target, setTarget, fr, api, onHit, keep }) {
  const [res, setRes] = useState(null);
  const st = useRef({ acc: null, prev: 0, at: 0, n: 0, hold: false, hit: false });
  // nouvel accord à vérifier : on oublie celui qui résonne encore et on attend un nouveau coup
  useEffect(() => { Object.assign(st.current, { acc: null, n: 0, hold: true, hit: false, old: res, until: Date.now() + 2500 }); setRes(null); }, [target]);
  const listen = useChordListen(({ rms, e }) => {
    const k = st.current;
    const now = Date.now();
    if (k.hold) {
      const strum = rms > 0.004 && rms > k.prev * 1.4;
      if (!strum && rms > 0.004) { k.prev = rms; return; }
      k.hold = false;
    }
    if (e && rms > 0.004) {
      // nouveau coup de médiator : on repart de zéro
      if (rms > k.prev * 1.8 || !k.acc) { k.acc = Float32Array.from(e); k.n = 1; k.hit = false; }
      else { for (let i = 0; i < e.length; i++) k.acc[i] = k.acc[i] * 0.6 + e[i] * 0.4; k.n++; }
      k.prev = rms;
      if (k.n >= 2) {
        const r = analyse(k.acc, target);
        // l'accord d'avant peut résonner un peu : ce n'est pas une erreur
        const tail = r && !r.same && k.old && now < k.until && r.root === k.old.root && r.type === k.old.type;
        if (r && !tail && r.score > 0.72) {
          setRes(r);
          k.at = now;
          // on laisse passer l'attaque avant de valider
          if (r.same && k.n >= 4 && !k.hit) { k.hit = true; onHit?.(); }
        }
      }
    } else {
      k.prev = rms;
      k.acc = null;
      if (now - k.at > 3000) setRes(null);
    }
  });
  useKeepListening(listen, keep);
  if (api) api.current = listen;
  const on = listen.status === 'mic' || listen.status === 'studio';
  const ok = res && target && res.same;
  return (
    <div className="stage-box chord-listen">
      <div className="tabs-listen">
        <span className={'tabs-led' + (on ? ' on' : '')} aria-hidden="true" />
        <span>{on ? (listen.status === 'studio' ? 'J’écoute la guitare branchée (Studio)' : 'J’écoute avec le micro') : listen.status === 'error' ? 'Micro refusé' : 'Gratte un accord : l’app te dit lequel c’est'}</span>
        {on
          ? <button type="button" onClick={listen.stop}>Couper</button>
          : <button type="button" id="chord-listen" className="primary" onClick={listen.start}>🎤 Écouter mon accord</button>}
        {listen.status === 'error' && <p className="warn small">Autorise le micro (cadenas à gauche de l’adresse), ou branche ta guitare dans l’onglet Studio.</p>}
      </div>
      {on && (
        <div className="cl-body">
          <div className={'cl-heard' + (ok ? ' ok' : res && target ? ' bad' : '')} aria-live="polite">
            <small>J’entends</small>
            <b id="chord-heard">{res ? chordLabel(res.root, res.type, false) : '…'}</b>
            <span>{res ? chordFr(res.root, res.type) : 'Gratte toutes les cordes de l’accord'}</span>
          </div>
          {target ? (
            <div className="cl-target">
              <div className="row between">
                <span>Accord à vérifier : <b>{target.name}</b> <span className="muted">({target.fr})</span></span>
                {setTarget && <button type="button" onClick={() => setTarget(null)}>Retirer</button>}
              </div>
              {res && (
                <p id="chord-verdict" className={ok ? 'good-txt' : 'warn'}>
                  {ok ? `✓ Bravo, c’est bien ${target.name} !` : `Ce n’est pas encore ${target.name} : j’entends ${chordLabel(res.root, res.type, false)}.`}
                </p>
              )}
              {res?.strings && (
                <ul className="cl-strings">
                  {res.strings.map((x) => {
                    const name = STRINGS[x.s].label;
                    const cls = x.mute ? (x.bad ? 'bad' : 'mute') : x.ok ? 'ok' : 'miss';
                    const txt = x.mute ? (x.bad ? 'sonne, alors qu’elle ne devrait pas' : 'à ne pas jouer') : x.ok ? 'sonne bien' : 'pas entendue : appuie plus fort, ou un doigt la touche';
                    return <li key={x.s} className={cls}><i>{x.mute ? (x.bad ? '!' : '×') : x.ok ? '✓' : '?'}</i><b>{name}</b> {txt}</li>;
                  })}
                </ul>
              )}
            </div>
          ) : <p className="muted small">Pour vérifier un accord précis, touche « 🎤 Vérifier » sous son diagramme.</p>}
        </div>
      )}
    </div>
  );
}
