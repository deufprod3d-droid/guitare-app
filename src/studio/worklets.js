// Deux petits processeurs audio, chargés depuis un Blob (pas de fichier séparé à servir).
// - gate-proc : noise gate (coupe le souffle de la carte son quand on ne joue pas)
// - rec-proc : enregistre exactement N échantillons à partir d'une image audio donnée
export const WORKLET_CODE = `
class Gate extends AudioWorkletProcessor {
  constructor() {
    super();
    this.on = false; this.th = Math.pow(10, -50 / 20); this.env = 0; this.g = 1;
    this.port.onmessage = (e) => {
      if ('on' in e.data) this.on = e.data.on;
      if ('db' in e.data) this.th = Math.pow(10, e.data.db / 20);
    };
  }
  process(inputs, outputs) {
    const inp = inputs[0][0], out = outputs[0][0];
    if (!inp || !out) return true;
    const att = 1 - Math.exp(-1 / (sampleRate * 0.002));
    const rel = 1 - Math.exp(-1 / (sampleRate * 0.12));
    for (let i = 0; i < inp.length; i++) {
      const a = Math.abs(inp[i]);
      this.env += (a > this.env ? att : rel) * (a - this.env);
      const target = !this.on || this.env > this.th ? 1 : 0;
      this.g += (target > this.g ? 0.02 : 0.0008) * (target - this.g);
      out[i] = inp[i] * this.g;
    }
    return true;
  }
}
registerProcessor('gate-proc', Gate);

class Rec extends AudioWorkletProcessor {
  constructor() {
    super();
    this.job = null;
    this.port.onmessage = (e) => {
      if (e.data.cancel) { this.job = null; return; }
      this.job = { start: e.data.start, len: e.data.len, buf: new Float32Array(e.data.len), id: e.data.id };
    };
  }
  process(inputs) {
    const j = this.job;
    const inp = inputs[0][0];
    if (j && inp) {
      const f0 = currentFrame;
      for (let i = 0; i < inp.length; i++) {
        const k = f0 + i - j.start;
        if (k >= 0 && k < j.len) j.buf[k] = inp[i];
      }
      if (f0 + inp.length >= j.start + j.len) {
        this.port.postMessage({ id: j.id, buf: j.buf }, [j.buf.buffer]);
        this.job = null;
      }
    }
    return true;
  }
}
registerProcessor('rec-proc', Rec);

// Whammy : changement de hauteur par deux têtes de lecture qui glissent dans un tampon
// (fenêtres en sinus croisées). semi = demi-tons, -12 = une octave plus bas.
class Pitch extends AudioWorkletProcessor {
  constructor() {
    super();
    this.N = 1 << 15;
    this.buf = new Float32Array(this.N);
    this.w = 0;
    this.ph = 0;
    this.ratio = 0.5;
    this.win = Math.round(sampleRate * 0.05);
    this.port.onmessage = (e) => { if ('semi' in e.data) this.ratio = Math.pow(2, e.data.semi / 12); };
  }
  read(d) {
    const N = this.N;
    let pos = this.w - d;
    while (pos < 0) pos += N;
    const i = Math.floor(pos);
    const f = pos - i;
    return this.buf[i % N] * (1 - f) + this.buf[(i + 1) % N] * f;
  }
  process(inputs, outputs) {
    const inp = inputs[0][0], out = outputs[0][0];
    if (!out) return true;
    const W = this.win, step = (1 - this.ratio) / W;
    for (let i = 0; i < out.length; i++) {
      this.buf[this.w] = inp ? inp[i] : 0;
      let p1 = this.ph, p2 = p1 + 0.5;
      if (p2 >= 1) p2 -= 1;
      const y = this.read(p1 * W + 2) * Math.sin(Math.PI * p1) + this.read(p2 * W + 2) * Math.sin(Math.PI * p2);
      out[i] = y;
      this.ph += step;
      if (this.ph >= 1) this.ph -= 1;
      if (this.ph < 0) this.ph += 1;
      this.w = (this.w + 1) % this.N;
    }
    return true;
  }
}
registerProcessor('pitch-proc', Pitch);
`;
