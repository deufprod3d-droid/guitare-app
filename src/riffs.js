// Riffs et exercices en tablature (écrits pour l'app).
// Chaque évènement : n = [[corde, case], ...] (corde 0 = Mi grave), d = durée en croches,
// pm = palm mute, t = technique ('h' hammer-on, 'p' pull-off).
const ev = (pairs, d = 1, extra = {}) => ({ n: pairs, d, ...extra });
const E5 = [[0, 0], [1, 2]];
const G5 = [[0, 3], [1, 5]];
const A5 = [[1, 0], [2, 2]];
const D5 = [[2, 0], [3, 2]];
const C5 = [[1, 3], [2, 5]];

export const RIFFS = [
  {
    id: 'corde-mi', name: 'Premier riff', level: 'Débutant', bpm: 90,
    tip: 'Tout sur la corde de Mi grave. Les 0 en palm mute, les notes sur les cases sonnent ouvertes. Index en case 3, annulaire en 5, auriculaire en 7.',
    events: [
      ev([[0, 0]], 1, { pm: 1 }), ev([[0, 0]], 1, { pm: 1 }), ev([[0, 3]]), ev([[0, 0]], 1, { pm: 1 }), ev([[0, 5]]), ev([[0, 3]]), ev([[0, 0]], 2, { pm: 1 }),
      ev([[0, 0]], 1, { pm: 1 }), ev([[0, 0]], 1, { pm: 1 }), ev([[0, 3]]), ev([[0, 0]], 1, { pm: 1 }), ev([[0, 7]]), ev([[0, 5]]), ev([[0, 3]], 2),
    ],
  },
  {
    id: 'power', name: 'Riff en power chords', level: 'Débutant', bpm: 95,
    tip: 'E5 étouffé, puis des accents ouverts. La main garde la forme de power chord et glisse d’une position à l’autre.',
    events: [
      ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(G5), ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(A5, 2),
      ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(G5), ev(E5, 1, { pm: 1 }), ev(E5, 1, { pm: 1 }), ev(D5), ev(C5),
    ],
  },
  {
    id: 'alterne', name: 'Médiator alterné 1-2-3-4', level: 'Technique', bpm: 80,
    tip: 'Un doigt par case (index case 1 … auriculaire case 4), en alternant bas-haut sur chaque note. Lentement et régulier vaut mieux que vite.',
    events: [0, 1, 2, 3, 4, 5].flatMap((s) => [1, 2, 3, 4].map((f) => ev([[s, f]]))),
  },
  {
    id: 'legato', name: 'Hammer-on et pull-off', level: 'Technique', bpm: 70,
    tip: 'Gratte seulement la première note de chaque groupe : la deuxième se joue en frappant le doigt (h), la troisième en le retirant (p).',
    events: [
      ev([[3, 5]]), ev([[3, 7]], 1, { t: 'h' }), ev([[3, 5]], 2, { t: 'p' }),
      ev([[4, 5]]), ev([[4, 8]], 1, { t: 'h' }), ev([[4, 5]], 2, { t: 'p' }),
      ev([[2, 5]]), ev([[2, 7]], 1, { t: 'h' }), ev([[2, 5]], 2, { t: 'p' }),
      ev([[3, 5]]), ev([[3, 7]], 1, { t: 'h' }), ev([[3, 5]], 2, { t: 'p' }),
    ],
  },
  {
    id: 'boogie', name: 'Boogie en La', level: 'Intermédiaire', bpm: 100,
    tip: 'Index fixe en case 2, l’annulaire va et vient en case 4. En palm mute léger, micro chevalet.',
    events: [
      ...[2, 2, 4, 4, 2, 2, 4, 4].map((f) => ev([[1, 0], [2, f]], 1, { pm: 1 })),
      ...[2, 2, 4, 4, 2, 2, 4, 4].map((f) => ev([[1, 0], [2, f]], 1, { pm: 1 })),
      ...[2, 2, 4, 4, 2, 2, 4, 4].map((f) => ev([[2, 0], [3, f]], 1, { pm: 1 })),
      ...[2, 2, 4, 4, 2, 2, 4, 4].map((f) => ev([[1, 0], [2, f]], 1, { pm: 1 })),
    ],
  },
  {
    id: 'penta', name: 'Pentatonique de La, case 5', level: 'Intermédiaire', bpm: 80,
    tip: 'Index en case 5 sur toutes les cordes, annulaire ou auriculaire pour l’autre note. Monte, redescends, puis improvise avec les mêmes notes.',
    events: [
      ...[[0, 5], [0, 8], [1, 5], [1, 7], [2, 5], [2, 7], [3, 5], [3, 7], [4, 5], [4, 8], [5, 5], [5, 8]].map((p) => ev([p])),
      ...[[5, 5], [4, 8], [4, 5], [3, 7], [3, 5], [2, 7], [2, 5], [1, 7], [1, 5], [0, 8]].map((p) => ev([p])),
      ev([[0, 5]], 2),
    ],
  },
];

// Positions de départ (en croches) et longueur totale
export function timeline(riff) {
  let t = 0;
  const starts = riff.events.map((e) => { const s = t; t += e.d; return s; });
  return { starts, total: t };
}
