import { useEffect, useRef, useState } from 'react';
import { useStored } from '../store.js';
import { detectPitch } from '../audio.js';
import { noteName } from '../music.js';
import { PRESETS } from './presets.js';
import { MODELS, CABS, IRS, IR_SETS, IR_CREDIT, cabKey } from './amps.js';
import * as E from './engine.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const polar = (cx, cy, r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
function arc(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

// Bouton rond : glisser vers le haut ou le bas, flèches du clavier, double-clic = valeur par défaut
export function Dial({ id, label, value, min, max, step = 0.01, def, fmt, onChange, size = 76, disabled }) {
  const drag = useRef(null);
  const t = (value - min) / (max - min);
  const ang = -135 + 270 * t;
  const set = (v) => onChange(clamp(Math.round(v / step) * step, min, max));
  const k = (max - min) / 20;
  const c = size / 2;
  const [px, py] = polar(c, c, size * 0.27, ang);
  return (
    <div className={'dial' + (disabled ? ' off' : '')}>
      <div
        id={id}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={fmt(value)}
        aria-disabled={disabled || undefined}
        className="dial-face"
        style={{ width: size, height: size }}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, v: value };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          set(d.v + ((d.y - e.clientY) / 160) * (max - min));
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onDoubleClick={() => def != null && !disabled && set(def)}
        onKeyDown={(e) => {
          if (disabled) return;
          const m = { ArrowUp: k, ArrowRight: k, ArrowDown: -k, ArrowLeft: -k, PageUp: k * 4, PageDown: -k * 4 }[e.key];
          if (m) { e.preventDefault(); set(value + m); }
          if (e.key === 'Home') { e.preventDefault(); set(min); }
          if (e.key === 'End') { e.preventDefault(); set(max); }
        }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
          <path d={arc(c, c, size * 0.45, -135, 135)} className="dial-track" />
          {t > 0.005 && <path d={arc(c, c, size * 0.45, -135, ang)} className="dial-val" />}
          <circle cx={c} cy={c} r={size * 0.35} className="dial-cap" />
          <line x1={c} y1={c} x2={px} y2={py} className="dial-ptr" />
        </svg>
      </div>
      <span className="dial-label">{label}</span>
      <b className="dial-num">{fmt(value)}</b>
    </div>
  );
}

const pct = (v) => Math.round(v * 100) + '';
const ten = (v) => (Math.round(v * 100) / 10).toLocaleString('fr-FR');
const WH = [[-12, '−1 oct.'], [-5, '−4te'], [7, '+5te'], [12, '+1 oct.']];

function Tuner({ fr }) {
  const [r, setR] = useState(null);
  useEffect(() => {
    const id = setInterval(() => {
      const t = E.readTunerInput();
      if (!t) return;
      const f = detectPitch(t.buf.subarray(2048), t.sr);
      if (f < 60 || f > 1400) { setR((x) => (x && Date.now() - x.at < 1200 ? x : null)); return; }
      const m = 69 + 12 * Math.log2(f / 440);
      const n = Math.round(m);
      setR({ n, cents: Math.round((m - n) * 100), f, at: Date.now() });
    }, 90);
    return () => clearInterval(id);
  }, []);
  const ok = r && Math.abs(r.cents) <= 5;
  return (
    <div className={'amp-tuner' + (ok ? ' ok' : '')} aria-live="polite">
      <b className="amp-tuner-note">{r ? noteName(r.n, fr) : '–'}</b>
      <div className="amp-tuner-scale" aria-hidden="true">
        <i className="mid" />
        {r && <span style={{ left: 50 + clamp(r.cents, -50, 50) + '%' }} />}
      </div>
      <span className="small">
        {!r ? 'Joue une corde à vide' : ok ? 'Juste !' : r.cents < 0 ? `Trop bas de ${-r.cents} cents : tends la corde` : `Trop haut de ${r.cents} cents : détends la corde`}
      </span>
    </div>
  );
}

function IrPicker({ cab, setCab, connected }) {
  const [ir, setIr] = useStored('studio-ir', null);
  const [msg, setMsg] = useState('');
  const file = useRef(null);
  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg('');
    try {
      const ab = await f.arrayBuffer();
      const info = await E.loadIR(ab);
      if (info.seconds > 3) setMsg('Ce fichier est long pour une IR (plus de 3 s) : le son risque d’avoir de l’écho.');
      // on garde l'IR sur l'appareil si elle n'est pas trop lourde
      if (ab.byteLength < 1_500_000) {
        let bin = '';
        const u8 = new Uint8Array(ab);
        for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        setIr({ name: f.name, b64: btoa(bin) });
      } else {
        setIr({ name: f.name, b64: null });
        setMsg('Fichier trop lourd pour être gardé : il faudra le recharger la prochaine fois.');
      }
      setCab('ir');
    } catch {
      setMsg('Impossible de lire ce fichier. Choisis un fichier audio .wav.');
    }
  }
  // recharge l'IR gardée quand on en a besoin
  useEffect(() => {
    if (cab !== 'ir' || !connected || E.hasIR() || !ir?.b64) return;
    const bin = atob(ir.b64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    E.loadIR(u8.buffer).catch(() => setMsg('L’IR gardée n’a pas pu être relue : recharge-la.'));
  }, [cab, connected, ir]);
  return (
    <div className="ir">
      <input ref={file} type="file" accept=".wav,audio/wav,audio/*" hidden onChange={pick} />
      <button type="button" id="ir-load" className="small-btn" onClick={() => file.current.click()}>Charger une IR (.wav)</button>
      {ir && <span className="muted small">IR : {ir.name}</span>}
      {msg && <span className="warn small">{msg}</span>}
    </div>
  );
}

export default function Amp({ f, upd, setFx, guitar, connected, fr }) {
  const elec = guitar.id === 'electrique';
  const [tuner, setTuner] = useState(false);
  const m = MODELS[f.amp.model] ?? MODELS.plexi;
  const strip = useRef(null);
  useEffect(() => {
    // garde l'ampli choisi visible dans la bande défilante
    const el = strip.current?.querySelector('[aria-pressed=true]');
    const box = strip.current;
    if (el && box) box.scrollTo({ left: el.offsetLeft - box.offsetLeft - 8, behavior: 'smooth' });
  }, [f.amp.model]);
  const ampSet = (key) => upd('amp', key);
  const revb = (v) => setFx((cur) => ({ ...cur, preset: 'perso', reverb: { ...cur.reverb, mix: v, on: v > 0.01 } }));
  const styles = PRESETS.filter((p) => (elec ? p.id !== 'acoustique' : !['metal', 'grunge', 'rock', 'solo'].includes(p.id)));
  const pedals = [
    ['comp', 'Compresseur', f.comp.on, <Dial key="d" id="amp-comp" label="Intensité" value={-f.comp.th} min={10} max={50} step={1} def={28} fmt={(v) => v} onChange={(v) => upd('comp', 'th')(-v)} size={56} disabled={!f.comp.on} />],
    ['drive', 'Overdrive', f.drive.on, <Dial key="d" id="amp-od" label="Gain" value={f.drive.gain} min={0} max={1} def={0.3} fmt={ten} onChange={upd('drive', 'gain')} size={56} disabled={!f.drive.on} />],
    ['whammy', 'Whammy', f.whammy.on, (
      <div key="d" className="wh">
        <div className="wh-pick" role="group" aria-label="Transposition du whammy">
          {WH.map(([s2, n]) => <button type="button" key={s2} id={'wh-' + s2} aria-pressed={f.whammy.semi === s2} onClick={() => upd('whammy', 'semi')(s2)}>{n}</button>)}
        </div>
        <Dial id="amp-wh-mix" label="Dosage" value={f.whammy.mix} min={0} max={1} def={0.5} fmt={pct} onChange={upd('whammy', 'mix')} size={56} disabled={!f.whammy.on} />
      </div>
    )],
    ['phaser', 'Phaser', f.phaser.on, <Dial key="d" id="amp-ph" label="Vitesse" value={f.phaser.rate} min={0} max={1} def={0.3} fmt={pct} onChange={upd('phaser', 'rate')} size={56} disabled={!f.phaser.on} />],
    ['chorus', 'Chorus', f.chorus.on, <Dial key="d" id="amp-ch" label="Dosage" value={f.chorus.mix} min={0} max={1} def={0.5} fmt={pct} onChange={upd('chorus', 'mix')} size={56} disabled={!f.chorus.on} />],
    ['delay', 'Delay', f.delay.on, <Dial key="d" id="amp-dl" label="Répétitions" value={f.delay.fb} min={0} max={0.85} def={0.3} fmt={pct} onChange={upd('delay', 'fb')} size={56} disabled={!f.delay.on} />],
  ];

  return (
    <div className="amp-wrap">
      <div>
        <h4 className="amp-h">Styles</h4>
        <div className="style-tiles" role="group" aria-label="Styles de son">
          {styles.map((p) => (
            <button type="button" key={p.id} id={'style-' + p.id} aria-pressed={f.preset === p.id} onClick={() => setFx(structuredClone(p.fx))}>
              <b>{p.name}</b><span>{p.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="amp-h">Amplis</h4>
        <div ref={strip} className="models scroll" role="group" aria-label="Modèle d’ampli">
          {Object.entries(MODELS).map(([id, mo]) => (
            <button type="button" key={id} id={'model-' + id} className={'model look-' + mo.look} aria-pressed={f.amp.model === id} onClick={() => ampSet('model')(id)}>
              <span className="model-plate" aria-hidden="true" />
              <b>{mo.name}</b>
              <span>{id === 'acoustic' ? 'Préampli d’électro-acoustique' : 'Inspiré du ' + mo.insp}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={'amp look-' + m.look}>
        <div className="amp-top">
          <span className={'amp-led' + (connected ? ' on' : '')} aria-hidden="true" />
          <span className="amp-name">{m.name}</span>
          <span className="amp-style">{m.look === 'acoustic' ? '' : 'inspiré du ' + m.insp + (m.era ? ' · ' + m.era : '')}</span>
          <button type="button" id="amp-tuner" className="amp-tbtn" aria-pressed={tuner} onClick={() => setTuner(!tuner)} disabled={!connected}>Accordeur</button>
        </div>
        {tuner && connected && <Tuner fr={fr} />}
        <div className="amp-knobs">
          <Dial id="amp-gain" label="Gain" value={f.amp.gain} min={0} max={1} def={0.5} fmt={ten} onChange={ampSet('gain')} disabled={!m.stages.length} />
          <Dial id="amp-low" label="Graves" value={f.amp.bass} min={0} max={1} def={0.5} fmt={ten} onChange={ampSet('bass')} />
          <Dial id="amp-mid" label="Médiums" value={f.amp.mid} min={0} max={1} def={0.5} fmt={ten} onChange={ampSet('mid')} />
          <Dial id="amp-high" label="Aigus" value={f.amp.treble} min={0} max={1} def={0.5} fmt={ten} onChange={ampSet('treble')} />
          <Dial id="amp-pres" label="Présence" value={f.amp.presence} min={0} max={1} def={0.5} fmt={ten} onChange={ampSet('presence')} />
          <Dial id="amp-rev" label="Réverb" value={f.reverb.on ? f.reverb.mix : 0} min={0} max={1} def={0.2} fmt={ten} onChange={revb} />
          <Dial id="amp-vol" label="Volume" value={f.vol} min={0} max={1.5} def={0.8} fmt={ten} onChange={upd('vol')} />
        </div>
        <div className="amp-cab">
          <label className="field inline">Baffle
            <select id="amp-cab" value={IRS[cabKey(f.amp.cab)] ? cabKey(f.amp.cab) : f.amp.cab} onChange={(e) => ampSet('cab')(e.target.value)}>
              <option value="auto">{m.ir ? 'D’origine : ' + IRS[m.ir].name : 'Aucun (acoustique)'}</option>
              {IR_SETS.map((set) => (
                <optgroup key={set} label={set}>
                  {Object.values(IRS).filter((x) => x.set === set).map((x) => <option key={x.key} value={x.key}>{x.name} — {x.detail}</option>)}
                </optgroup>
              ))}
              <optgroup label="Autres choix">
                {m.cab && <option value="sim">Simulation simple ({CABS[m.cab].name})</option>}
                <option value="off">Sans baffle</option>
                <option value="ir">Mon IR</option>
              </optgroup>
            </select>
          </label>
          {f.amp.cab === 'ir' && <IrPicker cab={f.amp.cab} setCab={ampSet('cab')} connected={connected} />}
        </div>
        {f.amp.cab === 'ir' && !E.hasIR() && <p className="amp-note small">Clique sur « Charger une IR » pour choisir ton fichier .wav ; en attendant, une simulation simple reste active.</p>}
        {((f.amp.cab === 'auto' && m.ir) || IRS[cabKey(f.amp.cab)]) && (
          <p className="amp-note small">✓ Baffle chargé automatiquement · <a href="https://darwinscat.com/audio-tools/guitar-cab-builder" target="_blank" rel="noreferrer">{IR_CREDIT}</a></p>
        )}
      </div>

      <div>
        <h4 className="amp-h">Pédales</h4>
        <div className="pedals">
          {pedals.map(([id, name, on, body]) => (
            <div key={id} className={'stomp' + (on ? ' on' : '')}>
              <div className="stomp-head">
                <span className="stomp-led" aria-hidden="true" />
                <b>{name}</b>
              </div>
              {body}
              <button type="button" id={'stomp-' + id} className="foot" aria-pressed={on} aria-label={(on ? 'Couper ' : 'Allumer ') + name}
                onClick={() => upd(id, 'on')(!on)}>{on ? 'ON' : 'OFF'}</button>
            </div>
          ))}
        </div>
      </div>
      {f.whammy.on && !E.hasWhammy() && connected && <p className="warn small">Le whammy ne marche pas dans ce navigateur.</p>}
    </div>
  );
}
