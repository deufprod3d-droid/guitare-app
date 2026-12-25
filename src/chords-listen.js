// Reconnaissance d'accords : spectre → énergie de chaque note → comparaison avec des modèles d'accords.
import { useEffect, useRef, useState } from 'react';
import { ac } from './audio.js';
import { NOTES_EN, NOTES_FR, TUNING, chordNotes } from './music.js';
import * as E from './studio/engine.js';

const LO = 38;   // Ré grave (accordages abaissés)
const HI = 90;
const freq = (m) => 440 * 2 ** ((m - 69) / 12);

// types d'accords : intervalles depuis la fondamentale
export const TYPES = [
  { id: '', iv: [0, 4, 7], fr: 'majeur' },
  { id: 'm', iv: [0, 3, 7], fr: 'mineur' },
  { id: '7', iv: [0, 4, 7, 10], fr: 'septième' },
  { id: 'm7', iv: [0, 3, 7, 10], fr: 'mineur 7' },
  { id: 'maj7', iv: [0, 4, 7, 11], fr: 'majeur 7' },
  { id: 'sus2', iv: [0, 2, 7], fr: 'sus2' },
  { id: 'sus4', iv: [0, 5, 7], fr: 'sus4' },
  { id: 'add9', iv: [0, 2, 4, 7], fr: 'add9' },
  { id: '5', iv: [0, 7], fr: '5 (power chord)' },
  { id: 'dim', iv: [0, 3, 6], fr: 'diminué' },
];
const HARM = [1, 2, 3, 4, 5, 6].map((h) => [Math.round(12 * Math.log2(h)), 1 / h]);

// profil « 12 notes » attendu pour un accord, harmoniques comprises
function chromaOf(pcs) {
  const v = new Float32Array(12);
  pcs.forEach((p) => HARM.forEach(([st, w]) => { v[(p + st) % 12] += w; }));
  return v;
}
const cos = (a, b) => {
  let ab = 0; let aa = 0; let bb = 0;
  for (let i = 0; i < a.length; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return ab / (Math.sqrt(aa * bb) + 1e-12);
};
const TEMPLATES = [];
for (let r = 0; r < 12; r++) for (const t of TYPES) TEMPLATES.push({ root: r, type: t, v: chromaOf(t.iv.map((i) => (r + i) % 12)) });

export const chordLabel = (root, type, fr) => (fr ? NOTES_FR : NOTES_EN)[root] + (fr ? (type.id === '' ? '' : type.id === 'm' ? 'm' : type.id) : type.id);
export const chordFr = (root, type) => `${NOTES_FR[root]} ${type.fr}`;

// nom d'un accord de la bibliothèque → { root, type }
const ROOTS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function parseName(name) {
  const m = name.match(/^([A-G][#b]?)(.*)$/);
  if (!m) return null;
  const type = TYPES.find((t) => t.id === m[2]);
  return type ? { root: ROOTS[m[1]], type } : null;
}

// énergie de chaque note (amplitude crête autour de sa fréquence, bruit de fond retiré)
export function noteEnergy(db, sr, fftSize) {
  const binHz = sr / fftSize;
  const e = new Float32Array(HI + 1);
  for (let m = LO; m <= HI; m++) {
    const f = freq(m);
    const a = Math.max(1, Math.floor((f * 2 ** (-0.45 / 12)) / binHz));
    const b = Math.min(db.length - 1, Math.ceil((f * 2 ** (0.45 / 12)) / binHz));
    let mx = -200;
    for (let k = a; k <= b; k++) if (db[k] > mx) mx = db[k];
    e[m] = 10 ** (mx / 20);
  }
  const vals = [...e.slice(LO)].sort((x, y) => x - y);
  const floor = vals[Math.floor(vals.length * 0.4)] * 1.6;
  for (let m = LO; m <= HI; m++) e[m] = Math.sqrt(Math.max(0, e[m] - floor));
  return e;
}

// analyse : meilleur accord, et vérification d'un accord visé
export function analyse(e, target) {
  const ch = new Float32Array(12);
  let max = 0;
  let bass = -1;
  for (let m = LO; m <= HI; m++) { ch[m % 12] += e[m]; if (e[m] > max) max = e[m]; }
  if (max <= 0) return null;
  for (let m = LO; m <= HI; m++) if (e[m] > max * 0.35) { bass = m % 12; break; }
  const ranked = TEMPLATES.map((t) => {
    let s = cos(ch, t.v);
    if (t.root === bass) s += 0.04;          // la note la plus grave est souvent la fondamentale
    if (t.type.iv.length > 3) s -= 0.025;    // préfère l'accord le plus simple à score égal
    return { ...t, s };
  }).sort((a, b) => b.s - a.s);
  const best = ranked[0];
  const res = { root: best.root, type: best.type, score: best.s, second: ranked[1] };
  if (target) {
    const want = parseName(target.name);
    const notes = chordNotes(target);
    const tv = chromaOf(notes.map((n) => n % 12));
    res.match = cos(ch, tv);
    res.same = !!want && want.root === best.root && want.type.id === best.type.id;
    // si l'accord visé est presque aussi probable, on le retient
    if (!res.same && want) {
      const w = ranked.find((t) => t.root === want.root && t.type.id === want.type.id);
      if (w && best.s - w.s < 0.015) { res.same = true; res.root = w.root; res.type = w.type; }
    }
    // cordes : la note de chaque corde jouée est-elle entendue ? les cordes « × » sonnent-elles ?
    res.strings = target.frets.map((f, i) => {
      if (f < 0) {
        const open = TUNING[i];
        // une corde à vide qui coïncide avec une harmonique d'une note jouée ne peut pas être jugée
        const masked = notes.some((n) => [0, 12, 19, 24, 28, 31, 34, 36].includes(open - n));
        return { s: i, mute: true, bad: !masked && e[open] > max * 0.45 };
      }
      const n = TUNING[i] + f;
      const lvl = Math.max(e[n], 0.7 * (e[n + 12] ?? 0));
      return { s: i, n, ok: lvl > max * 0.12 };
    });
  }
  return res;
}

// écoute : micro, ou entrée du Studio si la guitare y est branchée
export function useChordListen(onResult) {
  const [status, setStatus] = useState('off');
  const cb = useRef(onResult);
  cb.current = onResult;
  const halt = useRef(null);
  function stop() { halt.current?.(); halt.current = null; setStatus('off'); }
  async function start() {
    stop();
    let an; let sr; let release = () => {}; let src;
    const tap = E.getStatus().connected ? E.inputAnalyser(16384) : null;
    if (tap) { ({ an, sr, release } = tap); src = 'studio'; } else {
      try {
        const c = ac();
        if (c.state !== 'running') await c.resume();
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        an = c.createAnalyser(); an.fftSize = 16384; sr = c.sampleRate;
        const node = c.createMediaStreamSource(s); node.connect(an);
        release = () => { node.disconnect(); s.getTracks().forEach((t) => t.stop()); };
        src = 'mic';
      } catch { setStatus('error'); return; }
    }
    an.smoothingTimeConstant = 0.6;
    const db = new Float32Array(an.frequencyBinCount);
    const td = new Float32Array(2048);
    const id = setInterval(() => {
      an.getFloatTimeDomainData(td);
      let sum = 0;
      for (let i = 0; i < td.length; i++) sum += td[i] * td[i];
      const rms = Math.sqrt(sum / td.length);
      an.getFloatFrequencyData(db);
      cb.current({ rms, e: rms > 0.002 ? noteEnergy(db, sr, an.fftSize) : null });
    }, 120);
    halt.current = () => { clearInterval(id); release(); };
    setStatus(src);
  }
  useEffect(() => () => halt.current?.(), []);
  return { status, start, stop };
}
