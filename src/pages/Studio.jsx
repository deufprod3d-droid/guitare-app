import { REVERBS } from '../studio/reverbs.js';
import { useEffect, useRef, useState } from 'react';
import { ac } from '../audio.js';
import { useStored } from '../store.js';
import { Tempo } from './Rhythm.jsx';
import { PRESETS, STYLES, withDefaults } from '../studio/presets.js';
import { MODELS } from '../studio/amps.js';
import * as E from '../studio/engine.js';
import Amp from '../studio/Amp.jsx';

const pct = (v) => Math.round(v * 100) + ' %';
const db = (v) => (v > 0 ? '+' : '') + v + ' dB';
const ms = (v) => Math.round(v * 1000) + ' ms';

function inFrame() {
  try { return window.self !== window.top; } catch { return true; }
}

// ---------- Entrée ----------
function Meter({ value, label, big }) {
  const v = Math.min(1, value);
  const w = Math.min(100, Math.max(0, (20 * Math.log10(v + 1e-6) + 48) / 48 * 100));
  const cls = v > 0.95 ? ' clip' : v > 0.5 ? ' hot' : '';
  return (
    <div className={'meter' + (big ? ' big' : '')} aria-label={label}>
      <span style={{ width: w + '%' }} className={cls} />
    </div>
  );
}

function InputPanel({ conn, setConn }) {
  const [deviceId, setDeviceId] = useStored('studio-device', '');
  const [channel, setChannel] = useStored('studio-channel', 'both');
  const [gainDb, setGainDb] = useStored('studio-gain', 0);
  const [monitor, setMonitor] = useStored('studio-monitor', true);
  const [devices, setDevices] = useState([]);
  const [outs, setOuts] = useState([]);
  const [outId, setOutId] = useStored('studio-output', 'default');
  const [outErr, setOutErr] = useState('');
  const [err, setErr] = useState('');
  const [lv, setLv] = useState({ main: 0, l: 0, r: 0, out: 0 });
  const [clipped, setClipped] = useState(false);

  useEffect(() => { E.setInput({ channel, gain: 10 ** (gainDb / 20), monitor }); }, [channel, gainDb, monitor, conn]);
  useEffect(() => { if (conn) E.listInputs().then(setDevices).catch(() => {}); }, [!!conn]);
  useEffect(() => { if (conn && E.canPickOutput()) E.listOutputs().then(setOuts).catch(() => {}); }, [!!conn]);
  useEffect(() => {
    if (!conn || !E.canPickOutput()) return;
    setOutErr('');
    E.setOutput(outId).catch(() => { setOutErr('Cette sortie n’est pas disponible : choisis-en une autre.'); });
  }, [outId, !!conn]);

  useEffect(() => {
    if (!conn) return undefined;
    let raf;
    let clipAt = 0;
    const loop = () => {
      const r = E.readLevels();
      if (r) {
        setLv(r);
        if (r.main > 0.98) clipAt = performance.now();
        setClipped(performance.now() - clipAt < 1500);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [conn]);

  async function connect(id = deviceId) {
    setErr('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErr('Ce navigateur ne donne pas accès aux entrées audio. Essaie Chrome ou Edge, sur la version en ligne de l’app.');
      return;
    }
    try {
      ac();
      await E.ensure();
      let info;
      try {
        info = await E.connectInput(id);
      } catch (e) {
        if (id && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) info = await E.connectInput('');
        else throw e;
      }
      if (info.deviceId && info.deviceId !== id) setDeviceId(info.deviceId);
      setConn(info);
      setDevices(await E.listInputs());
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') {
        setErr(inFrame()
          ? 'L’accès à l’entrée audio est bloqué ici. Ouvre l’app en ligne (ou installée) pour brancher ta guitare.'
          : 'Accès refusé. Clique sur le cadenas à gauche de l’adresse, autorise le micro, puis réessaie. (Le navigateur appelle « micro » toutes les entrées audio, y compris ta carte son.)');
      } else if (e.name === 'NotFoundError') {
        setErr('Aucune entrée audio trouvée. Vérifie que la carte son est branchée en USB, puis réessaie.');
      } else {
        setErr('Impossible d’ouvrir l’entrée audio (' + (e.message || e.name) + ').');
      }
    }
  }

  function disconnect() { E.disconnectInput(); setConn(null); }

  if (!conn) {
    return (
      <div className="stage-box studio-in">
        <h3>Brancher ta guitare</h3>
        <ol className="steps">
          <li>Branche la carte son en USB, et la guitare dans son entrée <b>instrument</b> (souvent marquée INST ou Hi-Z).</li>
          <li>Branche un <b>casque</b> sur la carte son : avec des haut-parleurs et un micro, ça peut siffler (larsen).</li>
          <li>Clique sur le bouton et autorise l’accès. Le navigateur dit « micro » pour toutes les entrées audio.</li>
        </ol>
        <button type="button" id="studio-connect" className="primary big" onClick={() => connect()}>Brancher ma guitare</button>
        {err && <p className="warn" role="alert">{err}</p>}
      </div>
    );
  }

  const two = (conn.channels ?? 1) > 1;
  const lat = E.latencyMs();
  return (
    <div className="stage-box studio-in">
      <div className="row between">
        <h3>Entrée</h3>
        <button type="button" id="studio-disconnect" onClick={disconnect}>Débrancher</button>
      </div>
      <div className="row">
        <label className="field grow">Carte son
          <select id="studio-device" value={conn.deviceId ?? deviceId} onChange={(e) => { setDeviceId(e.target.value); connect(e.target.value); }}>
            {devices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || 'Entrée ' + (i + 1)}</option>)}
          </select>
        </label>
      </div>
      {two && (
        <div className="chan">
          <div className="seg" role="group" aria-label="Entrée de la carte son">
            {[['L', 'Entrée 1'], ['R', 'Entrée 2'], ['both', 'Les deux']].map(([id, name]) => (
              <button type="button" key={id} id={'studio-ch-' + id} aria-pressed={channel === id} onClick={() => setChannel(id)}>{name}</button>
            ))}
          </div>
          <div className="chan-meters">
            <span>1</span><Meter value={lv.l} label="Niveau entrée 1" />
            <span>2</span><Meter value={lv.r} label="Niveau entrée 2" />
          </div>
          <p className="muted small">Joue quelques notes : la barre qui bouge, c’est l’entrée de ta guitare. Choisis-la pour éviter le souffle de l’autre.</p>
        </div>
      )}
      <div className="row">
        <label className="field grow">Niveau d’entrée <b>{db(gainDb)}</b>
          <input type="range" id="studio-gain" min="-12" max="24" step="1" value={gainDb} onChange={(e) => setGainDb(+e.target.value)} />
        </label>
      </div>
      <Meter value={lv.main} label="Niveau de la guitare" big />
      <p className={'small ' + (clipped ? 'warn' : 'muted')}>
        {clipped
          ? 'Trop fort : baisse le niveau ici ou le bouton « gain » de la carte son.'
          : 'Gratte fort : la barre doit monter dans le jaune sans toucher le rouge.'}
      </p>
      <div className="out-box">
        <div className="row">
          {E.canPickOutput() && outs.length > 0 && (
            <label className="field grow">Sortie du son (casque ou enceintes)
              <select id="studio-output" value={outs.some((d) => d.deviceId === outId) ? outId : 'default'} onChange={(e) => setOutId(e.target.value)}>
                {outs.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.deviceId === 'default' ? 'Sortie par défaut de l’ordinateur' : d.label || 'Sortie ' + (i + 1)}</option>)}
              </select>
            </label>
          )}
          <button type="button" id="studio-test" onClick={() => E.testSound()}>🔊 Tester le son</button>
        </div>
        <div className="out-meter"><span>Sortie</span><Meter value={lv.out ?? 0} label="Niveau envoyé au casque" /></div>
        {lv.state && lv.state !== 'running' && <p className="warn small">Le son de l’app est en pause : clique sur « Tester le son » pour le réveiller.</p>}
        {outErr && <p className="warn small">{outErr}</p>}
        <p className="muted small">Quand tu joues, la barre « Sortie » doit bouger. Si elle bouge mais que tu n’entends rien : choisis ta carte son dans « Sortie du son », branche le casque dessus et monte son volume (souvent « Phones » ou « Monitor »).</p>
      </div>
      {!monitor && <p className="warn small">« M’entendre dans le casque » est décoché : coche-le pour entendre ta guitare.</p>}
      <div className="row">
        <label className="toggle"><input type="checkbox" id="studio-monitor" checked={monitor} onChange={(e) => setMonitor(e.target.checked)} /> M’entendre dans le casque</label>
        {lat > 0 && <span className="muted small">Délai de sortie ≈ {lat} ms</span>}
      </div>
      <p className="muted small">Si tu entends aussi le son direct de la carte son (bouton « direct monitor »), coupe-le pour n’entendre que les effets.</p>
    </div>
  );
}

// ---------- Pédalier ----------
function Knob({ id, label, value, min, max, step, fmt, onChange, disabled }) {
  return (
    <label className="knob">
      <span>{label} <b>{fmt(value)}</b></span>
      <input type="range" id={id} min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

function Pedal({ id, name, on, setOn, children }) {
  return (
    <div className={'pedal' + (on === false ? ' off' : '')}>
      <div className="pedal-head">
        <b>{name}</b>
        {setOn && (
          <button type="button" id={'fx-' + id} className="switch" aria-pressed={on} aria-label={(on ? 'Couper ' : 'Activer ') + name} onClick={() => setOn(!on)}>
            {on ? 'ON' : 'OFF'}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function FxBoard({ guitar, bpm, connected, fr }) {
  const [view, setView] = useStored('studio-view', 'ampli');
  const acoustic = guitar.id !== 'electrique';
  const [fx, setFx] = useStored('studio-fx2-' + guitar.id, PRESETS.find((p) => p.id === (acoustic ? 'acoustique' : 'crunch')).fx);
  const f = withDefaults(fx);
  useEffect(() => { E.applyFx(f); });

  const upd = (pedal, key) => (v) => setFx((cur) => {
    const base = { ...withDefaults(cur), preset: 'perso' };
    if (key) base[pedal] = { ...base[pedal], [key]: v };
    else base[pedal] = v;
    return base;
  });

  const head = (
    <div className="row between">
      <h3>{view === 'ampli' ? 'Ampli' : 'Effets'}</h3>
      <div className="seg" role="group" aria-label="Affichage">
        <button type="button" id="view-ampli" aria-pressed={view === 'ampli'} onClick={() => setView('ampli')}>Ampli</button>
        <button type="button" id="view-detail" aria-pressed={view === 'detail'} onClick={() => setView('detail')}>Réglages détaillés</button>
      </div>
    </div>
  );

  if (view === 'ampli') {
    return (
      <div className="stage-box">
        {head}
        <Amp f={f} upd={upd} setFx={setFx} guitar={guitar} connected={connected} fr={fr} />
        <p className="muted small">Glisse un bouton vers le haut ou le bas pour le tourner. Double-clic : retour au réglage de base.</p>
      </div>
    );
  }

  return (
    <div className="stage-box">
      {head}
      <div className="chips scroll" role="group" aria-label="Préréglages">
        {PRESETS.map((p) => (
          <button type="button" key={p.id} id={'preset-' + p.id} aria-pressed={f.preset === p.id} title={p.desc} onClick={() => setFx(structuredClone(p.fx))}>{p.name}</button>
        ))}
      </div>
      <p className="muted small">{PRESETS.find((p) => p.id === f.preset)?.desc ?? 'Tes propres réglages, gardés sur cet appareil.'}</p>
      <div className="board">
        <Pedal id="gate" name="Noise gate" on={f.gate.on} setOn={upd('gate', 'on')}>
          <Knob id="fx-gate-th" label="Seuil" value={f.gate.th} min={-80} max={-30} step={1} fmt={(v) => v + ' dB'} onChange={upd('gate', 'th')} />
          <p className="muted small">Coupe le souffle quand tu ne joues pas.</p>
        </Pedal>
        <Pedal id="comp" name="Compresseur" on={f.comp.on} setOn={upd('comp', 'on')}>
          <Knob id="fx-comp-th" label="Intensité" value={-f.comp.th} min={10} max={50} step={1} fmt={(v) => v} onChange={(v) => upd('comp', 'th')(-v)} />
          <p className="muted small">Égalise le volume des notes.</p>
        </Pedal>
        <Pedal id="whammy" name="Whammy" on={f.whammy.on} setOn={upd('whammy', 'on')}>
          <Knob id="fx-wh-semi" label="Transposition" value={f.whammy.semi} min={-12} max={12} step={1} fmt={(v) => (v > 0 ? '+' : '') + v + ' demi-tons'} onChange={upd('whammy', 'semi')} />
          <Knob id="fx-wh-mix" label="Dosage" value={f.whammy.mix} min={0} max={1} step={0.01} fmt={pct} onChange={upd('whammy', 'mix')} />
        </Pedal>
        <Pedal id="drive" name="Overdrive" on={f.drive.on} setOn={upd('drive', 'on')}>
          <Knob id="fx-drive-gain" label="Gain" value={f.drive.gain} min={0} max={1} step={0.01} fmt={pct} onChange={upd('drive', 'gain')} />
          <Knob id="fx-drive-tone" label="Tonalité" value={f.drive.tone} min={0} max={1} step={0.01} fmt={pct} onChange={upd('drive', 'tone')} />
        </Pedal>
        <Pedal id="amp" name="Ampli">
          <label className="field">Modèle
            <select id="fx-amp-model" value={f.amp.model} onChange={(e) => upd('amp', 'model')(e.target.value)}>
              {Object.entries(MODELS).map(([id, mo]) => <option key={id} value={id}>{mo.name}</option>)}
            </select>
          </label>
          {[['gain', 'Gain'], ['bass', 'Graves'], ['mid', 'Médiums'], ['treble', 'Aigus'], ['presence', 'Présence']].map(([k, n]) => (
            <Knob key={k} id={'fx-amp-' + k} label={n} value={f.amp[k]} min={0} max={1} step={0.01} fmt={(v) => (Math.round(v * 100) / 10).toLocaleString('fr-FR')} onChange={upd('amp', k)} />
          ))}
          <label className="toggle"><input type="checkbox" id="fx-cab" checked={f.amp.cab !== 'off'} onChange={(e) => upd('amp', 'cab')(e.target.checked ? 'auto' : 'off')} /> Baffle</label>
        </Pedal>
        <Pedal id="phaser" name="Phaser" on={f.phaser.on} setOn={upd('phaser', 'on')}>
          <Knob id="fx-ph-rate" label="Vitesse" value={f.phaser.rate} min={0} max={1} step={0.01} fmt={pct} onChange={upd('phaser', 'rate')} />
          <Knob id="fx-ph-mix" label="Dosage" value={f.phaser.mix} min={0} max={1} step={0.01} fmt={pct} onChange={upd('phaser', 'mix')} />
        </Pedal>
        <Pedal id="chorus" name="Chorus" on={f.chorus.on} setOn={upd('chorus', 'on')}>
          <Knob id="fx-chorus-rate" label="Vitesse" value={f.chorus.rate} min={0} max={1} step={0.01} fmt={pct} onChange={upd('chorus', 'rate')} />
          <Knob id="fx-chorus-mix" label="Dosage" value={f.chorus.mix} min={0} max={1} step={0.01} fmt={pct} onChange={upd('chorus', 'mix')} />
        </Pedal>
        <Pedal id="delay" name="Delay" on={f.delay.on} setOn={upd('delay', 'on')}>
          <Knob id="fx-delay-time" label="Temps" value={f.delay.time} min={0.05} max={1.2} step={0.01} fmt={ms} onChange={upd('delay', 'time')} />
          <Knob id="fx-delay-fb" label="Répétitions" value={f.delay.fb} min={0} max={0.85} step={0.01} fmt={pct} onChange={upd('delay', 'fb')} />
          <Knob id="fx-delay-mix" label="Dosage" value={f.delay.mix} min={0} max={1} step={0.01} fmt={pct} onChange={upd('delay', 'mix')} />
          <button type="button" id="fx-delay-sync" className="small-btn" onClick={() => upd('delay', 'time')(Math.round((60 / bpm) * 0.75 * 1000) / 1000)}>Caler sur le tempo ({bpm} BPM)</button>
        </Pedal>
        <Pedal id="reverb" name="Réverb" on={f.reverb.on} setOn={upd('reverb', 'on')}>
          <label className="field small">Lieu
            <select value={f.reverb.type ?? 'auto'} onChange={(e) => upd('reverb', 'type')(e.target.value)}>
              <option value="auto">Auto (selon l’ampli)</option>
              {REVERBS.map((r) => <option key={r.key} value={r.key}>{r.group} · {r.name}</option>)}
            </select>
          </label>
          <Knob id="fx-reverb-mix" label="Dosage" value={f.reverb.mix} min={0} max={1} step={0.01} fmt={pct} onChange={upd('reverb', 'mix')} />
        </Pedal>
        <Pedal id="vol" name="Volume">
          <Knob id="fx-vol" label="Sortie" value={f.vol} min={0} max={1.5} step={0.01} fmt={pct} onChange={upd('vol')} />
        </Pedal>
      </div>
    </div>
  );
}

// ---------- Batterie + looper ----------
function useDrumClock(style, bpm) {
  const [running, setRunning] = useState(false);
  const [pos, setPos] = useState({ bar: -1, beat: -1 });
  const live = useRef({});
  live.current.style = style;
  live.current.bpm = bpm;
  const clk = useRef(null);

  function stop() {
    if (!clk.current) return;
    clearInterval(clk.current.id);
    clk.current.timers.forEach(clearTimeout);
    clk.current = null;
    setRunning(false);
    setPos({ bar: -1, beat: -1 });
  }

  function start(onStart) {
    if (clk.current) return clk.current.t0;
    const c = ac();
    const st = { n: 0, next: c.currentTime + 0.15, t0: c.currentTime + 0.15, timers: new Set() };
    const tick = () => {
      while (st.next < c.currentTime + 0.12) {
        const s = live.current.style;
        const steps = s.steps;
        const k = st.n % steps;
        E.playStep(s, k, st.next);
        if (st.n === 0 && s.id !== 'clic') E.playStep({ c: 'X' }, 0, st.next);
        const per = steps / 4;
        if (k % per === 0) {
          const bar = Math.floor(st.n / steps);
          const beat = k / per;
          const to = setTimeout(() => { st.timers.delete(to); setPos({ bar, beat }); }, Math.max(0, (st.next - c.currentTime) * 1000));
          st.timers.add(to);
        }
        st.n += 1;
        st.next += 60 / live.current.bpm / per;
      }
    };
    tick();
    st.id = setInterval(tick, 25);
    clk.current = st;
    setRunning(true);
    onStart?.(st.t0);
    return st.t0;
  }

  // début de la prochaine mesure, au moins `lead` secondes plus tard
  function nextBar(lead = 0.25) {
    const st = clk.current;
    if (!st) return null;
    const c = ac();
    const steps = live.current.style.steps;
    const stepDur = 60 / live.current.bpm / (steps / 4);
    let t = st.next + ((steps - (st.n % steps)) % steps) * stepDur;
    while (t < c.currentTime + lead) t += stepDur * steps;
    return t;
  }

  useEffect(() => () => stop(), []);
  return { running, pos, start, stop, nextBar };
}

let TAKES = []; // gardées tant que l'app est ouverte

function DrumLooper({ conn, bpm, setBpm }) {
  const [styleId, setStyleId] = useStored('studio-style', 'rock');
  const [drumVol, setDrumVol] = useStored('studio-drum-vol', 0.7);
  const [bars, setBars] = useStored('studio-loop-bars', 2);
  const [offsetMs, setOffsetMs] = useStored('studio-loop-offset', 0);
  const style = STYLES.find((s) => s.id === styleId) ?? STYLES[0];
  const clock = useDrumClock(style, bpm);
  const loop = useRef({ layers: [], origin: null, len: 0, gen: 0 });
  const [layers, setLayers] = useState(0);
  const [rec, setRec] = useState(null); // { start, end }
  const [now, setNow] = useState(0);
  const [msg, setMsg] = useState('');
  const [takes, setTakes] = useState(TAKES);
  const [taking, setTaking] = useState(null);

  useEffect(() => { E.setDrumVolume(drumVol); }, [drumVol]);
  useEffect(() => () => { E.stopLayers(); E.cancelRecord(); E.stopTake(); }, []);

  useEffect(() => {
    if (!rec && !taking) return undefined;
    let raf;
    const f = () => { setNow(ac().currentTime); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [rec, taking]);

  const locked = layers > 0 || !!rec;

  function startDrums() {
    return clock.start((t0) => {
      // les couches déjà enregistrées repartent avec la batterie
      const L = loop.current;
      if (L.layers.length) {
        L.origin = t0;
        L.layers.forEach((l) => { l.src = E.startLayer(l.buf, t0, L.len); });
      }
    });
  }

  async function toggleDrums() {
    await E.ensure();
    if (clock.running) {
      clock.stop();
      E.stopLayers();
      E.cancelRecord();
      loop.current.gen += 1;
      setRec(null);
      loop.current.layers.forEach((l) => { l.src = null; });
      return;
    }
    startDrums();
  }

  async function record() {
    setMsg('');
    await E.ensure();
    if (!conn) { setMsg('Branche d’abord ta guitare (en haut de la page).'); return; }
    if (!E.hasLooper()) { setMsg('Le looper ne marche pas dans ce navigateur. Essaie Chrome, Edge ou Firefox récent.'); return; }
    const L = loop.current;
    const barLen = (60 / bpm) * 4;
    const fresh = !clock.running;
    let start = fresh ? startDrums() + barLen : clock.nextBar(); // une mesure de décompte au départ
    if (L.layers.length) {
      start = L.origin + Math.max(0, Math.ceil((start - L.origin - 0.001) / L.len)) * L.len;
      while (start < ac().currentTime + 0.25) start += L.len;
    } else {
      L.len = bars * barLen;
      L.origin = start;
    }
    const comp = E.latencyMs() / 1000 + E.inputLatency() + offsetMs / 1000;
    const gen = L.gen;
    setRec({ start, end: start + L.len });
    try {
      const buf = await E.recordSpan(start + comp, L.len);
      if (loop.current.gen !== gen) return;
      const src = E.startLayer(buf, L.origin, L.len);
      L.layers.push({ buf, src });
      setLayers(L.layers.length);
      setRec(null);
    } catch { setRec(null); }
  }

  function undo() {
    const L = loop.current;
    const last = L.layers.pop();
    if (last?.src) E.stopLayer(last.src);
    setLayers(L.layers.length);
  }
  function clear() {
    E.stopLayers();
    E.cancelRecord();
    loop.current = { layers: [], origin: null, len: 0, gen: loop.current.gen + 1 };
    setLayers(0);
    setRec(null);
  }

  async function take() {
    await E.ensure();
    if (taking) { E.stopTake(); return; }
    const started = ac().currentTime;
    setTaking({ started });
    const res = await E.startTake();
    const t = { ...res, n: (TAKES[0]?.n ?? 0) + 1, dur: ac().currentTime - started, at: new Date() };
    TAKES = [t, ...TAKES];
    setTakes(TAKES);
    setTaking(null);
  }
  function removeTake(n) {
    const t = TAKES.find((x) => x.n === n);
    if (t) URL.revokeObjectURL(t.url);
    TAKES = TAKES.filter((x) => x.n !== n);
    setTakes(TAKES);
  }

  const per = 4;
  const recState = rec ? (now < rec.start ? 'armed' : 'rec') : null;
  const beatsLeft = rec && now < rec.start ? Math.ceil((rec.start - now) / (60 / bpm)) : 0;
  const progress = rec && now >= rec.start ? Math.min(1, (now - rec.start) / (rec.end - rec.start)) : 0;
  const ext = (type) => (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm');

  return (
    <>
      <div className="stage-box">
        <div className="row between">
          <h3>Batterie</h3>
          {locked && <span className="muted small">Tempo bloqué tant qu’il y a une boucle</span>}
        </div>
        <div className="chips scroll" role="group" aria-label="Style de batterie">
          {STYLES.map((s) => (
            <button type="button" key={s.id} id={'drum-' + s.id} aria-pressed={s.id === style.id} disabled={locked && s.steps !== style.steps}
              onClick={() => { setStyleId(s.id); if (!clock.running && !locked) setBpm(s.bpm); }}>{s.name}</button>
          ))}
        </div>
        <div className="beats" aria-hidden="true">
          {Array.from({ length: per }, (_, i) => <span key={i} className={clock.pos.beat === i ? 'on' + (i === 0 ? ' one' : '') : ''}>{i + 1}</span>)}
        </div>
        <div className={locked ? 'locked' : ''}>
          <Tempo bpm={bpm} setBpm={locked ? () => {} : setBpm} idPrefix="studio" />
        </div>
        <div className="row">
          <button type="button" id="drum-play" className="primary big" onClick={toggleDrums}>{clock.running ? 'Arrêter' : 'Lancer la batterie'}</button>
          <label className="field grow">Volume batterie <b>{pct(drumVol)}</b>
            <input type="range" id="drum-vol" min="0" max="1" step="0.01" value={drumVol} onChange={(e) => setDrumVol(+e.target.value)} />
          </label>
        </div>
      </div>

      <div className="stage-box">
        <h3>Looper</h3>
        <p className="muted small">Enregistre une suite d’accords : elle tourne en boucle sur la batterie, et tu joues par-dessus. Ajoute autant de couches que tu veux.</p>
        <div className="row">
          <div className="seg" role="group" aria-label="Longueur de la boucle">
            {[1, 2, 4, 8].map((b) => (
              <button type="button" key={b} id={'loop-bars-' + b} aria-pressed={bars === b} disabled={locked} onClick={() => setBars(b)}>{b} mesure{b > 1 ? 's' : ''}</button>
            ))}
          </div>
        </div>
        <div className="row">
          <button type="button" id="loop-rec" className={'big rec-btn' + (recState ? ' live' : '')} onClick={record} disabled={!!rec}>
            <span className="dot" />
            {recState === 'armed' ? `Prêt… ${beatsLeft}` : recState === 'rec' ? 'Enregistrement…' : layers ? 'Ajouter une couche' : 'Enregistrer la boucle'}
          </button>
          <button type="button" id="loop-undo" onClick={undo} disabled={!layers || !!rec}>Annuler la dernière</button>
          <button type="button" id="loop-clear" onClick={clear} disabled={!layers && !rec}>Tout effacer</button>
        </div>
        {rec && <div className="progress" aria-hidden="true"><span style={{ width: progress * 100 + '%' }} /></div>}
        <p className="small">
          {layers
            ? `${layers} couche${layers > 1 ? 's' : ''} en boucle · ${bars} mesure${bars > 1 ? 's' : ''}`
            : recState === 'armed' && !clock.running ? '' : 'Pas encore de boucle.'}
          {recState === 'armed' && ' L’enregistrement démarre au début de la mesure.'}
        </p>
        {msg && <p className="warn" role="alert">{msg}</p>}
        <details className="more">
          <summary>La boucle est en retard ou en avance ?</summary>
          <Knob id="loop-offset" label="Recalage" value={offsetMs} min={-150} max={150} step={5} fmt={(v) => (v > 0 ? '+' : '') + v + ' ms'} onChange={setOffsetMs} />
          <p className="muted small">Si la boucle sonne en retard sur la batterie, monte la valeur ; si elle est en avance, baisse-la. Puis réenregistre.</p>
        </details>
      </div>

      <div className="stage-box">
        <h3>Mes prises</h3>
        <p className="muted small">Enregistre tout ce que tu entends (guitare, batterie et boucles) pour te réécouter.</p>
        {E.canTake() ? (
          <button type="button" id="take-rec" className={'big rec-btn' + (taking ? ' live' : '')} onClick={take}>
            <span className="dot" />{taking ? `Arrêter (${Math.floor(now - taking.started)} s)` : 'Enregistrer une prise'}
          </button>
        ) : <p className="warn">L’enregistrement n’est pas disponible dans ce navigateur.</p>}
        {takes.length > 0 && (
          <ul className="takes">
            {takes.map((t) => (
              <li key={t.n}>
                <div><b>Prise {t.n}</b> <span className="muted small">{t.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {Math.round(t.dur)} s</span></div>
                <audio controls src={t.url} preload="metadata" />
                <div className="row">
                  <a className="btn" href={t.url} download={`prise-${t.n}.${ext(t.type)}`}>Télécharger</a>
                  <button type="button" onClick={() => removeTake(t.n)}>Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {takes.length > 0 && <p className="muted small">Les prises disparaissent quand tu fermes l’app : télécharge celles que tu veux garder.</p>}
      </div>
    </>
  );
}

export default function Studio({ guitar, fr }) {
  const [conn, setConn] = useState(() => (E.getStatus().connected ? E.getStatus().info : null));
  const [bpm, setBpm] = useStored('studio-bpm', 100);
  useEffect(() => E.onStatus((s) => { if (!s.connected) setConn(null); }), []);

  return (
    <section className="studio">
      <div className="section-head">
        <h2>Studio</h2>
        <p className="muted">Ta guitare branchée sur la carte son, avec des effets, une batterie, un looper et l’enregistrement. Mets un casque.</p>
      </div>
      <InputPanel conn={conn} setConn={setConn} />
      <FxBoard guitar={guitar} bpm={bpm} connected={!!conn} fr={fr} />
      <DrumLooper conn={conn} bpm={bpm} setBpm={setBpm} />
    </section>
  );
}
