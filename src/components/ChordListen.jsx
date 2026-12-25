import { useRef, useState } from 'react';
import { STRINGS } from '../music.js';
import { useChordListen, analyse, chordLabel, chordFr } from '../chords-listen.js';

// Écoute l'accord joué ; vérifie l'accord visé corde par corde
export default function ChordListen({ target, setTarget, fr, api }) {
  const [res, setRes] = useState(null);
  const st = useRef({ acc: null, prev: 0, at: 0, n: 0 });
  const listen = useChordListen(({ rms, e }) => {
    const k = st.current;
    const now = Date.now();
    if (e && rms > 0.004) {
      // nouveau coup de médiator : on repart de zéro
      if (rms > k.prev * 1.8 || !k.acc) { k.acc = Float32Array.from(e); k.n = 1; }
      else { for (let i = 0; i < e.length; i++) k.acc[i] = k.acc[i] * 0.6 + e[i] * 0.4; k.n++; }
      k.prev = rms;
      if (k.n >= 2) {
        const r = analyse(k.acc, target);
        if (r && r.score > 0.72) { setRes(r); k.at = now; }
      }
    } else {
      k.prev = rms;
      k.acc = null;
      if (now - k.at > 3000) setRes(null);
    }
  });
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
                <button type="button" onClick={() => setTarget(null)}>Retirer</button>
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
