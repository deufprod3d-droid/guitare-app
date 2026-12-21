// Réglages du pédalier. Les valeurs « gain/tone/rate » vont de 0 à 1, EQ en dB, temps en secondes.
export const BASE = {
  gate: { on: true, th: -58 },
  comp: { on: false, th: -28 },
  drive: { on: false, gain: 0.3, tone: 0.6 },
  amp: { low: 0, mid: 0, high: 0, cab: true },
  whammy: { on: false, semi: -12, mix: 0.5 },
  phaser: { on: false, rate: 0.3, mix: 0.6 },
  chorus: { on: false, rate: 0.3, mix: 0.5 },
  delay: { on: false, time: 0.36, fb: 0.3, mix: 0.25 },
  reverb: { on: true, mix: 0.2 },
  vol: 0.8,
};

const P = (id, name, desc, over) => {
  const fx = structuredClone(BASE);
  for (const [k, v] of Object.entries(over)) fx[k] = typeof v === 'object' ? { ...fx[k], ...v } : v;
  return { id, name, desc, fx: { ...fx, preset: id } };
};

// Les styles : un son complet prêt à jouer, en un geste.
export const PRESETS = [
  P('clair', 'Clair', 'Son propre, un peu de réverb', { comp: { on: true }, amp: { low: 2, high: 2 }, reverb: { mix: 0.25 } }),
  P('funk', 'Funk', 'Clair, brillant et compressé', { comp: { on: true, th: -34 }, amp: { mid: -2, high: 5 }, reverb: { mix: 0.1 } }),
  P('crunch', 'Crunch', 'Légère saturation, blues et rock', { drive: { on: true, gain: 0.32, tone: 0.55 }, amp: { mid: 2 }, reverb: { mix: 0.15 } }),
  P('rock', 'Rock', 'Saturé, idéal pour les power chords', { drive: { on: true, gain: 0.6, tone: 0.6 }, amp: { mid: 3, high: 1 }, gate: { th: -52 }, reverb: { mix: 0.12 } }),
  P('metal', 'Métal', 'Très saturé, médiums creusés', { drive: { on: true, gain: 0.95, tone: 0.65 }, amp: { low: 4, mid: -5, high: 4 }, gate: { th: -46 }, reverb: { mix: 0.08 } }),
  P('solo', 'Solo', 'Saturé avec delay, pour les bends', { drive: { on: true, gain: 0.7, tone: 0.55 }, amp: { mid: 4 }, delay: { on: true, time: 0.38, fb: 0.35, mix: 0.3 }, reverb: { mix: 0.25 } }),
  P('grunge', 'Grunge', 'Gros son saturé, une octave en renfort', { drive: { on: true, gain: 0.8, tone: 0.45 }, whammy: { on: true, semi: -12, mix: 0.35 }, amp: { low: 3, mid: 1 }, gate: { th: -48 }, reverb: { mix: 0.1 } }),
  P('psyche', 'Psyché', 'Crunch et phaser, années 70', { drive: { on: true, gain: 0.4, tone: 0.5 }, phaser: { on: true, rate: 0.25, mix: 0.6 }, amp: { mid: 2 }, reverb: { mix: 0.3 } }),
  P('ambiance', 'Ambiance', 'Clair, chorus, delay et grande réverb', { comp: { on: true }, chorus: { on: true }, delay: { on: true, time: 0.45, fb: 0.45, mix: 0.35 }, reverb: { mix: 0.45 } }),
  P('acoustique', 'Acoustique', 'Pour l’AEWC621 branchée : sans baffle', { comp: { on: true, th: -30 }, amp: { low: -2, mid: -1, high: 2, cab: false }, reverb: { mix: 0.25 } }),
];

// Batterie : 16 doubles-croches par mesure (12 pour le shuffle).
// k = grosse caisse, s = caisse claire, h = charleston (o = ouverte), t = clic.
// X = accent, x = normal, . = rien
export const STYLES = [
  { id: 'rock', name: 'Rock', bpm: 100, steps: 16, k: 'X.......X.x.....', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
  { id: 'pop', name: 'Pop', bpm: 92, steps: 16, k: 'X......xX.......', s: '....X.......X...', h: 'Xxxxxxxxxxxxxxxx' },
  { id: 'blues', name: 'Blues shuffle', bpm: 84, steps: 12, k: 'X.....X.....', s: '...X.....X..', h: 'X.xX.xX.xX.x' },
  { id: 'ballade', name: 'Ballade', bpm: 70, steps: 16, k: 'X.........x.....', s: '........X.......', h: 'x.x.x.x.x.x.x.x.' },
  { id: 'funk', name: 'Funk', bpm: 96, steps: 16, k: 'X..x..x...X..x..', s: '....X..x.x..X...', h: 'Xxxxxxxxxxxxxxxx' },
  { id: 'disco', name: 'Disco', bpm: 112, steps: 16, k: 'X...X...X...X...', s: '....X.......X...', h: 'x.o.x.o.x.o.x.o.' },
  { id: 'reggae', name: 'Reggae', bpm: 76, steps: 16, k: '........X.......', s: '........X.......', h: 'x.x.x.x.x.x.x.x.' },
  { id: 'metal', name: 'Métal', bpm: 140, steps: 16, k: 'XxxxXxxxXxxxXxxx', s: '....X.......X...', h: 'X...x...X...x...' },
  { id: 'clic', name: 'Clic seul', bpm: 80, steps: 16, t: 'X...x...x...x...' },
];
