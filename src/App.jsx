import { useEffect, useState } from 'react';
import { TIMER0, elapsed, fmtClock, useStored } from './store.js';
import Journal from './pages/Journal.jsx';
import Path from './pages/Path.jsx';
import Daily from './pages/Daily.jsx';
import Tuner from './pages/Tuner.jsx';
import Chords from './pages/Chords.jsx';
import Rhythm from './pages/Rhythm.jsx';
import Studio from './pages/Studio.jsx';
import { getStatus, onStatus, disconnectInput } from './studio/engine.js';
import Trainer from './pages/Trainer.jsx';
import Fretboard from './pages/Fretboard.jsx';
import Songs from './pages/Songs.jsx';
import Ear from './pages/Ear.jsx';
import Install from './Install.jsx';
import Riffs from './pages/Riffs.jsx';
import Tabs from './pages/Tabs.jsx';
import { GUITARS } from './music.js';
import { setVoice } from './audio.js';
import { AcousticArt, ElectricArt } from './components/GuitarArt.jsx';

const TABS = [
  ['parcours', 'Parcours', Path],
  ['seance', 'Ma séance', Daily],
  ['journal', 'Journal', Journal],
  ['accordeur', 'Accordeur', Tuner],
  ['accords', 'Accords', Chords],
  ['rythme', 'Rythme', Rhythm],
  ['studio', 'Studio', Studio],
  ['tabs', 'Tablatures', Tabs],
  ['riffs', 'Riffs', Riffs],
  ['exercices', 'Exercices', Trainer],
  ['oreille', 'Oreille', Ear],
  ['chansons', 'Chansons', Songs],
  ['manche', 'Manche', Fretboard],
];

function currentTab() {
  const h = window.location.hash.slice(1);
  return TABS.some((t) => t[0] === h) ? h : 'parcours';
}

export default function App() {
  const [tab, setTab] = useState(currentTab);
  const [fr, setFr] = useStored('notation-fr', false);
  const [guitarId, setGuitarId] = useStored('guitar', 'acoustique');
  const [elecTone, setElecTone] = useStored('elec-tone', 'drive');
  const guitar = GUITARS[guitarId] ?? GUITARS.acoustique;
  const elec = guitar.id === 'electrique';
  const [timer] = useStored('practice-timer', TIMER0);
  const [plugged, setPlugged] = useState(getStatus().connected);
  useEffect(() => onStatus((st) => setPlugged(st.connected)), []);

  useEffect(() => { setVoice(elec ? elecTone : 'acoustic'); }, [elec, elecTone]);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!timer.start) return undefined;
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [timer.start]);
  const ms = elapsed(timer);

  useEffect(() => {
    const onHash = () => { setTab(currentTab()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const Page = TABS.find((t) => t[0] === tab)[2];

  return (
    <>
      <header className="top band">
        <div className="wrap head">
          <div>
            <h1>Apprendre la guitare</h1>
            <p className="sub">{guitar.model} · accordage standard Mi La Ré Sol Si Mi</p>
            <div className="guitar-pick">
              <div className="seg" role="group" aria-label="Guitare">
                {Object.values(GUITARS).map((g) => (
                  <button type="button" key={g.id} id={'guitar-' + g.id} aria-pressed={g.id === guitar.id} onClick={() => setGuitarId(g.id)}>
                    {g.id === 'electrique' ? <ElectricArt className="mini" /> : <AcousticArt className="mini" />}{g.label}
                  </button>
                ))}
              </div>
              {elec && (
                <div className="seg" role="group" aria-label="Son de l’ampli">
                  <button type="button" id="tone-clean" aria-pressed={elecTone === 'clean'} onClick={() => setElecTone('clean')}>Son clair</button>
                  <button type="button" id="tone-drive" aria-pressed={elecTone === 'drive'} onClick={() => setElecTone('drive')}>Saturé</button>
                </div>
              )}
            </div>
          </div>
          <div className="head-right">
          <Install />
          {plugged && tab !== 'studio' && (
            <span className="session-chip plugged">
              <a href="#studio">Guitare branchée</a>
              <button type="button" id="unplug" aria-label="Débrancher la guitare" onClick={disconnectInput}>Couper</button>
            </span>
          )}
          {(timer.start || ms > 0) && tab !== 'journal' && (
            <a className={'session-chip' + (timer.start ? ' running' : '')} href="#journal">
              {timer.stopped ? 'Séance à enregistrer' : timer.start ? 'Séance' : 'Séance en pause'} <b>{fmtClock(ms)}</b>
            </a>
          )}
          <div className="seg" role="group" aria-label="Notation des notes">
            <button type="button" id="nota-en" aria-pressed={!fr} onClick={() => setFr(false)}>C D E</button>
            <button type="button" id="nota-fr" aria-pressed={fr} onClick={() => setFr(true)}>Do Ré Mi</button>
          </div>
          </div>
        </div>
        <nav className="wrap tabs scroll" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}>{label}</a>
          ))}
        </nav>
      </header>
      <main className="band">
        <div className="wrap">
          <Page key={tab + guitar.id} fr={fr} guitar={guitar} />
        </div>
      </main>
      <footer className="band foot">
        <div className="wrap">
          15 minutes par jour valent mieux qu’une heure le dimanche. Les sons sont synthétisés dans le navigateur.
        </div>
      </footer>
    </>
  );
}
