// Tablatures pour apprendre à lire : mélodies du domaine public et lecture des tabs texte.
// Évènement : n = [[corde, case], ...] (corde 0 = Mi grave), d = durée en croches.
import { STRINGS, TUNING } from './music.js';

export const ev = (n, d = 2, extra = {}) => ({ n, d, ...extra });
export const where = (s, f) => `corde de ${STRINGS[s].label} (n° ${STRINGS[s].n}), case ${f === 0 ? '0 : à vide' : f}`;

// position simple (cordes graves, cases 0 à 3) pour chaque hauteur
const POS = {
  43: [0, 3], 45: [1, 0], 47: [1, 2], 48: [1, 3], 50: [2, 0], 52: [2, 2], 53: [2, 3],
  55: [3, 0], 57: [3, 2], 59: [4, 0], 60: [4, 1], 62: [4, 3], 64: [5, 0], 65: [5, 1], 67: [5, 3],
};
const N = { G2: 43, A2: 45, B2: 47, C: 48, D: 50, E: 52, F: 53, G: 55, A: 57, B: 59, C4: 60, D4: 62, E4: 64, F4: 65 };
// « C:4 D E » : note, puis « : » et la durée en croches (2 par défaut = une noire)
function mel(src) {
  return src.trim().split(/\s+/).map((tok) => {
    const [name, d] = tok.split(':');
    const midi = N[name];
    if (midi == null || !POS[midi]) throw new Error('note inconnue ' + tok);
    return { n: [POS[midi]], d: d ? +d : 2 };
  });
}

export const MELODIES = [
  { id: 'clair', name: 'Au clair de la lune', level: 'Très facile', bpm: 90,
    tip: 'Seulement 3 cordes et 3 cases. Le La (case 3) avec l’annulaire, le Mi (case 2) avec le majeur.',
    events: mel('C C C D E:4 D:4 C E D D C:8 C C C D E:4 D:4 C E D D C:8 D D D D A2:4 A2:4 D C B2 A2 G2:8 C C C D E:4 D:4 C E D D C:8') },
  { id: 'jacques', name: 'Frère Jacques', level: 'Très facile', bpm: 100,
    tip: 'Le même motif revient deux fois à chaque ligne : repère-le dans la tab.',
    events: mel('C D E C C D E C E F G:4 E F G:4 G:1 A:1 G:1 F:1 E C G:1 A:1 G:1 F:1 E C C G2 C:4 C G2 C:4') },
  { id: 'joie', name: 'Ode à la joie', level: 'Facile', bpm: 100,
    tip: 'Presque tout se joue sur la corde de Ré : 0, 2 et 3. Va lentement sur la fin de chaque phrase.',
    events: mel('E E F G G F E D C C D E E:3 D:1 D:4 E E F G G F E D C C D E D:3 C:1 C:4') },
  { id: 'jingle', name: 'Jingle Bells', level: 'Facile', bpm: 110,
    tip: 'Les trois Mi d’affilée : laisse sonner le dernier deux fois plus longtemps.',
    events: mel('E E E:4 E E E:4 E G C D E:8 F F F F F E E E E D D E D:4 G:4 E E E:4 E E E:4 E G C D E:8 F F F F F E E E G G F D C:8') },
  { id: 'nuit', name: 'Douce nuit', level: 'Moyen', bpm: 80, bar: 6,
    tip: 'Une valse : compte 1-2-3. Les notes aiguës se jouent sur la corde de Si.',
    events: mel('G:3 A:1 G:2 E:6 G:3 A:1 G:2 E:6 D4:4 D4:2 B:6 C4:4 C4:2 G:6 A:4 A:2 C4:3 B:1 A:2 G:3 A:1 G:2 E:6 A:4 A:2 C4:3 B:1 A:2 G:3 A:1 G:2 E:6 D4:4 D4:2 F4:3 D4:1 B:2 C4:6 E4:6 C4:2 G:2 E:2 G:3 F:1 D:2 C:6') },
];

// ---------- Lire une tab texte (copiée d'un site) ----------
const LINE = /^\s*([A-Ga-g][#b]?)?\s*[|:]?(.*)$/;
const isTabLine = (l) => (l.match(/-/g) || []).length >= 3 && /^\s*([A-Ga-g][#b]?)?\s*[|:]?[-\d|hpbr/\\~xX().^*=<>sSvV ]+\s*$/.test(l);

// Renvoie { events, warn } ou { error }
export function parseTab(text) {
  const lines = text.replace(/\t/g, '    ').split(/\r?\n/);
  const blocks = [];
  for (let i = 0; i + 5 < lines.length; i++) {
    const six = lines.slice(i, i + 6);
    if (six.every(isTabLine)) { blocks.push(six); i += 5; }
  }
  if (!blocks.length) return { error: 'Je ne trouve pas de tablature : il faut 6 lignes l’une sous l’autre, avec des tirets (e|---0---).' };
  const events = [];
  for (const b of blocks) {
    // ligne du haut = Mi aigu (corde 5)
    const rows = b.map((l) => {
      const m = l.match(LINE);
      return m[2];
    });
    const len = Math.max(...rows.map((r) => r.length));
    const cols = new Map(); // colonne → { notes, tech }
    rows.forEach((r, k) => {
      const s = 5 - k;
      for (let c = 0; c < r.length; c++) {
        const ch = r[c];
        let fret = null;
        let w = 1;
        if (/\d/.test(ch)) {
          fret = +ch;
          if (/\d/.test(r[c + 1] ?? '') && +(ch + r[c + 1]) <= 24) { fret = +(ch + r[c + 1]); w = 2; }
        } else if (ch === 'x' || ch === 'X') fret = 'x';
        if (fret == null) continue;
        const before = r[c - 1] ?? '';
        const tech = /[hpbr/\\~]/.test(before) ? before : '';
        const col = cols.get(c) ?? { notes: [], tech: '' };
        if (!col.notes.some(([ss]) => ss === s)) col.notes.push([s, fret]);
        if (tech) col.tech = tech;
        cols.set(c, col);
        c += w - 1;
      }
    });
    const keys = [...cols.keys()].sort((a, b2) => a - b2);
    keys.forEach((c, i) => {
      const next = keys[i + 1] ?? len + 1;
      const d = Math.min(4, Math.max(1, Math.round((next - c) / 2)));
      const { notes, tech } = cols.get(c);
      events.push({ n: notes.sort((a, b2) => a[0] - b2[0]), d, ...(tech ? { t: tech } : {}) });
    });
  }
  if (!events.length) return { error: 'Il y a bien des lignes de tablature, mais aucune note (chiffre) dedans.' };
  return { events };
}

// Hauteurs à jouer pour un évènement (les notes étouffées ne comptent pas)
export const pitchesOf = (e) => e.n.filter(([, f]) => typeof f === 'number').map(([s, f]) => TUNING[s] + f);
