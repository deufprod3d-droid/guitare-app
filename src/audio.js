import { useEffect, useRef, useState } from 'react';
import { freqOf } from './music.js';

let ctx = null;
let out = null;   // entrée commune de tous les sons de guitare
let tone = null;  // filtre final
let drive = null; // chaîne de saturation
let voice = 'acoustic'; // acoustic | clean | drive

// Saturation façon ampli : distorsion douce, puis filtres qui imitent un baffle.
function makeDrive(c) {
  const pre = c.createGain();
  pre.gain.value = 6;
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 110;
  const sh = c.createWaveShaper();
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(3 * x); }
  sh.curve = curve;
  sh.oversample = '4x';
  const cab = c.createBiquadFilter();
  cab.type = 'lowpass';
  cab.frequency.value = 3200;
  cab.Q.value = 0.9;
  const mid = c.createBiquadFilter();
  mid.type = 'peaking';
  mid.frequency.value = 900;
  mid.gain.value = 3;
  const post = c.createGain();
  post.gain.value = 0.22;
  pre.connect(hp).connect(sh).connect(mid).connect(cab).connect(post);
  return { input: pre, output: post };
}

function route() {
  if (!ctx) return;
  out.disconnect();
  drive.output.disconnect();
  tone.frequency.value = voice === 'acoustic' ? 4500 : voice === 'clean' ? 3800 : 6000;
  if (voice === 'drive') { out.connect(drive.input); drive.output.connect(tone); } else out.connect(tone);
}

export function setVoice(v) {
  voice = v;
  route();
}

// Le contexte audio doit être créé ou relancé depuis un clic.
export function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 4500;
    const comp = ctx.createDynamicsCompressor();
    tone.connect(comp).connect(ctx.destination);
    out = ctx.createGain();
    drive = makeDrive(ctx);
    route();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Corde pincée par synthèse Karplus-Strong ; le playbackRate corrige
// l'arrondi de la période pour une hauteur exacte (utile pour accorder).
const cache = new Map();
function stringBuffer(f) {
  const c = ac();
  const sr = c.sampleRate;
  const period = Math.max(2, Math.round(sr / f));
  if (cache.has(period)) return { buf: cache.get(period), f0: sr / period };
  const n = Math.floor(sr * 3);
  const buf = c.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  const ring = new Float32Array(period);
  let prev = 0;
  for (let i = 0; i < period; i++) {
    const r = Math.random() * 2 - 1;
    prev = prev * 0.5 + r * 0.5; // bruit adouci : attaque plus chaude
    ring[i] = prev;
  }
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const nx = (idx + 1) % period;
    const v = ring[idx];
    d[i] = v;
    ring[idx] = 0.4985 * (v + ring[nx]);
    idx = nx;
  }
  cache.set(period, buf);
  return { buf, f0: sr / period };
}

// dur : coupe la note (palm mute, notes étouffées)
export function pluck(midi, when = 0, vol = 0.5, dur = 0) {
  const c = ac();
  const f = freqOf(midi);
  const { buf, f0 } = stringBuffer(f);
  const s = c.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = f / f0;
  const g = c.createGain();
  const t = when || c.currentTime;
  const v = voice === 'acoustic' ? vol : vol * 0.85;
  g.gain.setValueAtTime(v, t);
  s.connect(g);
  if (dur) {
    // étouffé : moins d'aigus et extinction rapide
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    g.connect(lp).connect(out);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.4, dur * 0.25);
    s.start(t);
    s.stop(t + dur * 3);
  } else {
    g.connect(out);
    s.start(t);
  }
  return s; // permet d'arrêter une note déjà programmée
}

// Gratte un accord (vers le bas = grave → aigu)
export function strum(notes, down = true, when = 0, gap = 0.018, mute = false) {
  const t = when || ac().currentTime;
  const list = down ? notes : [...notes].reverse();
  const vol = (down ? 0.32 : 0.22) * (6 / Math.max(4, list.length));
  list.forEach((m, i) => pluck(m, t + i * (mute ? gap * 0.4 : gap), vol, mute ? 0.16 : 0));
}

export function arpeggio(notes, gap = 0.28) {
  const t = ac().currentTime;
  notes.forEach((m, i) => pluck(m, t + i * gap, 0.45));
}

export function click(when, accent = false) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.value = accent ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g).connect(c.destination);
  o.start(when);
  o.stop(when + 0.06);
}

// Métronome précis : les sons sont programmés à l'avance sur l'horloge audio,
// l'interface suit avec un léger setTimeout.
export function useMetronome(bpm, perBeat, onSchedule) {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const live = useRef({});
  live.current = { bpm, perBeat, onSchedule };

  useEffect(() => {
    if (!running) return undefined;
    const c = ac();
    let n = 0;
    let next = c.currentTime + 0.1;
    const timers = new Set();
    const id = setInterval(() => {
      while (next < c.currentTime + 0.12) {
        const s = n;
        const t = next;
        live.current.onSchedule?.(s, t);
        const to = setTimeout(() => { timers.delete(to); setStep(s); }, Math.max(0, (t - c.currentTime) * 1000));
        timers.add(to);
        n += 1;
        next += 60 / live.current.bpm / live.current.perBeat;
      }
    }, 25);
    return () => {
      clearInterval(id);
      timers.forEach(clearTimeout);
      setStep(-1);
    };
  }, [running]);

  return {
    running,
    step,
    toggle: () => { ac(); setRunning((r) => !r); },
    stop: () => setRunning(false),
  };
}

// Détection de hauteur par autocorrélation (méthode ACF2+)
export function detectPitch(input, sr) {
  let size = input.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += input[i] * input[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const th = 0.2;
  for (let i = 0; i < size / 2; i++) if (Math.abs(input[i]) < th) { r1 = i; break; }
  for (let i = 1; i < size / 2; i++) if (Math.abs(input[size - i]) < th) { r2 = size - i; break; }
  const buf = input.slice(r1, r2);
  size = buf.length;

  const c = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    let sum = 0;
    for (let j = 0; j < size - i; j++) sum += buf[j] * buf[j + i];
    c[i] = sum;
  }
  let d = 0;
  while (d < size - 1 && c[d] > c[d + 1]) d++;
  let max = -1;
  let pos = -1;
  for (let i = d; i < size; i++) if (c[i] > max) { max = c[i]; pos = i; }
  if (pos <= 0 || pos >= size - 1) return -1;
  let t0 = pos;
  const a = (c[pos - 1] + c[pos + 1] - 2 * c[pos]) / 2;
  const b = (c[pos + 1] - c[pos - 1]) / 2;
  if (a) t0 -= b / (2 * a);
  return sr / t0;
}
