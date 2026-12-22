import { REVERBS, REV, REV_GROUPS, revKey, REV_CREDIT } from './reverbs.js';
import { useEffect, useRef, useState } from 'react';
import { useStored } from '../store.js';
import { detectPitch } from '../audio.js';
import { noteName } from '../music.js';
import { PRESETS } from './presets.js';
import { MODELS, CABS, IRS, IR_SETS, IR_CREDIT, cabKey } from './amps.js';
import * as E from './engine.js';
import KnobArt from './KnobArt.jsx';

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
export function Dial({ id, label, value, min, max, step = 0.01, def, fmt, onChange, size = 76, disabled, kind, ink, ticks = true }) {
  const drag = useRef(null);
  const t = (value - min) / (max - min);
  const ang = -135 + 270 * t;
  const set = (v) => onChange(clamp(Math.round(v / step) * step, min, max));
  const k = (max - min) / 20;
  const c = size / 2;
  const [px, py] = polar(c, c, size * 0.27, ang);
  return (
    <div className={'dial' + (disabled ? ' off' : '') + (kind ? ' real' : '')}>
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
        {kind ? <KnobArt kind={kind} size={size} ang={ang} ink={ink} ticks={ticks} off={disabled} /> : (
          <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
            <path d={arc(c, c, size * 0.45, -135, 135)} className="dial-track" />
            {t > 0.005 && <path d={arc(c, c, size * 0.45, -135, ang)} className="dial-val" />}
            <circle cx={c} cy={c} r={size * 0.35} className="dial-cap" />
            <line x1={c} y1={c} x2={px} y2={py} className="dial-ptr" />
          </svg>
        )}
      </div>
      <span className="dial-label">{label}</span>
      <b className="dial-num">{fmt(value)}</b>
    </div>
  );
}

const pct = (v) => Math.round(v * 100) + '';
const ten = (v) => (Math.round(v * 100) / 10).toLocaleString('fr-FR');
const WH = [[-12, '−1 oct.'], [-5, '−4te'], [7, '+5te'], [12, '+1 oct.']];

// Accordeur façon écran : demi-cercle avec aiguille
function TunerCard({ fr, connected }) {
  const [on, setOn] = useState(true);
  const [r, setR] = useState(null);
  useEffect(() => {
    if (!on || !connected) { setR(null); return undefined; }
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
  }, [on, connected]);
  const ok = r && Math.abs(r.cents) <= 5;
  const a = r ? clamp(r.cents, -50, 50) * 1.8 : 0; // ±90°
  return (
    <div className={'scr-card tuner-card' + (ok ? ' ok' : '')} aria-live="polite">
      <div className="scr-title">Accordeur</div>
      <svg viewBox="0 0 160 92" className="tuner-gauge" aria-hidden="true">
        <path d="M14 84 A66 66 0 0 1 146 84" className="tg-track" />
        <path d="M74 19 A66 66 0 0 1 86 19" className="tg-ok" />
        {r && <g transform={`rotate(${a} 80 84)`}><line x1="80" y1="84" x2="80" y2="26" className="tg-needle" /><circle cx="80" cy="26" r="5" className="tg-tip" /></g>}
        <circle cx="80" cy="84" r="4" className="tg-hub" />
      </svg>
      <b className="tuner-note">{r ? noteName(r.n, fr) : '–'}</b>
      <span className="tuner-hz">{r ? Math.round(r.f) + ' Hz' : connected ? 'Joue une corde' : 'Guitare débranchée'}</span>
      <label className="scr-switch"><span>Off</span>
        <button type="button" id="amp-tuner" role="switch" aria-checked={on} aria-label="Accordeur" onClick={() => setOn(!on)}><i /></button>
        <span>On</span></label>
      {r && !ok && <span className="tuner-hint">{r.cents < 0 ? 'Trop bas : tends la corde' : 'Trop haut : détends la corde'}</span>}
      {ok && <span className="tuner-hint">Juste !</span>}
    </div>
  );
}

// Molette des styles : le style choisi au centre, en grand
function StyleWheel({ styles: base, value, onPick }) {
  const box = useRef(null);
  const perso = !base.some((p) => p.id === value);
  const styles = perso ? [{ id: value || 'perso', name: 'Perso', desc: 'Tes propres réglages, gardés sur cet appareil', perso: true }, ...base] : base;
  const idx = Math.max(0, styles.findIndex((p) => p.id === value));
  useEffect(() => {
    const el = box.current?.children[idx];
    if (el) box.current.scrollTo({ top: el.offsetTop - box.current.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
  }, [idx]);
  const go = (d) => { const p = base[(base.findIndex((x) => x.id === value) + d + base.length) % base.length] ?? base[0]; onPick(p); };
  return (
    <div className="scr-card wheel-card">
      <button type="button" className="wheel-arrow up" aria-label="Style précédent" onClick={() => go(-1)}>▲</button>
      <div className="wheel" ref={box} role="listbox" aria-label="Styles de son">
        {styles.map((p, i) => (
          <button type="button" role="option" key={p.id} id={'style-' + p.id} aria-selected={p.id === value} aria-pressed={p.id === value}
            className={'wheel-item d' + Math.min(3, Math.abs(i - idx))} onClick={() => !p.perso && onPick(p)}>{p.name}</button>
        ))}
      </div>
      <button type="button" className="wheel-arrow down" aria-label="Style suivant" onClick={() => go(1)}>▼</button>
      <p className="wheel-desc">{styles[idx]?.desc}</p>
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
  const knobs = [
    ['amp-gain', 'Gain', f.amp.gain, ampSet('gain'), 0.5, 1, !m.stages.length],
    ['amp-low', 'Graves', f.amp.bass, ampSet('bass'), 0.5],
    ['amp-mid', 'Médiums', f.amp.mid, ampSet('mid'), 0.5],
    ['amp-high', 'Aigus', f.amp.treble, ampSet('treble'), 0.5],
    ['amp-pres', 'Présence', f.amp.presence, ampSet('presence'), 0.5],
    ['amp-rev', 'Réverb', f.reverb.on ? f.reverb.mix : 0, revb, 0.2],
    ['amp-vol', 'Volume', f.vol, upd('vol'), 0.8, 1.5],
  ];
  // pédales compactes : [id, nom, sous-titre, boutons]
  const K = (id, label, value, min, max, step, def, fmt, onChange) => ({ id, label, value, min, max, step, def, fmt, onChange });
  const rk = revKey(f.reverb.type, f.amp.model);
  const whIdx = Math.max(0, WH.findIndex(([v]) => v === f.whammy.semi));
  const pedals = [
    ['comp', 'Sustain', 'Compresseur', [K('amp-comp', 'Level', -f.comp.th, 10, 50, 1, 28, (v) => v, (v) => upd('comp', 'th')(-v))]],
    ['drive', 'Overdrive', 'Tube drive', [K('amp-od', 'Drive', f.drive.gain, 0, 1, 0.01, 0.3, ten, upd('drive', 'gain')), K('amp-od-tone', 'Tone', f.drive.tone, 0, 1, 0.01, 0.6, ten, upd('drive', 'tone'))]],
    ['whammy', 'Whammy', 'Pitch shifter', [K('amp-wh-int', 'Pitch', whIdx, 0, 3, 1, 0, (v) => WH[v][1], (v) => upd('whammy', 'semi')(WH[v][0])), K('amp-wh-mix', 'Mix', f.whammy.mix, 0, 1, 0.01, 0.5, ten, upd('whammy', 'mix'))]],
    ['phaser', 'Phaser', 'Six étages', [K('amp-ph', 'Rate', f.phaser.rate, 0, 1, 0.01, 0.3, ten, upd('phaser', 'rate')), K('amp-ph-mix', 'Depth', f.phaser.mix, 0, 1, 0.01, 0.6, ten, upd('phaser', 'mix'))]],
    ['chorus', 'Chorus', 'Ensemble', [K('amp-ch-rate', 'Rate', f.chorus.rate, 0, 1, 0.01, 0.3, ten, upd('chorus', 'rate')), K('amp-ch', 'Depth', f.chorus.mix, 0, 1, 0.01, 0.5, ten, upd('chorus', 'mix'))]],
    ['delay', 'Delay', 'Echo', [K('amp-dl-time', 'Time', f.delay.time, 0.05, 1.2, 0.01, 0.36, (v) => Math.round(v * 1000) + ' ms', upd('delay', 'time')), K('amp-dl', 'Repeat', f.delay.fb, 0, 0.85, 0.01, 0.3, ten, upd('delay', 'fb'))]],
    ['reverb', 'Réverb', REV[rk].group === 'Simple' ? 'Calculée' : REV[rk].name, [K('amp-rv-mix', 'Level', f.reverb.mix, 0, 1, 0.01, 0.2, ten, upd('reverb', 'mix'))], (
      <select id="rev-type" className="cp-select" aria-label="Type de réverb" value={f.reverb.type ?? 'auto'} onChange={(e) => upd('reverb', 'type')(e.target.value)}>
        <option value="auto">Auto : {REV[revKey('auto', f.amp.model)].name}</option>
        {REV_GROUPS.map((g) => (
          <optgroup key={g} label={g}>
            {REVERBS.filter((r) => r.group === g).map((r) => <option key={r.key} value={r.key} title={r.detail}>{r.name}</option>)}
          </optgroup>
        ))}
      </select>
    )],
  ];

  return (
    <div className="rack">
      <div className="screen">
        <TunerCard fr={fr} connected={connected} />
        <StyleWheel styles={styles} value={f.preset} onPick={(p) => setFx(structuredClone(p.fx))} />
        <div className="scr-card info-card">
          <div className="scr-title">Ampli</div>
          <b className="info-model">{m.name}</b>
          <span className="info-insp">{m.look === 'acoustic' ? 'Préampli d’électro-acoustique' : 'Inspiré du ' + m.insp}</span>
          <label className="scr-field">Baffle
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
          {f.amp.cab === 'ir' && !E.hasIR() && <span className="info-note">Charge ton fichier .wav ; en attendant, simulation simple.</span>}
          {((f.amp.cab === 'auto' && m.ir) || IRS[cabKey(f.amp.cab)]) && (
            <span className="info-note">✓ Baffle chargé · <a href="https://darwinscat.com/audio-tools/guitar-cab-builder" target="_blank" rel="noreferrer">{IR_CREDIT}</a></span>
          )}
          {f.reverb.on && rk !== 'synth' && <span className="info-note">Réverb : {REV[rk].name} · <a href="https://github.com/andigamesandmusic/reverb.js" target="_blank" rel="noreferrer">{REV_CREDIT}</a></span>}
        </div>
      </div>

      <div className="rack-tabs scroll" ref={strip} role="group" aria-label="Modèle d’ampli">
        <span className={'rack-led' + (connected ? ' on' : '')} aria-hidden="true" />
        {Object.entries(MODELS).map(([id, mo]) => (
          <button type="button" key={id} id={'model-' + id} aria-pressed={f.amp.model === id} onClick={() => ampSet('model')(id)}>{mo.name}</button>
        ))}
      </div>

      <div className="rack-unit">
        <span className="rack-ear l" aria-hidden="true"><i /><i /></span>
        <span className="rack-ear r" aria-hidden="true"><i /><i /></span>
        <div className="rack-face">
          <div className="rack-knobs">
            {knobs.map(([id, label, value, onChange, def, max, dis]) => (
              <Dial key={id} id={id} label={label} value={value} min={0} max={max ?? 1} def={def} fmt={ten} onChange={onChange}
                size={92} kind="glow" disabled={dis} />
            ))}
          </div>
          <div className="neon-plate"><span>{m.name}</span></div>
        </div>
      </div>

      <div className="pedalboard">
        {pedals.map(([id, name, sub, ks, extra]) => {
          const on = f[id].on;
          return (
            <div key={id} className={'cpedal c-' + id + (on ? ' on' : '')}>
              <div className="cp-body">
                <span className="cp-jack l" aria-hidden="true" /><span className="cp-jack r" aria-hidden="true" />
                <span className="cp-led" aria-hidden="true" />
                <div className={'cp-knobs n' + ks.length}>
                  {ks.map((k) => <Dial key={k.id} {...k} size={54} kind="pedal" ticks={false} />)}
                </div>
                {extra}
                <div className="cp-name"><b>{name}</b><small>{sub}</small></div>
              </div>
              <button type="button" id={'stomp-' + id} className="cp-pad" aria-pressed={on} aria-label={(on ? 'Couper ' : 'Allumer ') + name}
                onClick={() => upd(id, 'on')(!on)}><span className="cp-rubber" /></button>
            </div>
          );
        })}
      </div>
      {f.whammy.on && !E.hasWhammy() && connected && <p className="warn small">Le whammy ne marche pas dans ce navigateur.</p>}
    </div>
  );
}
