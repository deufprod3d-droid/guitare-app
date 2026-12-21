import { useEffect, useMemo, useRef, useState } from 'react';
import { STAGES, STAGES_ELEC, chordNotes } from '../music.js';
import { click, strum, useMetronome } from '../audio.js';
import { useStored } from '../store.js';
import { SAMPLE_SONGS, chordLabel, libChord, parseSong } from '../songs.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { Tempo } from './Rhythm.jsx';

const newId = () => 's' + Date.now().toString(36);

function Editor({ song, onSave, onCancel }) {
  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist ?? '');
  const [text, setText] = useState(song.text);
  const preview = useMemo(() => parseSong(text), [text]);
  return (
    <form className="stage-box editor" onSubmit={(e) => { e.preventDefault(); onSave({ title: title.trim() || 'Sans titre', artist: artist.trim(), text }); }}>
      <div className="editor-fields">
        <label className="field">Titre<input id="song-title" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field">Artiste<input id="song-artist" value={artist} onChange={(e) => setArtist(e.target.value)} /></label>
      </div>
      <label className="field">Grille (accords et paroles)
        <textarea id="song-text" rows={14} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
          placeholder={'[Am]Les paroles avec les [F]accords entre crochets\n\nou\n\nAm               F\nune ligne d’accords au-dessus des paroles'} />
      </label>
      <p className="muted small">
        Deux formats : les accords entre crochets dans les paroles (<code>[Am]paroles</code>), ou une ligne d’accords
        au-dessus de chaque ligne de paroles, comme sur les sites de tablatures. Les noms français marchent aussi (Lam, Sol, Ré7).
        Les lignes « Couplet », « Refrain »… deviennent des titres de partie.
        {' '}<strong>{preview.chords.length} accords reconnus.</strong>
      </p>
      <div className="row">
        <button type="submit" className="primary">Enregistrer</button>
        <button type="button" className="ghost" onClick={onCancel}>Annuler</button>
      </div>
    </form>
  );
}

export default function Songs({ fr }) {
  const [songs, setSongs] = useStored('songs', SAMPLE_SONGS);
  const [curId, setCurId] = useStored('song-current', SAMPLE_SONGS[0].id);
  const [strumOn, setStrumOn] = useStored('song-strum', true);
  const [clickOn, setClickOn] = useStored('song-click', true);
  const [done] = useStored('lessons-done', {});
  const [editing, setEditing] = useState(false);
  const [armDelete, setArmDelete] = useState(false);
  const [pos, setPos] = useState(0);
  const editNew = useRef(false);

  const song = songs.find((s) => s.id === curId) ?? songs[0];
  const { lines, chords } = useMemo(() => parseSong(song?.text), [song?.text]);
  const total = chords.length;
  const bpm = song?.bpm ?? 80;
  const bpc = song?.bpc ?? 4;
  const tr = song?.tr ?? 0;

  const known = useMemo(() => new Set(
    [...STAGES, ...STAGES_ELEC].flatMap((s) => s.lessons).filter((l) => done[l.id]).flatMap((l) => l.chords ?? []),
  ), [done]);

  const update = (patch) => setSongs((ss) => ss.map((s) => (s.id === song.id ? { ...s, ...patch } : s)));

  // 4 temps de décompte, puis "bpc" temps par accord
  const metro = useMetronome(bpm, 1, (n, t) => {
    const k = n - 4;
    if (clickOn) click(t, k < 0 ? n === 0 : k % bpc === 0);
    if (k >= 0 && k % bpc === 0 && strumOn) {
      const c = chords[pos + k / bpc];
      const lib = c && libChord(c, tr);
      if (lib) strum(chordNotes(lib), true, t);
    }
  });
  const n = metro.step;
  const counting = metro.running && n < 4;
  const idx = metro.running && n >= 4 ? pos + Math.floor((n - 4) / bpc) : pos;
  const beat = n < 0 ? -1 : n < 4 ? n : (n - 4) % bpc;

  // Fin de la chanson : on s'arrête et on revient au début
  useEffect(() => {
    if (metro.running && idx >= total) { metro.stop(); setPos(0); }
  }, [idx, total, metro.running]);

  // Garde l'accord en cours au milieu de l'écran
  useEffect(() => {
    if (!metro.running || n < 4) return;
    const el = document.querySelector(`[data-ci="${idx}"]`);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [idx, metro.running]);

  useEffect(() => { setPos(0); setArmDelete(false); setEditing(editNew.current); editNew.current = false; }, [song?.id]);

  function pick(i) {
    metro.stop();
    setPos(i);
    const lib = libChord(chords[i], tr);
    if (lib) strum(chordNotes(lib));
  }

  function addSong() {
    const s = { id: newId(), title: 'Nouvelle chanson', artist: '', bpm: 80, bpc: 4, tr: 0, text: '' };
    setSongs((ss) => [...ss, s]);
    editNew.current = true;
    setCurId(s.id);
  }

  function removeSong() {
    const rest = songs.filter((s) => s.id !== song.id);
    setSongs(rest);
    setCurId(rest[0]?.id ?? null);
  }

  // Accords de la chanson, sans doublons
  const unique = [];
  const seen = new Set();
  chords.forEach((c, i) => {
    const key = chordLabel(c, false, tr);
    if (!seen.has(key)) { seen.add(key); unique.push({ c, i, lib: libChord(c, tr) }); }
  });
  const toLearn = unique.filter((u) => u.lib && !known.has(u.lib.id)).length;
  const missing = unique.filter((u) => !u.lib).length;

  const curC = chords[Math.min(idx, total - 1)];
  const nextC = chords[idx + 1];
  const curLib = curC && libChord(curC, tr);
  const nextLib = nextC && libChord(nextC, tr);

  return (
    <section className="songs">
      <div className="section-head">
        <h2>Chansons</h2>
        <p className="muted">Colle une grille trouvée sur internet. Touche un accord pour l’entendre et démarrer de là.</p>
      </div>

      <div className="chips scroll song-list" role="group" aria-label="Mes chansons">
        {songs.map((s) => (
          <button type="button" key={s.id} aria-pressed={s.id === song?.id} onClick={() => { metro.stop(); setCurId(s.id); }}>
            {s.title}{s.sample ? <span className="ex"> · exemple</span> : null}
          </button>
        ))}
        <button type="button" className="primary" id="song-new" onClick={addSong}>+ Nouvelle chanson</button>
      </div>

      {!song ? (
        <div className="stage-box empty">
          <h3>Aucune chanson</h3>
          <p className="muted">Ajoute ta première grille avec le bouton ci-dessus.</p>
          <button type="button" onClick={() => { setSongs(SAMPLE_SONGS); setCurId(SAMPLE_SONGS[0].id); }}>Remettre les exemples</button>
        </div>
      ) : editing ? (
        <Editor song={song} onCancel={() => setEditing(false)}
          onSave={(patch) => { update({ ...patch, sample: false }); setEditing(false); }} />
      ) : (
        <>
          <div className="song-head">
            <div>
              <h3 className="song-title">{song.title}</h3>
              {song.artist && <p className="muted">{song.artist}</p>}
            </div>
            <div className="row tight">
              <button type="button" onClick={() => { metro.stop(); setEditing(true); }}>Modifier</button>
              {armDelete
                ? <button type="button" className="danger" onClick={removeSong}>Confirmer la suppression</button>
                : <button type="button" className="ghost" onClick={() => setArmDelete(true)}>Supprimer</button>}
            </div>
          </div>

          {unique.length > 0 && (
            <div className="song-chords">
              <div className="scroll tiles">
                {unique.map(({ c, i, lib }) => (
                  <button type="button" key={chordLabel(c, false, tr)} className="tile" onClick={() => pick(i)}>
                    {lib ? <ChordDiagram chord={lib} width={64} /> : <span className="nodiag">?</span>}
                    <b>{chordLabel(c, fr, tr)}</b>
                    <span className={'state' + (!lib ? ' miss' : !known.has(lib.id) ? ' learn' : '')}>
                      {!lib ? 'pas dans l’app' : known.has(lib.id) ? 'connu' : 'à apprendre'}
                    </span>
                  </button>
                ))}
              </div>
              <p className="muted small">
                {toLearn > 0 ? `${toLearn} accord${toLearn > 1 ? 's' : ''} pas encore vu${toLearn > 1 ? 's' : ''} dans ton parcours. ` : ''}
                {missing > 0 ? 'Les accords marqués « pas dans l’app » n’ont pas encore de diagramme : essaie de transposer pour tomber sur des formes connues.' : ''}
              </p>
            </div>
          )}

          <div className="row song-settings">
            <Tempo bpm={bpm} setBpm={(v) => update({ bpm: typeof v === 'function' ? v(bpm) : v })} idPrefix="song" />
            <label className="field">Temps par accord
              <select id="song-bpc" value={bpc} onChange={(e) => update({ bpc: +e.target.value })}>
                {[1, 2, 3, 4, 6, 8].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <div className="field">Transposer
              <div className="transpose">
                <button type="button" className="round" aria-label="Descendre d’un demi-ton" onClick={() => update({ tr: tr - 1 })}>−</button>
                <b>{tr > 0 ? '+' + tr : tr}</b>
                <button type="button" className="round" aria-label="Monter d’un demi-ton" onClick={() => update({ tr: tr + 1 })}>+</button>
              </div>
            </div>
            <label className="toggle"><input type="checkbox" id="song-strum" checked={strumOn} onChange={(e) => setStrumOn(e.target.checked)} /> Jouer les accords</label>
            <label className="toggle"><input type="checkbox" id="song-click" checked={clickOn} onChange={(e) => setClickOn(e.target.checked)} /> Clic</label>
          </div>

          <div className="sheet">
            {total === 0 && lines.length === 0 && <p className="muted">Cette chanson est vide. Touche « Modifier » pour coller une grille.</p>}
            {lines.map((l, li) => {
              if (l.type === 'blank') return <div key={li} className="gap" />;
              if (l.type === 'section') return <h4 key={li}>{l.text}</h4>;
              return (
                <div key={li} className="sline">
                  {l.segs.map((s, si) => (
                    <span key={si} className={'sg' + (s.chord ? '' : ' plain')}>
                      {s.chord ? (
                        <button type="button" data-ci={s.idx} onClick={() => pick(s.idx)}
                          className={'ch' + (s.idx === Math.min(idx, total - 1) ? ' on' : '') + (libChord(s.chord, tr) ? '' : ' miss')}>
                          {chordLabel(s.chord, fr, tr)}
                        </button>
                      ) : <span className="ch-space" />}
                      <span className="ly">{s.text || '\u00a0'}</span>
                    </span>
                  ))}
                </div>
              );
            })}
          </div>

          {total > 0 && (
            <div className="player" role="region" aria-label="Lecture">
              <div className="p-cur">
                <span className="label">{counting ? 'Prépare-toi' : metro.running ? 'Joue' : 'Départ'}</span>
                <b>{curC ? chordLabel(curC, fr, tr) : '–'}</b>
                {curLib && <ChordDiagram chord={curLib} width={100} />}
              </div>
              <div className="p-next">
                <span className="label">Ensuite</span>
                <b>{nextC ? chordLabel(nextC, fr, tr) : 'fin'}</b>
                {nextLib && <ChordDiagram chord={nextLib} width={64} />}
              </div>
              <div className="p-ctl">
                <div className="beats small-beats" aria-hidden="true">
                  {Array.from({ length: counting ? 4 : bpc }, (_, b) => <i key={b} className={beat === b ? 'on' : ''}>{b + 1}</i>)}
                </div>
                <div className="row tight">
                  <button type="button" id="song-play" className="primary big" onClick={metro.toggle}>{metro.running ? 'Pause' : 'Lecture'}</button>
                  <button type="button" onClick={() => { metro.stop(); setPos(0); }}>Début</button>
                </div>
                <span className="muted small">Accord {Math.min(idx, total - 1) + 1} / {total}</span>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
