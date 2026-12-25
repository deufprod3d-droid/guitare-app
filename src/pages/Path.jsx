import { useStored } from '../store.js';
import { STAGES, STAGES_ELEC, CHORD } from '../music.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import GuitarHero from '../components/GuitarHero.jsx';
import { GUITARS } from '../music.js';
import { DailyCard } from './Daily.jsx';

const TAB_LABEL = { accordeur: 'l’accordeur', accords: 'les accords', rythme: 'le rythme', exercices: 'les exercices', manche: 'le manche', riffs: 'les riffs', chansons: 'les chansons', journal: 'le journal', oreille: 'l’oreille' };

export default function Path({ guitar }) {
  const [done, setDone] = useStored('lessons-done', {});
  const stages = guitar?.id === 'electrique' ? STAGES_ELEC : STAGES;
  const all = stages.flatMap((s) => s.lessons);
  const count = all.filter((l) => done[l.id]).length;
  const next = all.find((l) => !done[l.id]);
  const toggle = (id) => setDone((d) => ({ ...d, [id]: !d[id] }));

  return (
    <section>
      <DailyCard guitar={guitar ?? GUITARS.acoustique} />
      <GuitarHero guitar={guitar ?? GUITARS.acoustique} />
      <div className="progress-head">
        <div>
          <h2>Ton parcours {guitar?.id === 'electrique' ? 'électrique' : 'acoustique'}</h2>
          <p className="muted">{next ? <>Prochaine étape : <strong>{next.title}</strong></> : 'Parcours terminé. Bravo, continue à jouer chaque jour.'}</p>
        </div>
        <div className="big-count"><b>{count}</b>/{all.length}</div>
      </div>
      <div className="bar" aria-hidden="true"><span style={{ width: `${(count / all.length) * 100}%` }} /></div>

      <div className="stages">
        {stages.map((stage) => (
          <div className="stage" key={stage.name}>
            <h3>{stage.name}</h3>
            {stage.lessons.map((l) => (
              <article key={l.id} className={'lesson' + (done[l.id] ? ' is-done' : '') + (next === l ? ' is-next' : '')}>
                <label className="check">
                  <input type="checkbox" id={'lesson-' + l.id} checked={!!done[l.id]} onChange={() => toggle(l.id)} />
                  <span>{l.title}</span>
                  {next === l && <em className="tag">À faire maintenant</em>}
                </label>
                <p>{l.text}</p>
                {l.chords && (
                  <div className="minis">
                    {l.chords.map((id) => (
                      <figure key={id}>
                        <ChordDiagram chord={CHORD[id]} width={84} />
                        <figcaption>{CHORD[id].name}</figcaption>
                      </figure>
                    ))}
                  </div>
                )}
                {l.tab && <a className="go" href={'#' + l.tab}>Ouvrir {TAB_LABEL[l.tab]} →</a>}
              </article>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
