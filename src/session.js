// « Ma séance du jour » : programme de 10 minutes qui avance selon ton ressenti.
import { CHORD } from './music.js';
import { MELODIES, ev } from './tabs.js';
import { parseDay } from './store.js';

// ---------- Échauffement ----------
// Cases 5 à 8 : elles sont plus serrées que les premières, donc plus faciles à atteindre.
const walk = (strings, frets, d = 2) => strings.flatMap((s) => frets.map((f) => ev([[s, f]], d)));
export const WARM = [
  { id: 'vide', name: 'Cordes à vide', bpm: 60, tip: 'La main du manche se repose. Gratte chaque corde deux fois vers le bas, de la plus grosse à la plus fine, sans te presser.',
    events: walk([0, 1, 2, 3, 4, 5], [0, 0]) },
  { id: 'd12', name: 'Index et majeur', bpm: 60, tip: 'Index en case 5, majeur en case 6. Pose le bout du doigt juste derrière la barrette, et laisse l’index posé quand le majeur joue.',
    events: walk([0, 1, 2], [5, 6]) },
  { id: 'd123', name: 'Trois doigts', bpm: 60, tip: 'Index 5, majeur 6, annulaire 7. Un doigt par case, la main ne bouge pas.',
    events: walk([0, 1, 2], [5, 6, 7]) },
  { id: 'd1234', name: 'Quatre doigts', bpm: 60, tip: 'On ajoute l’auriculaire en case 8. C’est le doigt le plus faible : appuie sans crisper la main.',
    events: walk([0, 1, 2], [5, 6, 7, 8]) },
  { id: 'd1324', name: 'Doigts mélangés', bpm: 60, tip: 'Cases 5, 7, 6, 8 : index, annulaire, majeur, auriculaire. Lentement, pour que chaque doigt obéisse.',
    events: walk([0, 1, 2], [5, 7, 6, 8]) },
  { id: 'six', name: 'Quatre doigts, six cordes', bpm: 70, tip: 'Le même exercice sur toutes les cordes, en alternant un coup vers le bas et un coup vers le haut.',
    events: walk([0, 1, 2, 3, 4, 5], [5, 6, 7, 8], 1) },
];

// ---------- Accords ----------
const one = (id) => ({ id, name: `${CHORD[id].fr.replace(/ \(.*/, '')} (${CHORD[id].name})`, chords: [id] });
const pair = (a, b) => ({ id: a + '-' + b, name: `Passer de ${CHORD[a].name} à ${CHORD[b].name}`, chords: [a, b] });
const START = [one('Em'), one('Am'), pair('Em', 'Am')];
const POWER = [one('E5'), one('A5'), pair('E5', 'A5')];
const NEXT = [
  one('E'), pair('E', 'Am'), one('D'), one('A'), pair('A', 'D'), one('G'), pair('Em', 'G'), one('C'), pair('C', 'Am'), pair('G', 'C'),
  pair('G', 'D'), one('F'), pair('C', 'F'),
];
export const CHORD_STEPS = { acoustique: [...START, ...NEXT], electrique: [...START, ...POWER, ...NEXT] };

// ---------- Mélodies ----------
const M = Object.fromEntries(MELODIES.map((m) => [m.id, m]));
const tune = (id, n) => ({ id: id + (n ? '-debut' : ''), name: M[id].name + (n ? ' (début)' : ''), bpm: M[id].bpm, bar: M[id].bar, tip: M[id].tip, events: n ? M[id].events.slice(0, n) : M[id].events });
export const TUNES = [
  tune('clair', 11), tune('clair'), tune('jacques', 14), tune('jacques'), tune('joie', 15), tune('joie'), tune('jingle', 11), tune('jingle'), tune('nuit', 8), tune('nuit'),
];

// ---------- Programme du jour ----------
export const LEVELS0 = {};
const chordKey = (guitarId) => 'chord-' + guitarId;
// programme fini : on révise un élément différent chaque jour
const pickAt = (list, n, day) => list[n < list.length ? n : Math.floor(parseDay(day).getTime() / 864e5) % list.length];

export function program(levels, guitarId, day) {
  const at = (key, list) => { const n = levels[key]?.n ?? 0; return { key, item: pickAt(list, n, day), review: n >= list.length }; };
  const chords = CHORD_STEPS[guitarId] ?? CHORD_STEPS.acoustique;
  const c = at(chordKey(guitarId), chords);
  return [
    { kind: 'tune', title: 'Accorder', min: 2, item: { name: 'Les 6 cordes' }, tag: 'Accordage' },
    { kind: 'warm', title: 'Échauffement', min: 2, list: WARM, tag: 'Technique', ...at('warm', WARM) },
    { kind: 'chord', title: 'Accord', min: 3, list: chords, tag: c.item.chords.length > 1 ? 'Changements' : 'Accords', ...c },
    { kind: 'melody', title: 'Mélodie', min: 3, list: TUNES, tag: 'Chansons', ...at('melody', TUNES) },
  ];
}

export const RATES = [
  { id: 'dur', label: 'C’était dur', short: 'dur' },
  { id: 'va', label: 'Ça va', short: 'ça va' },
  { id: 'facile', label: 'Facile', short: 'facile' },
];

// Facile : on avance. « Ça va » deux fois de suite : on avance. Dur deux fois de suite : on revient d'un cran.
export function nextLevel(cur, rate, size) {
  const { n = 0, last = null } = cur ?? {};
  if (!rate) return { n, last };
  let to = n;
  if (rate === 'facile' || (rate === 'va' && last === 'va')) to = Math.min(size, n + 1);
  else if (rate === 'dur' && last === 'dur') to = Math.max(0, n - 1);
  return { n: to, last: to === n ? rate : null };
}
export function applyRates(levels, steps, rates) {
  const out = { ...levels };
  steps.forEach((s, i) => { if (s.key && rates[i]) out[s.key] = nextLevel(levels[s.key], rates[i], s.list.length); });
  return out;
}
