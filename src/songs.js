import { CHORD } from './music.js';

// ---- Noms d'accords (anglais ou français) ----
const SUF = '((?:maj7|maj|min|m7|m|dim7|dim|aug|sus2|sus4|sus|add9|add11|7|9|11|13|6|5|\\+|°)*)';
const EN_RE = new RegExp(`^([A-G])(#|b)?${SUF}(?:/([A-G])(#|b)?)?$`);
const FR_RE = new RegExp(`^(Do|Ré|Re|Mi|Fa|Sol|La|Si)(#|b)?${SUF}(?:/(Do|Ré|Re|Mi|Fa|Sol|La|Si)(#|b)?)?$`);
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, Do: 0, Ré: 2, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
const NAMES_EN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NAMES_FR = ['Do', 'Do#', 'Ré', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const acc = (a) => (a === '#' ? 1 : a === 'b' ? -1 : 0);
const mod = (n) => ((n % 12) + 12) % 12;

export function parseChord(tok) {
  const m = tok.match(EN_RE) || tok.match(FR_RE);
  if (!m) return null;
  return {
    root: mod(BASE[m[1]] + acc(m[2])),
    suf: m[3].replace(/^maj$/, '').replace(/^min/, 'm'),
    bass: m[4] ? mod(BASE[m[4]] + acc(m[5])) : null,
  };
}

export function chordLabel(c, fr, tr = 0) {
  const names = fr ? NAMES_FR : NAMES_EN;
  return names[mod(c.root + tr)] + c.suf + (c.bass != null ? '/' + names[mod(c.bass + tr)] : '');
}

// Accord de la bibliothèque correspondant (sans la basse), ou null
export function libChord(c, tr = 0) {
  return CHORD[NAMES_EN[mod(c.root + tr)] + c.suf] ?? null;
}

// ---- Lecture d'une grille ----
const IGNORE = /^(\||%|-+|\/|\(?x\d+\)?|\.+|N\.?C\.?)$/i;
const SECTION_RE = /^(intro|couplet|refrain|pré-refrain|pre-refrain|pont|bridge|outro|solo|fin|chorus|verse|interlude)\b/i;

function isChordLine(t) {
  const toks = t.split(/\s+/).filter((x) => x && !IGNORE.test(x));
  return toks.length > 0 && toks.every((x) => parseChord(x));
}
const isSection = (t) => SECTION_RE.test(t) && t.split(/\s+/).length <= 3 && !t.includes('[');

// Deux formats : ChordPro ([Am]paroles) ou ligne d'accords au-dessus des paroles.
export function parseSong(src) {
  const raw = String(src ?? '').replace(/\r/g, '').split('\n');
  const lines = [];
  const chords = [];
  const mk = (tok) => {
    const c = parseChord(tok);
    if (!c) return null;
    chords.push(c);
    return { chord: c, idx: chords.length - 1 };
  };

  for (let i = 0; i < raw.length; i++) {
    const line = raw[i];
    const t = line.trim();
    let m;
    if (!t) { if (lines.length && lines[lines.length - 1].type !== 'blank') lines.push({ type: 'blank' }); continue; }
    if ((m = t.match(/^\{\s*(?:c|comment|ci)\s*:\s*(.*)\}$/i))) { lines.push({ type: 'section', text: m[1] }); continue; }
    if (t.startsWith('{')) continue;
    if ((m = t.match(/^\[([^\]]+)\]$/)) && !parseChord(m[1])) { lines.push({ type: 'section', text: m[1] }); continue; }
    if (isSection(t)) { lines.push({ type: 'section', text: t.replace(/\s*:$/, '') }); continue; }

    if (isChordLine(t)) {
      const toks = [...line.matchAll(/\S+/g)].filter((x) => !IGNORE.test(x[0]));
      const next = raw[i + 1];
      const nt = next?.trim();
      const lyric = nt && !isChordLine(nt) && !isSection(nt) && !nt.startsWith('{') && !nt.includes('[') ? next : null;
      const segs = [];
      if (lyric != null) {
        const before = lyric.slice(0, toks[0].index);
        if (before.trim()) segs.push({ text: before });
        toks.forEach((tk, k) => {
          const end = k + 1 < toks.length ? toks[k + 1].index : undefined;
          segs.push({ ...mk(tk[0]), text: lyric.slice(tk.index, end) });
        });
        i++;
      } else {
        toks.forEach((tk) => segs.push({ ...mk(tk[0]), text: '' }));
      }
      lines.push({ type: 'line', segs });
      continue;
    }

    // ChordPro : accords entre crochets dans le texte
    const segs = [];
    let cur = { text: '' };
    let last = 0;
    for (const mm of line.matchAll(/\[([^\]]+)\]/g)) {
      cur.text += line.slice(last, mm.index);
      last = mm.index + mm[0].length;
      const c = mk(mm[1].trim());
      if (!c) { cur.text += mm[0]; continue; }
      if (cur.text || cur.chord) segs.push(cur);
      cur = { ...c, text: '' };
    }
    cur.text += line.slice(last);
    if (cur.text || cur.chord) segs.push(cur);
    lines.push({ type: 'line', segs });
  }
  while (lines.length && lines[lines.length - 1].type === 'blank') lines.pop();
  return { lines, chords };
}

// ---- Exemples (écrits pour l'app) ----
export const SAMPLE_SONGS = [
  {
    id: 'ex-feu', sample: true, title: 'Feu de camp', artist: 'Exemple', bpm: 80, bpc: 4, tr: 0,
    text: `{c: Couplet}
[G]On a monté la tente au [C]bord de la ri[G]vière
[G]Le soleil se couche, on [D]sort la vieille gui[G]tare

{c: Refrain}
[C]Et on chante, [G]et on chante
[D]Jusqu'à la nuit [G]noire`,
  },
  {
    id: 'ex-route', sample: true, title: 'La route du soir', artist: 'Exemple', bpm: 88, bpc: 4, tr: 0,
    text: `Intro
Am   F   C   G

Couplet
Am                F
Les phares glissent sur la route
C                 G
La radio joue tout bas
Am                F
Je compte les kilomètres
C                    G
Qui me ramènent vers toi`,
  },
  {
    id: 'ex-blues', sample: true, title: 'Blues du lundi', artist: 'Exemple', bpm: 75, bpc: 4, tr: 0,
    text: `{c: Grille de 12 mesures}
[A7]Lundi matin, le ré[A7]veil a son[A7]né [A7]
[D7]Lundi matin, le ré[D7]veil a son[A7]né [A7]
[E7]J'ai pris ma gui[D7]tare, j'suis pas allé bos[A7]ser [E7]`,
  },
];
