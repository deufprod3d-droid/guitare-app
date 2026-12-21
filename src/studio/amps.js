import { STACKS, analog, digital, makeup } from './tonestack.js';
import { IR_LIST } from './irlist.js';

// Baffles : chaînes de filtres qui imitent la courbe des haut-parleurs (résonance grave,
// bosse de présence, chute des aigus). type: hp | lp | pk (peaking)
export const CABS = {
  us212: { name: '2x12 US', chain: [['hp', 75, 0.7], ['pk', 120, 1.2, 2], ['pk', 450, 1, -3], ['pk', 3000, 1.5, 3], ['lp', 6500, 0.7], ['lp', 8500, 0.7]] },
  tweed410: { name: '4x10 Tweed', chain: [['hp', 90, 0.8], ['pk', 1200, 0.8, 2], ['pk', 2800, 2, 4], ['lp', 5000, 0.9], ['lp', 6500, 0.7]] },
  gb412: { name: '4x12 Greenback', chain: [['hp', 80, 1], ['pk', 110, 1.5, 3], ['pk', 1500, 1, 2], ['pk', 2500, 2, 4], ['lp', 4500, 0.9], ['lp', 5500, 0.7]] },
  v30412: { name: '4x12 V30', chain: [['hp', 85, 1], ['pk', 110, 1.5, 4], ['pk', 800, 1, -2], ['pk', 2700, 2.5, 5], ['lp', 5000, 1], ['lp', 6000, 0.7]] },
  blue212: { name: '2x12 Alnico Blue', chain: [['hp', 90, 0.8], ['pk', 300, 1, -2], ['pk', 1800, 1, 3], ['pk', 3500, 2, 4], ['lp', 6000, 1], ['lp', 7500, 0.7]] },
};

// IR de baffles intégrées : Darwin's Cat, darwinscat.com (CC BY 4.0), fichiers dans public/ir.
export const IRS = Object.fromEntries(IR_LIST.map((x) => [x.key, x]));
export const IR_SETS = [...new Set(IR_LIST.map((x) => x.set))];
// anciens noms (version à 12 baffles) → nouveaux
const ALIASES = {
  '2x12-open-sm57': 'rock/rock-10-2x12-blaze', '4x10-open': 'blues/blues-06-4x10-juke',
  '4x12-closed-ribbon': 'typical/4x12-closed', '4x12-closed-421': 'top-12/top12-02-4x12-ancestors-tale',
  '2x12-open-ribbon': 'blues/blues-08-2x12-slide', '4x12-metal': 'metal/metal-01-4x12-forge',
  '1x12-open': 'typical/1x12-open', '2x12-closed': 'typical/2x12-closed', '4x12-half': 'typical/4x12-half',
  '4x12-dark': 'metal/metal-06-4x12-shadow', '4x12-bright': 'punk/punk-02-4x12-sneer', '1x12-soul': 'blues/blues-02-1x12-soul',
};
export const cabKey = (k) => ALIASES[k] ?? k;
export const IR_CREDIT = 'IR : Darwin’s Cat, darwinscat.com (CC BY 4.0)';

// Étages de préampli : g0 → g1 = gain au minimum et au maximum du bouton Gain,
// b = asymétrie de la lampe, hp/lp = filtres de liaison entre étages.
export const MODELS = {
  blackface: {
    name: 'US Clean', insp: 'Fender Twin Reverb', era: 'années 60', look: 'bf',
    hp: 60, bright: 3, stages: [{ g0: 1.2, g1: 10, b: 0.05, lp: 10000 }],
    stack: 'blackface', power: { g: 1.4, b: 0.02 }, ir: 'rock/rock-10-2x12-blaze', cab: 'us212', level: 1,
  },
  tweed: {
    name: 'Tweed 59', insp: 'Fender Bassman 5F6-A', era: '1959', look: 'tweed',
    hp: 70, bright: 0, stages: [{ g0: 2, g1: 22, b: 0.15, lp: 7000 }],
    stack: 'bassman', power: { g: 2.4, b: 0.08 }, ir: 'blues/blues-06-4x10-juke', cab: 'tweed410', level: 1,
  },
  plexi: {
    name: 'Brit Plexi', insp: 'Marshall Super Lead 1959', era: '1969', look: 'plexi',
    hp: 80, bright: 4, stages: [{ g0: 2.5, g1: 26, b: 0.2, lp: 8000 }, { g0: 1.4, g1: 3, b: 0.1, lp: 6500, hp: 120 }],
    stack: 'marshall', power: { g: 2.4, b: 0.05 }, ir: 'typical/4x12-closed', cab: 'gb412', level: 1,
  },
  jcm: {
    name: 'Brit 800', insp: 'Marshall JCM800 2203', era: 'années 80', look: 'jcm',
    hp: 90, bright: 2, stages: [{ g0: 3, g1: 34, b: 0.2, lp: 7500 }, { g0: 2.2, g1: 5, b: 0.15, lp: 6500, hp: 180 }, { g0: 1.4, g1: 2.2, b: 0.1, lp: 6000 }],
    stack: 'marshall', power: { g: 2, b: 0.05 }, ir: 'top-12/top12-02-4x12-ancestors-tale', cab: 'v30412', level: 1,
  },
  topboost: {
    name: 'Class A', insp: 'Vox AC30 Top Boost', era: 'années 60', look: 'vox',
    hp: 80, bright: 3, stages: [{ g0: 2, g1: 24, b: 0.15, lp: 9000 }],
    stack: 'vox', power: { g: 3.4, b: 0.06 }, ir: 'blues/blues-08-2x12-slide', cab: 'blue212', level: 1,
  },
  recto: {
    name: 'Recto Moderne', insp: 'Mesa/Boogie Dual Rectifier', era: 'années 90', look: 'recto',
    hp: 100, bright: 2, stages: [{ g0: 5, g1: 55, b: 0.2, lp: 9000 }, { g0: 2.6, g1: 5.5, b: 0.15, lp: 7000, hp: 250 }, { g0: 1.6, g1: 2.6, b: 0.1, lp: 6500, hp: 120 }],
    stack: 'mesa', power: { g: 1.8, b: 0.04 }, ir: 'metal/metal-01-4x12-forge', cab: 'v30412', level: 1,
  },
  acoustic: {
    name: 'Acoustique', insp: 'préampli de guitare électro-acoustique', era: '', look: 'acoustic',
    hp: 60, bright: 0, stages: [], eq: true, power: null, cab: null, level: 1,
  },
};

// Niveaux mesurés (accord test rendu hors ligne) : [niveau, écart de volume entre gain 2 et gain 8].
// Tous les amplis sonnent à peu près aussi fort, et le bouton Gain change le grain plus que le volume.
export const LEVELS = {
  blackface: [1.087, 2.9], tweed: [0.544, 3.42], plexi: [0.254, 3.15], jcm: [0.177, 2.45],
  topboost: [0.328, 2.67], recto: [0.137, 1.67], acoustic: [9.09, 1],
};
// IR à charger pour un réglage donné (null si aucune)
export function cabIRWanted(p) {
  const m = MODELS[p.model] ?? MODELS.plexi;
  const want = p.cab === 'auto' ? m.ir : cabKey(p.cab);
  return want && IRS[want] ? want : null;
}

const levelFor = (id, gain) => {
  const [l, r] = LEVELS[id] ?? [0.3, 1];
  return l * r ** (-0.5 * (gain - 0.5) / 0.6);
};

const R = 6; // une entrée de ±1 dans le waveshaper représente ±R : on garde la marge de saturation
const curves = new Map();
function tube(b) {
  if (curves.has(b)) return curves.get(b);
  const n = 4096;
  const c = new Float32Array(n);
  const tb = Math.tanh(b);
  for (let i = 0; i < n; i++) {
    const u = ((i / (n - 1)) * 2 - 1) * R;
    c[i] = (Math.tanh(u + b) - tb) / (1 + tb);
  }
  curves.set(b, c);
  return c;
}
const makeups = {};
const mk = (id) => (makeups[id] ??= makeup(STACKS[id]));

function biquad(c, type, f, q = 0.707, g = 0) {
  const n = c.createBiquadFilter();
  n.type = { hp: 'highpass', lp: 'lowpass', pk: 'peaking', ls: 'lowshelf', hs: 'highshelf' }[type];
  n.frequency.value = f;
  n.Q.value = q;
  n.gain.value = g;
  return n;
}
const ramp = (p, v, c, tau = 0.015) => p.setTargetAtTime(v, c.currentTime, tau);
const lerpLog = (a, b, t) => a * (b / a) ** t;

// Bloc ampli complet. p = { model, gain, bass, mid, treble, presence, cab: 'auto'|'off'|'ir' }
export function createAmp(c) {
  const input = c.createGain();
  const output = c.createGain();
  let cur = null;
  let irBuffer = null;
  let userGain = 1;
  const cabBuffers = new Map();

  function chainLinks(nodes) {
    for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  }

  function build(p) {
    const m = MODELS[p.model] ?? MODELS.plexi;
    const ch = { m, key: '', stages: [], out: c.createGain() };
    ch.out.gain.value = 0;
    const nodes = [];
    const inGain = c.createGain();
    nodes.push(inGain, biquad(c, 'hp', m.hp));
    if (m.bright) { ch.bright = biquad(c, 'hs', 2500, 0.7, m.bright); nodes.push(ch.bright); }
    m.stages.forEach((s) => {
      if (s.hp) nodes.push(biquad(c, 'hp', s.hp, 0.6));
      const pre = c.createGain();
      const sh = c.createWaveShaper();
      sh.curve = tube(s.b);
      sh.oversample = '4x';
      nodes.push(pre, sh, biquad(c, 'lp', s.lp, 0.6));
      ch.stages.push({ s, pre });
    });
    if (m.stack) {
      ch.stackIn = c.createGain();
      ch.stackOut = c.createGain();
      ch.stackOut.gain.value = mk(m.stack);
      nodes.push(ch.stackIn);
      ch.slots = [c.createGain(), c.createGain()];
      ch.iir = [null, null];
      ch.active = 0;
    } else if (m.eq) {
      ch.eq = [biquad(c, 'ls', 120, 0.7), biquad(c, 'pk', 800, 0.8), biquad(c, 'hs', 4000, 0.7), biquad(c, 'pk', 250, 1, -3)];
      nodes.push(...ch.eq);
    }
    const tail = [];
    if (m.power) {
      ch.powerPre = c.createGain();
      ch.powerPre.gain.value = m.power.g / R;
      const sh = c.createWaveShaper();
      sh.curve = tube(m.power.b);
      sh.oversample = '4x';
      tail.push(ch.powerPre, sh);
    }
    ch.presence = biquad(c, 'hs', 3500, 0.7, 0);
    tail.push(ch.presence);
    ch.lvl = c.createGain();
    tail.push(ch.lvl);
    // baffle
    const cab = resolveCab(p, m);
    if (cab.kind === 'ir') {
      const cv = c.createConvolver();
      cv.buffer = cab.buffer;
      const g = c.createGain();
      g.gain.value = cab.gain;
      tail.push(cv, g);
    } else if (cab.kind === 'sim') {
      CABS[m.cab].chain.forEach(([t, f, q, g]) => tail.push(biquad(c, t, f, q, g ?? 0)));
    }
    tail.push(ch.out);
    ch.key = p.model + '|' + cab.id;

    chainLinks(nodes);
    if (m.stack) {
      // deux emplacements pour changer le circuit de tonalité sans clic
      ch.slots.forEach((g) => { g.gain.value = 0; g.connect(ch.stackOut); });
      ch.stackOut.connect(tail[0]);
    } else {
      nodes[nodes.length - 1].connect(tail[0]);
    }
    chainLinks(tail);
    input.connect(inGain);
    ch.inGain = inGain;
    ch.out.connect(output);
    return ch;
  }

  function setStack(ch, p) {
    const sig = [p.bass, p.mid, p.treble].map((v) => v.toFixed(3)).join();
    if (sig === ch.stackSig) return;
    ch.stackSig = sig;
    const d = digital(analog(STACKS[ch.m.stack], p.bass, p.mid, p.treble), c.sampleRate);
    const next = 1 - ch.active;
    const old = ch.active;
    try { ch.iir[next]?.disconnect(); } catch { /* rien */ }
    const f = c.createIIRFilter(d.b, d.a);
    ch.stackIn.connect(f).connect(ch.slots[next]);
    ch.iir[next] = f;
    ramp(ch.slots[next].gain, 1, c, 0.01);
    ramp(ch.slots[old].gain, 0, c, 0.01);
    ch.active = next;
  }

  function update(ch, p) {
    const m = ch.m;
    ch.stages.forEach(({ s, pre }) => ramp(pre.gain, lerpLog(s.g0, s.g1, p.gain) / R, c));
    if (m.stack) setStack(ch, p);
    if (ch.eq) {
      ramp(ch.eq[0].gain, (p.bass - 0.5) * 24, c);
      ramp(ch.eq[1].gain, (p.mid - 0.5) * 24, c);
      ramp(ch.eq[2].gain, (p.treble - 0.5) * 24, c);
    }
    if (ch.bright) ramp(ch.bright.gain, m.bright * (1 - p.gain), c); // le « bright » s'efface quand on monte le gain
    ramp(ch.presence.gain, (p.presence - 0.5) * 16, c);
    ramp(ch.lvl.gain, levelFor(p.model, m.stages.length ? p.gain : 0.5), c);
  }

  // p.cab : 'auto' (IR du modèle) | 'sim' (filtres) | 'off' | 'ir' (IR de l'utilisateur) | clé de IRS
  function resolveCab(p, m) {
    const want = p.cab === 'auto' ? m.ir : cabKey(p.cab);
    if (!m.cab && p.cab === 'auto') return { kind: 'off', id: 'off' };
    if (p.cab === 'off') return { kind: 'off', id: 'off' };
    if (p.cab === 'ir') {
      if (irBuffer) return { kind: 'ir', id: 'user' + irBuffer.length, buffer: irBuffer, gain: userGain };
    } else if (want && IRS[want] && cabBuffers.has(want)) {
      return { kind: 'ir', id: want, buffer: cabBuffers.get(want), gain: IRS[want].gain };
    }
    return m.cab ? { kind: 'sim', id: 'sim' } : { kind: 'off', id: 'off' };
  }

  function set(p) {
    const m = MODELS[p.model] ?? MODELS.plexi;
    const key = p.model + '|' + resolveCab(p, m).id;
    if (!cur || cur.key !== key) {
      const old = cur;
      cur = build(p);
      update(cur, p);
      ramp(cur.out.gain, 1, c, 0.02);
      if (old) {
        ramp(old.out.gain, 0, c, 0.02);
        setTimeout(() => { try { input.disconnect(old.inGain); old.out.disconnect(); } catch { /* déjà fait */ } }, 200);
      }
    } else {
      update(cur, p);
    }
  }

  return {
    input, output, set,
    setIR(buf, gain = 1) { irBuffer = buf; userGain = gain; },
    hasIR: () => !!irBuffer,
    setCabIR(key, buf) { cabBuffers.set(key, buf); },
    hasCabIR: (key) => cabBuffers.has(key),
  };
}
