// Réglages du pédalier. Les valeurs « gain/tone/rate » vont de 0 à 1, EQ en dB, temps en secondes.
export const BASE = {
  gate: { on: true, th: -58 },
  comp: { on: false, th: -28 },
  whammy: { on: false, semi: -12, mix: 0.5 },
  drive: { on: false, gain: 0.3, tone: 0.6 }, // pédale d'overdrive, devant l'ampli
  amp: { model: 'plexi', gain: 0.5, bass: 0.5, mid: 0.5, treble: 0.5, presence: 0.5, cab: 'auto' },
  phaser: { on: false, rate: 0.3, mix: 0.6 },
  chorus: { on: false, rate: 0.3, mix: 0.5 },
  delay: { on: false, time: 0.36, fb: 0.3, mix: 0.25 },
  reverb: { on: true, mix: 0.2, type: 'auto' },
  vol: 0.8,
};

// complète un réglage enregistré avec les valeurs par défaut (nouveaux effets compris)
export function withDefaults(fx) {
  const out = structuredClone(BASE);
  for (const [k, v] of Object.entries(fx ?? {})) out[k] = v && typeof v === 'object' ? { ...out[k], ...v } : v;
  return out;
}

const P = (id, name, desc, over) => ({ id, name, desc, fx: { ...withDefaults(over), preset: id } });

// Les styles : un son complet prêt à jouer, en un geste.
export const PRESETS = [
  P('clair', 'Clair', 'US Clean, brillant et ample', { comp: { on: true }, amp: { model: 'blackface', gain: 0.25, bass: 0.55, mid: 0.4, treble: 0.6 }, reverb: { mix: 0.25 } }),
  P('funk', 'Funk', 'Clair, aigu et compressé', { comp: { on: true, th: -34 }, amp: { model: 'blackface', gain: 0.2, bass: 0.4, mid: 0.35, treble: 0.8, presence: 0.6 }, reverb: { mix: 0.1 } }),
  P('blues', 'Blues', 'Tweed 59 qui commence à saturer', { amp: { model: 'tweed', gain: 0.55, bass: 0.45, mid: 0.6, treble: 0.55 }, reverb: { mix: 0.2 } }),
  P('crunch', 'Crunch', 'Brit Plexi : le crunch rock classique', { amp: { model: 'plexi', gain: 0.5, mid: 0.65, treble: 0.6 }, reverb: { mix: 0.15 } }),
  P('britpop', 'Pop anglaise', 'Class A : son carillonnant', { amp: { model: 'topboost', gain: 0.4, bass: 0.45, mid: 0.6, treble: 0.65 }, reverb: { mix: 0.2 } }),
  P('rock', 'Rock', 'Brit 800, pour les power chords', { amp: { model: 'jcm', gain: 0.6, mid: 0.6, treble: 0.6 }, gate: { th: -52 }, reverb: { mix: 0.12 } }),
  P('metal', 'Métal', 'Recto Moderne + overdrive pour serrer', { drive: { on: true, gain: 0.1, tone: 0.6 }, amp: { model: 'recto', gain: 0.75, bass: 0.6, mid: 0.3, treble: 0.65, presence: 0.6 }, gate: { th: -46 }, reverb: { mix: 0.08 } }),
  P('solo', 'Solo', 'Brit 800 chaud avec delay', { amp: { model: 'jcm', gain: 0.8, mid: 0.7, treble: 0.5 }, delay: { on: true, time: 0.38, fb: 0.35, mix: 0.3 }, reverb: { mix: 0.25, type: 'hall-bal' } }),
  P('grunge', 'Grunge', 'Plexi poussé, une octave en renfort', { drive: { on: true, gain: 0.6, tone: 0.45 }, amp: { model: 'plexi', gain: 0.8, bass: 0.6 }, whammy: { on: true, semi: -12, mix: 0.3 }, gate: { th: -48 }, reverb: { mix: 0.1 } }),
  P('psyche', 'Psyché', 'Class A et phaser, années 70', { amp: { model: 'topboost', gain: 0.6, treble: 0.55 }, phaser: { on: true, rate: 0.25, mix: 0.6 }, reverb: { mix: 0.3, type: 'spring-surf' } }),
  P('ambiance', 'Ambiance', 'Clair, chorus, delay et grande réverb', { comp: { on: true }, amp: { model: 'blackface', gain: 0.2 }, chorus: { on: true }, delay: { on: true, time: 0.45, fb: 0.45, mix: 0.35 }, reverb: { mix: 0.4, type: 'church-gothique' } }),
  P('acoustique', 'Acoustique', 'Pour l’AEWC621 branchée', { comp: { on: true, th: -30 }, amp: { model: 'acoustic', bass: 0.45, mid: 0.45, treble: 0.58 }, reverb: { mix: 0.25 } }),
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
