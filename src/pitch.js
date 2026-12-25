// Écoute de la guitare pour les exercices : entrée du Studio si elle est branchée, sinon le micro.
import { useEffect, useRef, useState } from 'react';
import { ac, detectPitch } from './audio.js';
import { midiOf } from './music.js';
import * as E from './studio/engine.js';

const work = new Float32Array(2048);

// onFrame({ midi, rms }) environ 20 fois par seconde ; midi = null quand aucune note n'est reconnue
export function usePitch(onFrame) {
  const [status, setStatus] = useState('off'); // off | mic | studio | error
  const cb = useRef(onFrame);
  cb.current = onFrame;
  const halt = useRef(null);

  function stop() {
    halt.current?.();
    halt.current = null;
    setStatus('off');
  }

  async function start() {
    stop();
    let read;
    let release = () => {};
    let src;
    if (E.getStatus().connected) {
      read = () => { const t = E.readTunerInput(); return t ? [t.buf.subarray(t.buf.length - 2048), t.sr] : null; };
      src = 'studio';
    } else {
      try {
        const c = ac();
        if (c.state !== 'running') await c.resume();
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const an = c.createAnalyser();
        an.fftSize = 2048;
        const node = c.createMediaStreamSource(s);
        node.connect(an);
        const buf = new Float32Array(2048);
        read = () => { an.getFloatTimeDomainData(buf); return [buf, c.sampleRate]; };
        release = () => { node.disconnect(); s.getTracks().forEach((t) => t.stop()); };
        src = 'mic';
      } catch {
        setStatus('error');
        return;
      }
    }
    const id = setInterval(() => {
      const r = read();
      if (!r) return;
      const [buf, sr] = r;
      let peak = 0;
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > peak) peak = a; sum += buf[i] * buf[i]; }
      const rms = Math.sqrt(sum / buf.length);
      // attaque : le dernier quart de la fenêtre est nettement plus fort que le premier
      const q = buf.length >> 2;
      let a0 = 0;
      let a1 = 0;
      for (let i = 0; i < q; i++) { a0 += buf[i] * buf[i]; a1 += buf[buf.length - q + i] * buf[buf.length - q + i]; }
      const rise = Math.sqrt(a1 / q) / (Math.sqrt(a0 / q) + 1e-6);
      let midi = null;
      // les signaux faibles (guitare branchée sans gain) sont remis à niveau avant l'analyse
      if (peak > 0.003) {
        const g = 0.5 / peak;
        for (let i = 0; i < buf.length; i++) work[i] = buf[i] * g;
        const f = detectPitch(work, sr);
        if (f > 60 && f < 1400) midi = midiOf(f);
      }
      cb.current({ midi, rms, rise });
    }, 50);
    halt.current = () => { clearInterval(id); release(); };
    setStatus(src);
  }

  useEffect(() => () => halt.current?.(), []);
  return { status, start, stop };
}

// Garde l'écoute active d'une étape à l'autre : keep.current = true tant qu'on ne l'a pas coupée
export function useKeepListening(listen, keep) {
  const was = useRef(false);
  const on = listen.status === 'mic' || listen.status === 'studio';
  useEffect(() => { if (keep?.current) listen.start(); }, []);
  useEffect(() => {
    if (keep && on !== was.current) keep.current = on;
    was.current = on;
  }, [on]);
}

// Juge : dit quand la bonne note est jouée, ou une mauvaise.
// Une même note rejouée doit être regrattée (attaque ou silence) pour compter.
export class Judge {
  constructor() { this.reset(); }
  reset() { this.cand = null; this.count = 0; this.armed = true; this.prev = null; this.last = null; this.wrong = null; this.quiet = 0; this.cool = 0; this.picked = false; }
  // targets : hauteurs MIDI acceptées ; renvoie 'hit', ['miss', note] ou null
  frame({ midi, rms, rise = 1 }, targets) {
    // nouvelle attaque : niveau qui bondit d'une mesure à l'autre, ou à l'intérieur de la fenêtre
    // juste après une note validée, la montée du son n'est pas un nouveau coup de médiator
    const attack = this.prev != null && this.cool <= 0 && rms > 0.002 && (rms > this.prev * 1.35 || rise > 1.6);
    this.prev = rms;
    if (this.cool > 0) this.cool--;
    if (attack) this.picked = true;
    if (midi == null) {
      // la note s'est vraiment arrêtée (plusieurs mesures de suite) : on peut rejouer la même
      this.cand = null; this.count = 0;
      if (++this.quiet >= 3) this.armed = true;
      return null;
    }
    this.quiet = 0;
    const n = Math.round(midi);
    if (Math.abs(midi - n) > 0.4) return null; // entre deux notes (glissé, corde pas juste)
    if (n === this.cand) this.count++; else { this.cand = n; this.count = 1; }
    if (!this.armed) {
      if (attack) { this.armed = true; this.count = 1; } // la note doit tenir après l'attaque
      else if (n !== this.last && this.count >= 2) this.armed = true;
      else return null;
    }
    if (this.count < 3) return null;
    if (targets.includes(n)) {
      this.last = n; this.armed = false; this.cand = null; this.count = 0; this.wrong = null; this.cool = 4;
      return 'hit';
    }
    // une erreur ne compte qu'après un vrai coup de médiator (pas un son qui traîne)
    if (this.picked && n !== this.last && n !== this.wrong) { this.wrong = n; return ['miss', n]; }
    return null;
  }
}
