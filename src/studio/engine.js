import { ac } from '../audio.js';
import { WORKLET_CODE } from './worklets.js';
import { createAmp, cabIRWanted } from './amps.js';
import { REV, revKey } from './reverbs.js';

// ---------- Graphe du studio ----------
// guitare → canal → gain d'entrée → gate → compresseur → saturation → ampli (EQ) → baffle
//        → chorus → delay → réverb → volume → [écoute] → master → sortie
// batterie et boucles → master ; master → enregistrement des prises

let S = null;
let ready = null;

const smooth = (param, v, c, tau = 0.02) => param.setTargetAtTime(v, c.currentTime, tau);

// Étage avec bypass sans clic
function stage(c, build) {
  const input = c.createGain();
  const output = c.createGain();
  const dry = c.createGain();
  const wet = c.createGain();
  const { first, last, ...rest } = build(c);
  input.connect(dry).connect(output);
  input.connect(first);
  last.connect(wet).connect(output);
  return {
    input, output, ...rest,
    set(on) { smooth(dry.gain, on ? 0 : 1, c); smooth(wet.gain, on ? 1 : 0, c); },
  };
}

// Étage « mélange » : le son direct passe toujours, on ajoute l'effet
function send(c, build) {
  const input = c.createGain();
  const output = c.createGain();
  const wet = c.createGain();
  const { first, last, ...rest } = build(c);
  input.connect(output);
  input.connect(first);
  last.connect(wet).connect(output);
  return { input, output, ...rest, mix(v) { smooth(wet.gain, v, c); } };
}

function driveCurve(amount) {
  const k = 1 + amount * 40;
  const n = 2048;
  const curve = new Float32Array(n);
  const norm = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    // légère asymétrie : son plus « lampe »
    curve[i] = Math.tanh(k * (x + 0.05 * x * x)) / norm;
  }
  return curve;
}

function impulse(c, seconds = 2.6) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  return buf;
}

async function build() {
  const c = ac();
  // Les worklets servent au noise gate et au looper ; sans eux, la batterie et les effets marchent quand même.
  let worklets = false;
  try {
    const url = URL.createObjectURL(new Blob([WORKLET_CODE], { type: 'application/javascript' }));
    await c.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    worklets = true;
  } catch { /* navigateur ou cadre qui refuse les worklets */ }

  const master = c.createGain();
  master.gain.value = 0.9;
  // limiteur de sécurité : jamais de saturation numérique dans le casque
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.1;
  master.connect(limiter).connect(c.destination);
  const tap = c.createMediaStreamDestination();
  master.connect(tap);
  const outMeter = c.createAnalyser(); outMeter.fftSize = 1024;
  limiter.connect(outMeter);

  // entrée : deux canaux de la carte son → mono
  const split = c.createChannelSplitter(2);
  const chL = c.createGain();
  const chR = c.createGain();
  const mono = c.createGain();
  mono.channelCount = 1;
  mono.channelCountMode = 'explicit';
  split.connect(chL, 0);
  split.connect(chR, 1);
  chL.connect(mono);
  chR.connect(mono);
  const trim = c.createGain();
  mono.connect(trim);
  const meter = c.createAnalyser();
  meter.fftSize = 1024;
  trim.connect(meter);
  const tunerAn = c.createAnalyser();
  tunerAn.fftSize = 4096;
  trim.connect(tunerAn);
  const meterL = c.createAnalyser();
  const meterR = c.createAnalyser();
  meterL.fftSize = 1024;
  meterR.fftSize = 1024;
  split.connect(meterL, 0);
  split.connect(meterR, 1);

  const gate = worklets
    ? new AudioWorkletNode(c, 'gate-proc', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] })
    : c.createGain();

  const comp = stage(c, (c2) => {
    const n = c2.createDynamicsCompressor();
    n.threshold.value = -28; n.ratio.value = 4; n.attack.value = 0.005; n.release.value = 0.15; n.knee.value = 6;
    const mk = c2.createGain(); mk.gain.value = 1.6;
    n.connect(mk);
    return { first: n, last: mk, node: n, makeup: mk };
  });

  const drive = stage(c, (c2) => {
    const pre = c2.createGain();
    const hp = c2.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 450; hp.Q.value = 0.6;
    const sh = c2.createWaveShaper(); sh.oversample = '4x';
    const tone = c2.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5000;
    const post = c2.createGain();
    pre.connect(hp).connect(sh).connect(tone).connect(post);
    return { first: pre, last: post, pre, sh, tone, post };
  });

  // Whammy : son direct + son transposé, dosés
  const wIn = c.createGain();
  const wOut = c.createGain();
  const wDry = c.createGain();
  const wWet = c.createGain(); wWet.gain.value = 0;
  const pitch = worklets
    ? new AudioWorkletNode(c, 'pitch-proc', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] })
    : null;
  wIn.connect(wDry).connect(wOut);
  if (pitch) wIn.connect(pitch).connect(wWet).connect(wOut);
  const whammy = { input: wIn, output: wOut, dry: wDry, wet: wWet, node: pitch };

  // Phaser : 6 filtres passe-tout balayés par un LFO
  const phaser = send(c, (c2) => {
    const lfo = c2.createOscillator(); lfo.frequency.value = 0.4;
    const depth = c2.createGain(); depth.gain.value = 700;
    lfo.connect(depth);
    const aps = Array.from({ length: 6 }, () => {
      const f = c2.createBiquadFilter(); f.type = 'allpass'; f.frequency.value = 900; f.Q.value = 0.5;
      depth.connect(f.frequency);
      return f;
    });
    for (let i = 0; i < aps.length - 1; i++) aps[i].connect(aps[i + 1]);
    const fb = c2.createGain(); fb.gain.value = 0.35;
    aps[5].connect(fb).connect(aps[0]);
    lfo.start();
    return { first: aps[0], last: aps[5], lfo };
  });

  const amp = createAmp(c);

  const chorus = send(c, (c2) => {
    const d = c2.createDelay(0.05); d.delayTime.value = 0.014;
    const lfo = c2.createOscillator(); lfo.frequency.value = 0.8;
    const depth = c2.createGain(); depth.gain.value = 0.003;
    lfo.connect(depth).connect(d.delayTime);
    lfo.start();
    return { first: d, last: d, lfo, depth };
  });

  const delay = send(c, (c2) => {
    const d = c2.createDelay(2); d.delayTime.value = 0.36;
    const fb = c2.createGain(); fb.gain.value = 0.35;
    const lp = c2.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500;
    d.connect(lp).connect(fb).connect(d);
    return { first: d, last: lp, d, fb };
  });

  // Réverb : deux convolueurs en fondu enchaîné pour changer de salle sans clic
  const reverb = send(c, (c2) => {
    const pre = c2.createGain();
    const out = c2.createGain();
    const slots = [0, 1].map(() => {
      const cv = c2.createConvolver();
      const g = c2.createGain(); g.gain.value = 0;
      pre.connect(cv).connect(g).connect(out);
      return { cv, g, key: null };
    });
    const bufs = new Map([['synth', impulse(c2)]]);
    slots[0].cv.buffer = bufs.get('synth'); slots[0].key = 'synth'; slots[0].g.gain.value = 1;
    let cur = 0;
    return {
      first: pre, last: out, bufs,
      has: (k) => bufs.has(k),
      add: (k, b) => bufs.set(k, b),
      use(k, gain) {
        const s0 = slots[cur];
        if (s0.key === k) { smooth(s0.g.gain, gain, c2); return; }
        if (!bufs.has(k)) return;
        const n = 1 - cur;
        slots[n].cv.buffer = bufs.get(k); slots[n].key = k;
        smooth(slots[n].g.gain, gain, c2, 0.08); smooth(s0.g.gain, 0, c2, 0.08);
        cur = n;
      },
    };
  });

  const vol = c.createGain();
  const monitor = c.createGain();

  trim.connect(gate).connect(comp.input);
  comp.output.connect(whammy.input);
  whammy.output.connect(drive.input);
  drive.output.connect(amp.input);
  amp.output.connect(phaser.input);
  phaser.output.connect(chorus.input);
  chorus.output.connect(delay.input);
  delay.output.connect(reverb.input);
  reverb.output.connect(vol).connect(monitor).connect(master);

  // la guitare traitée est enregistrée telle qu'on l'entend
  const recNode = worklets ? new AudioWorkletNode(c, 'rec-proc', { numberOfInputs: 1, numberOfOutputs: 0 }) : null;
  if (recNode) vol.connect(recNode);

  const drums = c.createGain(); drums.gain.value = 0.7; drums.connect(master);
  const loops = c.createGain(); loops.gain.value = 0.9; loops.connect(master);

  const noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  S = { c, worklets, master, tap, outMeter, split, chL, chR, trim, meter, tunerAn, meterL, meterR, gate, whammy, phaser, comp, drive, amp, chorus, delay, reverb, vol, monitor, recNode, drums, loops, noise, stream: null, src: null, layers: [], jobs: new Map() };
  if (recNode) {
    recNode.port.onmessage = (e) => {
      const cb = S.jobs.get(e.data.id);
      if (cb) { S.jobs.delete(e.data.id); cb(e.data.buf); }
    };
  }
  return S;
}

// Petit abonnement : l'en-tête de l'app sait si la guitare est branchée.
const listeners = new Set();
let status = { connected: false, label: '' };
export const getStatus = () => status;
export function onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function setStatus(next) { status = { ...status, ...next }; listeners.forEach((f) => f(status)); }
export const hasLooper = () => !!S?.worklets;

export function ensure() {
  if (!ready) ready = build().then((s) => { if (lastFx) applyFx(lastFx); return s; }).catch((e) => { ready = null; throw e; });
  return ready;
}

// ---------- Entrée ----------
export async function listInputs() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === 'audioinput');
}

// ---------- Sortie (casque, enceintes, carte son) ----------
export const canPickOutput = () => typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype;
export async function listOutputs() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === 'audiooutput');
}
export async function setOutput(deviceId) {
  const c = ac();
  if (!canPickOutput()) return false;
  await c.setSinkId(deviceId === 'default' ? '' : deviceId);
  return true;
}
// petit accord de test, joué directement sur la sortie (sans passer par la guitare)
export async function testSound() {
  const s = await ensure();
  const c = s.c;
  if (c.state !== 'running') await c.resume();
  const t = c.currentTime + 0.05;
  [196, 247, 294, 392].forEach((f, i) => {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + i * 0.06);
    g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.06 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 1.2);
    o.connect(g).connect(s.master);
    o.start(t + i * 0.06); o.stop(t + i * 0.06 + 1.3);
  });
}

export async function connectInput(deviceId) {
  const s = await ensure();
  disconnectInput();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      echoCancellation: false, noiseSuppression: false, autoGainControl: false,
      channelCount: { ideal: 2 }, latency: { ideal: 0 },
    },
  });
  s.stream = stream;
  s.src = s.c.createMediaStreamSource(stream);
  s.src.connect(s.split);
  const track = stream.getAudioTracks()[0];
  const set = track?.getSettings?.() ?? {};
  const info = { label: track?.label ?? '', channels: set.channelCount ?? s.src.channelCount ?? 1, deviceId: set.deviceId };
  track?.addEventListener('ended', () => { if (S?.stream === stream) disconnectInput(); });
  setStatus({ connected: true, label: info.label, info });
  return info;
}

export function disconnectInput() {
  if (!S) return;
  try { S.src?.disconnect(); } catch { /* déjà déconnecté */ }
  S.stream?.getTracks().forEach((t) => t.stop());
  S.stream = null;
  S.src = null;
  setStatus({ connected: false });
}

export function setInput({ channel, gain, monitor }) {
  if (!S) return;
  const c = S.c;
  const [l, r] = channel === 'R' ? [0, 1] : channel === 'both' ? [0.5, 0.5] : [1, 0];
  smooth(S.chL.gain, l, c);
  smooth(S.chR.gain, r, c);
  smooth(S.trim.gain, gain, c);
  smooth(S.monitor.gain, monitor ? 1 : 0, c);
}

const meterBuf = new Float32Array(1024);
function peakOf(an) {
  an.getFloatTimeDomainData(meterBuf);
  let peak = 0;
  for (let i = 0; i < meterBuf.length; i++) { const a = Math.abs(meterBuf[i]); if (a > peak) peak = a; }
  return peak;
}
// niveaux crêtes : après le réglage d'entrée, et sur chaque entrée brute de la carte son
export function readLevels() {
  if (!S || !S.src) return null;
  return { main: peakOf(S.meter), l: peakOf(S.meterL), r: peakOf(S.meterR), out: peakOf(S.outMeter), state: S.c.state };
}

// Accordeur sur l'entrée de la carte son
const tunerBuf = new Float32Array(4096);
export function readTunerInput() {
  if (!S || !S.src) return null;
  S.tunerAn.getFloatTimeDomainData(tunerBuf);
  return { buf: tunerBuf, sr: S.c.sampleRate };
}
// Analyseur branché sur l'entrée de la carte son (reconnaissance d'accords)
export function inputAnalyser(fftSize = 16384) {
  if (!S || !S.src) return null;
  const an = S.c.createAnalyser();
  an.fftSize = fftSize;
  S.trim.connect(an);
  return { an, sr: S.c.sampleRate, release: () => { try { S.trim.disconnect(an); } catch { /* déjà débranché */ } } };
}
// IR de baffle intégrée : chargée à la demande, puis l'ampli se reconstruit avec
const cabLoading = new Map();
const revLoading = new Map();
function loadReverb(key) {
  if (revLoading.has(key)) return revLoading.get(key);
  const pr = fetch(new URL('rev/' + key + '.wav', document.baseURI))
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((ab) => S.c.decodeAudioData(ab))
    .then((buf) => { S.reverb.add(key, buf); if (lastFx) applyFx(lastFx); })
    .catch(() => { revLoading.delete(key); });
  revLoading.set(key, pr);
  return pr;
}

function loadCabIR(key) {
  if (cabLoading.has(key)) return cabLoading.get(key);
  const pr = fetch(new URL('ir/' + key + '.wav', document.baseURI))
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((ab) => S.c.decodeAudioData(ab))
    .then((buf) => { S.amp.setCabIR(key, buf); if (lastFx) applyFx(lastFx); })
    .catch(() => { cabLoading.delete(key); });
  cabLoading.set(key, pr);
  return pr;
}

// IR de baffle chargée par l'utilisateur (fichier .wav)
export async function loadIR(arrayBuffer) {
  const s = await ensure();
  const buf = await s.c.decodeAudioData(arrayBuffer.slice(0));
  s.amp.setIR(buf, 8); // le convolueur normalise : on remonte au niveau des IR intégrées
  if (lastFx) applyFx(lastFx);
  return { seconds: buf.duration, channels: buf.numberOfChannels };
}
export const hasIR = () => !!S?.amp.hasIR();

export const hasWhammy = () => !!S?.whammy.node;

export function latencyMs() {
  const c = ac();
  return Math.round(((c.baseLatency || 0) + (c.outputLatency || 0)) * 1000);
}

// ---------- Effets ----------
let lastCurve = -1;
let lastFx = null;
export function applyFx(fx) {
  lastFx = fx;
  if (!S) return;
  const c = S.c;
  S.gate.port?.postMessage({ on: fx.gate.on, db: fx.gate.th });
  S.comp.set(fx.comp.on);
  S.comp.node.threshold.value = fx.comp.th;
  S.drive.set(fx.drive.on);
  if (fx.drive.gain !== lastCurve) { S.drive.sh.curve = driveCurve(fx.drive.gain); lastCurve = fx.drive.gain; }
  smooth(S.drive.tone.frequency, 1500 + fx.drive.tone * 7000, c);
  smooth(S.drive.post.gain, 0.35 * (1 - fx.drive.gain * 0.3), c);
  const wh = fx.whammy ?? { on: false };
  const whOn = wh.on && !!S.whammy.node;
  S.whammy.node?.port.postMessage({ semi: wh.semi ?? -12 });
  smooth(S.whammy.dry.gain, whOn ? 1 - (wh.mix ?? 0.5) : 1, c);
  smooth(S.whammy.wet.gain, whOn ? (wh.mix ?? 0.5) * 1.1 : 0, c);
  const ph = fx.phaser ?? { on: false };
  S.phaser.mix(ph.on ? ph.mix : 0);
  smooth(S.phaser.lfo.frequency, 0.1 + (ph.rate ?? 0.3) * 3, c);
  S.amp.set(fx.amp);
  const want = cabIRWanted(fx.amp);
  if (want && !S.amp.hasCabIR(want)) loadCabIR(want);
  S.chorus.mix(fx.chorus.on ? fx.chorus.mix : 0);
  smooth(S.chorus.lfo.frequency, 0.2 + fx.chorus.rate * 3, c);
  smooth(S.delay.d.delayTime, fx.delay.time, c);
  smooth(S.delay.fb.gain, fx.delay.fb, c);
  S.delay.mix(fx.delay.on ? fx.delay.mix : 0);
  S.reverb.mix(fx.reverb.on ? fx.reverb.mix : 0);
  const rk = revKey(fx.reverb.type, fx.amp.model);
  if (S.reverb.has(rk)) S.reverb.use(rk, REV[rk].gain);
  else if (fx.reverb.on) loadReverb(rk);
  smooth(S.vol.gain, fx.vol, c);
}

// ---------- Batterie (synthétisée) ----------
function kick(t, v) {
  const c = S.c;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  o.connect(g).connect(S.drums);
  o.start(t);
  o.stop(t + 0.4);
}
function noiseHit(t, v, f, type, dur) {
  const c = S.c;
  const n = c.createBufferSource();
  n.buffer = S.noise;
  const fl = c.createBiquadFilter();
  fl.type = type;
  fl.frequency.value = f;
  const g = c.createGain();
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  n.connect(fl).connect(g).connect(S.drums);
  n.start(t, Math.random() * 0.5);
  n.stop(t + dur + 0.02);
}
function snare(t, v) {
  noiseHit(t, v * 0.8, 1200, 'highpass', 0.2);
  const c = S.c;
  const o = c.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
  const g = c.createGain();
  g.gain.setValueAtTime(v * 0.6, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(g).connect(S.drums);
  o.start(t);
  o.stop(t + 0.12);
}
const hat = (t, v, open) => noiseHit(t, v * 0.35, 7500, 'highpass', open ? 0.28 : 0.05);
const crash = (t, v) => noiseHit(t, v * 0.4, 5000, 'highpass', 1.2);
function tick(t, v) {
  const c = S.c;
  const o = c.createOscillator();
  o.frequency.value = v > 0.8 ? 1760 : 1100;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.4 * v, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  o.connect(g).connect(S.drums);
  o.start(t);
  o.stop(t + 0.06);
}

// X = accent, x = normal, o = charleston ouverte, . = rien
export function playStep(pattern, step, t) {
  if (!S) return;
  const lv = (ch) => (ch === 'X' ? 1 : ch === 'x' || ch === 'o' ? 0.7 : 0);
  const at = (row) => pattern[row]?.[step] ?? '.';
  if (lv(at('k'))) kick(t, lv(at('k')));
  if (lv(at('s'))) snare(t, lv(at('s')));
  if (lv(at('h'))) hat(t, lv(at('h')), at('h') === 'o');
  if (lv(at('c'))) crash(t, lv(at('c')));
  if (lv(at('t'))) tick(t, lv(at('t')));
}

export function setDrumVolume(v) { if (S) smooth(S.drums.gain, v, S.c); }
export function setLoopVolume(v) { if (S) smooth(S.loops.gain, v, S.c); }

// ---------- Looper ----------
let jobId = 0;
// Enregistre la guitare traitée de startTime à startTime + seconds (horloge audio).
export function recordSpan(startTime, seconds) {
  const s = S;
  if (!s?.recNode) return Promise.reject(new Error('looper indisponible'));
  const sr = s.c.sampleRate;
  const id = ++jobId;
  return new Promise((resolve) => {
    s.jobs.set(id, (buf) => {
      const ab = s.c.createBuffer(1, buf.length, sr);
      ab.copyToChannel(buf, 0);
      resolve(ab);
    });
    s.recNode.port.postMessage({ id, start: Math.round(startTime * sr), len: Math.round(seconds * sr) });
  });
}
export function cancelRecord() {
  if (!S) return;
  S.jobs.clear();
  S.recNode?.port.postMessage({ cancel: true });
}

// Lance une couche en boucle, calée sur la grille qui démarre à t0
export function startLayer(buffer, t0, len) {
  const c = S.c;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.loopEnd = len;
  src.connect(S.loops);
  const now = c.currentTime + 0.03;
  if (now <= t0) src.start(t0, 0);
  else src.start(now, (now - t0) % len);
  S.layers.push(src);
  return src;
}
export function stopLayers() {
  if (!S) return;
  S.layers.forEach((s) => { try { s.stop(); } catch { /* déjà arrêtée */ } });
  S.layers = [];
}

// ---------- Prises (tout ce qu'on entend) ----------
let rec = null;
export function startTake() {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  const type = types.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) ?? '';
  const chunks = [];
  rec = new MediaRecorder(S.tap.stream, type ? { mimeType: type } : undefined);
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((resolve) => {
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' });
      resolve({ url: URL.createObjectURL(blob), type: blob.type, size: blob.size });
    };
  });
  rec.start(250);
  return done;
}
export const canTake = () => typeof window.MediaRecorder === 'function';
export function stopTake() { if (rec && rec.state !== 'inactive') rec.stop(); }

export function stopLayer(src) {
  if (!S) return;
  try { src.stop(); } catch { /* déjà arrêtée */ }
  S.layers = S.layers.filter((s) => s !== src);
}

export function inputLatency() {
  const t = S?.stream?.getAudioTracks()[0];
  return t?.getSettings?.().latency ?? 0.01;
}
