export const NOTES_EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const NOTES_FR = ['Do', 'Do#', 'Ré', 'Ré#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export const GUITARS = {
  acoustique: { id: 'acoustique', label: 'Acoustique', model: 'Ibanez AEWC621', headstock: '3+3' },
  electrique: { id: 'electrique', label: 'Électrique', model: 'Ibanez Gio GRGR330EX', headstock: '6' },
};

export const noteName = (midi, fr) => (fr ? NOTES_FR : NOTES_EN)[((Math.round(midi) % 12) + 12) % 12];
export const freqOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const midiOf = (f) => 69 + 12 * Math.log2(f / 440);

// Accordage standard, de la corde grave (6) à l'aiguë (1)
export const STRINGS = [
  { midi: 40, n: 6, en: 'E', fr: 'Mi', label: 'Mi grave' },
  { midi: 45, n: 5, en: 'A', fr: 'La', label: 'La' },
  { midi: 50, n: 4, en: 'D', fr: 'Ré', label: 'Ré' },
  { midi: 55, n: 3, en: 'G', fr: 'Sol', label: 'Sol' },
  { midi: 59, n: 2, en: 'B', fr: 'Si', label: 'Si' },
  { midi: 64, n: 1, en: 'E', fr: 'Mi', label: 'Mi aigu' },
];
export const TUNING = STRINGS.map((s) => s.midi);

// frets : de la corde 6 à la corde 1 (-1 = ne pas jouer, 0 = à vide)
// fingers : 1 index, 2 majeur, 3 annulaire, 4 auriculaire
// barre : { fret, from, to } en index de corde (0 = Mi grave)
export const CHORDS = [
  { id: 'Em', name: 'Em', fr: 'Mi mineur', cat: 'Mineurs', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0],
    tip: 'Deux doigts, les six cordes sonnent. Le meilleur premier accord.' },
  { id: 'Am', name: 'Am', fr: 'La mineur', cat: 'Mineurs', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0],
    tip: 'La forme de Mi majeur, décalée d’une corde. Ne gratte pas le Mi grave.' },
  { id: 'Dm', name: 'Dm', fr: 'Ré mineur', cat: 'Mineurs', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1],
    tip: 'Comme Ré majeur, mais le Mi aigu descend en case 1. Quatre cordes.' },
  { id: 'E', name: 'E', fr: 'Mi majeur', cat: 'Majeurs', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0],
    tip: 'La forme de La mineur, une corde plus bas. Les six cordes.' },
  { id: 'A', name: 'A', fr: 'La majeur', cat: 'Majeurs', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0],
    tip: 'Trois doigts serrés en case 2. Si c’est étroit, incline-les légèrement.' },
  { id: 'D', name: 'D', fr: 'Ré majeur', cat: 'Majeurs', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2],
    tip: 'Un triangle sur les trois cordes aiguës. Gratte à partir de la corde de Ré.' },
  { id: 'G', name: 'G', fr: 'Sol majeur', cat: 'Majeurs', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3],
    tip: 'Majeur et index sur les graves, annulaire tout en bas sur le Mi aigu.' },
  { id: 'C', name: 'C', fr: 'Do majeur', cat: 'Majeurs', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0],
    tip: 'Un escalier de trois doigts. Doigts bien verticaux pour laisser sonner le Sol.' },
  { id: 'F', name: 'F', fr: 'Fa (simplifié)', cat: 'Majeurs', frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1],
    barre: { fret: 1, from: 4, to: 5 },
    tip: 'Version quatre cordes : l’index couvre Si et Mi aigu. L’étape avant le vrai barré.' },
  { id: 'E7', name: 'E7', fr: 'Mi septième', cat: 'Septièmes', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0],
    tip: 'Mi majeur sans l’annulaire. Le son du blues.' },
  { id: 'A7', name: 'A7', fr: 'La septième', cat: 'Septièmes', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0],
    tip: 'La majeur en laissant le Sol à vide.' },
  { id: 'D7', name: 'D7', fr: 'Ré septième', cat: 'Septièmes', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3],
    tip: 'Le triangle de Ré, retourné.' },
  { id: 'G7', name: 'G7', fr: 'Sol septième', cat: 'Septièmes', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1],
    tip: 'Appelle naturellement l’accord de Do.' },
  { id: 'C7', name: 'C7', fr: 'Do septième', cat: 'Septièmes', frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0],
    tip: 'Do majeur + l’auriculaire sur le Sol, case 3.' },
  { id: 'B7', name: 'B7', fr: 'Si septième', cat: 'Septièmes', frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4],
    tip: 'Quatre doigts, sans barré. Très utilisé en Mi mineur.' },
  { id: 'Asus2', name: 'Asus2', fr: 'La sus2', cat: 'Couleurs', frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0],
    tip: 'Un son ouvert et aérien. Alterne avec La majeur.' },
  { id: 'Dsus4', name: 'Dsus4', fr: 'Ré sus4', cat: 'Couleurs', frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4],
    tip: 'Ajoute l’auriculaire à Ré, puis relâche : effet garanti.' },
  { id: 'Cadd9', name: 'Cadd9', fr: 'Do add9', cat: 'Couleurs', frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4],
    tip: 'Se marie avec Sol (320033) : seuls deux doigts bougent.' },
  { id: 'Fbarre', name: 'F', fr: 'Fa (barré)', cat: 'Barrés', frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, from: 0, to: 5 },
    tip: 'L’index couche les six cordes. Roule-le un peu sur sa tranche.' },
  { id: 'Bm', name: 'Bm', fr: 'Si mineur', cat: 'Barrés', frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 2, from: 1, to: 5 },
    tip: 'Barré en case 2 à partir de la corde de La.' },
  { id: 'E5', name: 'E5', fr: 'Mi 5 (power chord)', cat: 'Power chords', frets: [0, 2, 2, -1, -1, -1], fingers: [0, 1, 2, 0, 0, 0],
    tip: 'Le power chord le plus joué du rock. Trois cordes graves seulement.' },
  { id: 'A5', name: 'A5', fr: 'La 5 (power chord)', cat: 'Power chords', frets: [-1, 0, 2, 2, -1, -1], fingers: [0, 0, 1, 2, 0, 0],
    tip: 'Même forme que E5, une corde plus aiguë. Étouffe le Mi grave.' },
  { id: 'D5', name: 'D5', fr: 'Ré 5 (power chord)', cat: 'Power chords', frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 0, 1, 2, 0],
    tip: 'Corde de Ré à vide, puis deux doigts. Les cordes aiguës restent muettes.' },
  { id: 'G5', name: 'G5', fr: 'Sol 5 (power chord)', cat: 'Power chords', frets: [3, 5, 5, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0],
    tip: 'La forme mobile : index sur la note grave, annulaire et auriculaire deux cases plus loin.' },
  { id: 'C5', name: 'C5', fr: 'Do 5 (power chord)', cat: 'Power chords', frets: [-1, 3, 5, 5, -1, -1], fingers: [0, 1, 3, 4, 0, 0],
    tip: 'La forme de G5, une corde plus aiguë : la note grave est sur la corde de La.' },
  { id: 'F5', name: 'F5', fr: 'Fa 5 (power chord)', cat: 'Power chords', frets: [1, 3, 3, -1, -1, -1], fingers: [1, 3, 4, 0, 0, 0],
    tip: 'Forme mobile en case 1. Bien plus facile que le Fa barré.' },
  { id: 'B5', name: 'B5', fr: 'Si 5 (power chord)', cat: 'Power chords', frets: [-1, 2, 4, 4, -1, -1], fingers: [0, 1, 3, 4, 0, 0],
    tip: 'Forme mobile sur la corde de La, case 2.' },
];
export const CHORD = Object.fromEntries(CHORDS.map((c) => [c.id, c]));
export const CATS = ['Tous', 'Majeurs', 'Mineurs', 'Septièmes', 'Couleurs', 'Barrés', 'Power chords'];
export const chordNotes = (c) => c.frets.map((f, i) => (f < 0 ? null : TUNING[i] + f)).filter((m) => m != null);

// Rythmes en croches : 8 cases (1 et 2 et 3 et 4 et)
// D = bas, U = haut, M = bas étouffé (palm mute), _ = rien
export const PATTERNS = [
  { id: 'noires', name: 'Noires', hint: 'Un coup par temps. Pour démarrer.', slots: 'D_D_D_D_' },
  { id: 'croches', name: 'Croches', hint: 'Bas-haut régulier, la base de tout.', slots: 'DUDUDUDU' },
  { id: 'folk', name: 'Folk', hint: 'Le motif de milliers de chansons.', slots: 'D_DU_UDU' },
  { id: 'galop', name: 'Galop', hint: 'Plus dense, pour le rock acoustique.', slots: 'D_DUD_DU' },
  { id: 'contre', name: 'Contretemps', hint: 'Uniquement sur les « et », façon reggae.', slots: '_U_U_U_U' },
  { id: 'palm', name: 'Palm mute', hint: 'Croches étouffées, tout vers le bas. Le moteur du rock.', slots: 'MMMMMMMM', elec: true },
  { id: 'rock', name: 'Rock', hint: 'Étouffé, avec un accent ouvert sur 1 et 3.', slots: 'DMMMDMMM', elec: true },
];

export const PROGRESSIONS = [
  { id: 'em-am', name: 'Em – Am', seq: ['Em', 'Am'], bars: 2 },
  { id: 'gcd', name: 'G – C – D', seq: ['G', 'C', 'D'], bars: 2 },
  { id: 'pop', name: 'Am – F – C – G', seq: ['Am', 'F', 'C', 'G'], bars: 1 },
  { id: 'emcgd', name: 'Em – C – G – D', seq: ['Em', 'C', 'G', 'D'], bars: 1 },
  { id: 'ade', name: 'A – D – E', seq: ['A', 'D', 'E'], bars: 2 },
  { id: 'pc-ega', name: 'E5 – G5 – A5', seq: ['E5', 'G5', 'A5'], bars: 1, elec: true },
  { id: 'pc-acdg', name: 'A5 – C5 – D5 – G5', seq: ['A5', 'C5', 'D5', 'G5'], bars: 1, elec: true },
  { id: 'pc-efgb', name: 'E5 – F5 – G5 – B5', seq: ['E5', 'F5', 'G5', 'B5'], bars: 1, elec: true },
  { id: 'blues', name: 'Blues en La (12 mesures)', seq: ['A7', 'A7', 'A7', 'A7', 'D7', 'D7', 'A7', 'A7', 'E7', 'D7', 'A7', 'E7'], bars: 1 },
];

export const SCALES = [
  { id: 'all', name: 'Toutes les notes', iv: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { id: 'pmin', name: 'Pentatonique mineure', iv: [0, 3, 5, 7, 10] },
  { id: 'pmaj', name: 'Pentatonique majeure', iv: [0, 2, 4, 7, 9] },
  { id: 'blues', name: 'Gamme blues', iv: [0, 3, 5, 6, 7, 10] },
  { id: 'maj', name: 'Gamme majeure', iv: [0, 2, 4, 5, 7, 9, 11] },
  { id: 'min', name: 'Gamme mineure', iv: [0, 2, 3, 5, 7, 8, 10] },
];

export const STAGES_ELEC = [
  { name: 'Brancher et régler', lessons: [
    { id: 'el-parts', title: 'Découvrir ta GRGR330EX', tab: null,
      text: 'Deux micros humbuckers (manche et chevalet), un sélecteur à 5 positions, un bouton de volume, un de tonalité, et un vibrato à double blocage. Essaie les 5 positions du sélecteur sur le même accord : à un bout le micro chevalet, mordant, pour les riffs ; à l’autre le micro manche, plus rond ; au milieu, les deux.' },
    { id: 'el-amp', title: 'Brancher l’ampli ou la carte son', tab: 'studio',
      text: 'Volume à zéro avant de brancher ou débrancher le jack. Avec une carte son, branche la guitare dans l’entrée instrument (INST ou Hi-Z) et un casque sur la carte : l’onglet Studio sert d’ampli avec des effets. Commence en son clair, puis essaie Crunch et Rock.' },
    { id: 'el-trem', title: 'Le vibrato à double blocage', tab: null,
      text: 'Le sillet serre les cordes avec trois petites pièces vissées. Pour accorder aux mécaniques, desserre-les (clé Allen), accorde, resserre, puis ajuste avec les vis fines du chevalet. Pour le premier changement de cordes, suis un tutoriel pas à pas : c’est le réglage le plus délicat de cette guitare.' },
    { id: 'el-tune', title: 'Accorder', tab: 'accordeur',
      text: 'Même accordage que l’acoustique : Mi La Ré Sol Si Mi. Avec ce vibrato, tendre une corde fait baisser les autres : fais deux ou trois tours de toutes les cordes jusqu’à ce que tout tienne.' },
    { id: 'el-routine', title: 'Une routine quotidienne', tab: 'journal',
      text: 'Un objectif court, 10 à 15 minutes par jour, et le chrono du journal lancé à chaque séance. La régularité compte plus que la durée.' },
  ] },
  { name: 'Power chords', lessons: [
    { id: 'el-pc1', title: 'Le power chord', tab: 'accords', chords: ['E5', 'A5', 'D5'],
      text: 'Deux ou trois notes, sans tierce : ni majeur ni mineur, parfait avec la saturation. Ne joue que les cordes indiquées et étouffe les autres avec la paume ou le bout des doigts.' },
    { id: 'el-pc2', title: 'Déplacer la forme', tab: 'accords', chords: ['G5', 'C5', 'F5'],
      text: 'La même forme se déplace partout : la note grave donne le nom de l’accord. Index sur la corde de Mi ou de La, annulaire et auriculaire deux cases plus loin.' },
    { id: 'el-pm', title: 'Le palm mute', tab: 'rythme',
      text: 'Pose le tranchant de la main qui gratte sur les cordes, tout près du chevalet. Le son devient sourd et percussif. Trop loin du chevalet, les notes s’éteignent ; trop près, rien ne change.' },
    { id: 'el-pcprog', title: 'Enchaîner E5 – G5 – A5', tab: 'exercices', chords: ['E5', 'G5', 'A5'],
      text: 'Une mesure par accord. Glisse la main sans lâcher la forme : seuls le bras et la position changent.' },
  ] },
  { name: 'Riffs et technique', lessons: [
    { id: 'el-readtab', title: 'Lire une tablature', tab: 'tabs',
      text: 'Douze petites leçons pour comprendre une tab, avec le manche dessiné dessous : les 6 premières suffisent pour commencer. Entraîne-toi à la décoder sans guitare, puis joue « Au clair de la lune » : l’app écoute ta guitare branchée et attend chaque bonne note.' },
    { id: 'el-riff1', title: 'Premier riff sur une corde', tab: 'riffs',
      text: 'Lis la tablature : chaque ligne est une corde (Mi grave en bas), chaque chiffre une case. Commence à 50 % de la vitesse.' },
    { id: 'el-alt', title: 'Le médiator alterné', tab: 'riffs',
      text: 'Bas-haut-bas-haut sur chaque note, même lentement. C’est ce qui permettra d’aller vite plus tard, sans se crisper.' },
    { id: 'el-legato', title: 'Hammer-on et pull-off', tab: 'riffs',
      text: 'Hammer-on : frappe la corde avec un doigt pour faire sonner une note plus aiguë sans regratter. Pull-off : l’inverse, en tirant légèrement la corde en lâchant le doigt.' },
    { id: 'el-boogie', title: 'Boogie en La', tab: 'riffs',
      text: 'Le motif à deux cordes de tout le rock’n’roll. Index fixe en case 2, l’annulaire va et vient en case 4.' },
  ] },
  { name: 'Accords ouverts', lessons: [
    { id: 'el-open', title: 'Em, Am, G, C, D en son clair', tab: 'accords', chords: ['Em', 'Am', 'G', 'C', 'D'],
      text: 'Les accords de l’acoustique servent aussi en électrique, en son clair, micro manche. Laisse la saturation pour les power chords.' },
    { id: 'el-ear', title: 'L’oreille : majeur ou mineur', tab: 'oreille',
      text: 'Cinq minutes d’écoute par jour. Vise 80 % de bonnes réponses, puis passe à « Quel accord ? ».' },
  ] },
  { name: 'Premiers solos', lessons: [
    { id: 'el-penta', title: 'Pentatonique de La', tab: 'riffs',
      text: 'Case 5, la gamme de presque tous les solos rock et blues. Joue-la en montant et en descendant, en médiator alterné, puis improvise dessus.' },
    { id: 'el-bend', title: 'Le bend', tab: 'manche',
      text: 'Pousse la corde vers le haut avec deux ou trois doigts ensemble, jusqu’à entendre la note deux cases plus haut. Joue d’abord la note cible pour savoir où aller.' },
    { id: 'el-song', title: 'Ta première chanson', tab: 'chansons',
      text: 'Colle la grille d’une chanson rock dans l’onglet Chansons et joue-la en power chords, même lentement, sans t’arrêter aux erreurs.' },
  ] },
];

export const STAGES = [
  { name: 'Les bases', lessons: [
    { id: 'parts', title: 'Découvrir ta guitare', tab: null,
      text: 'Tête et mécaniques (pour accorder), sillet, manche et frettes, caisse et rosace, chevalet. Ton AEWC621 est une électro-acoustique : un préampli et une sortie jack permettent de la brancher, mais débranchée, elle est parfaite pour apprendre.' },
    { id: 'posture', title: 'Posture et médiator', tab: null,
      text: 'Assis, la caisse posée sur la cuisse du côté de la main qui gratte, le manche légèrement relevé. Le médiator entre le pouce et le côté de l’index, 2 à 3 mm qui dépassent. Le pouce de l’autre main derrière le manche, à peu près en face du majeur.' },
    { id: 'tune', title: 'Accorder', tab: 'accordeur',
      text: 'De la corde la plus grave à la plus aiguë : Mi La Ré Sol Si Mi (E A D G B E). Accorde à chaque séance : des cordes neuves se détendent beaucoup les premiers jours.' },
    { id: 'routine', title: 'Une routine quotidienne', tab: 'journal',
      text: 'Fixe-toi un objectif court, 10 à 15 minutes par jour, et lance le chrono du journal à chaque séance. La régularité compte plus que la durée.' },
    { id: 'read', title: 'Lire un diagramme d’accord', tab: 'accords', chords: ['Em'],
      text: 'Lignes verticales = cordes (Mi grave à gauche), horizontales = frettes. Un rond = un doigt (1 index, 2 majeur, 3 annulaire, 4 auriculaire), o = corde à vide, × = corde à ne pas jouer.' },
  ] },
  { name: 'Premières mélodies', lessons: [
    { id: 'readtab', title: 'Lire une tablature', tab: 'tabs',
      text: 'Douze petites leçons pour comprendre une tab, avec le manche dessiné dessous : les 6 premières suffisent pour commencer. Entraîne-toi à la décoder sans guitare, puis joue « Au clair de la lune » et « Frère Jacques » note par note : l’app t’écoute avec le micro et attend chaque bonne note.' },
  ] },
  { name: 'Premiers accords', lessons: [
    { id: 'em-am', title: 'Mi mineur et La mineur', tab: 'accords', chords: ['Em', 'Am'],
      text: 'Pose les doigts, gratte, puis joue chaque corde une par une : chacune doit sonner clair. Si ça frise, appuie juste derrière la frette, pas dessus.' },
    { id: 'e-a-d', title: 'Mi, La et Ré majeurs', tab: 'accords', chords: ['E', 'A', 'D'],
      text: 'Trois formes à connaître par cœur. Les doigts font mal la première semaine : c’est normal, la corne se forme.' },
    { id: 'switch1', title: 'Premier défi : Em ↔ Am', tab: 'exercices',
      text: 'Le défi 1 minute : compte les changements propres en 60 secondes. Note ton score, recommence demain, et regarde-le monter.' },
  ] },
  { name: 'Rythme', lessons: [
    { id: 'quarter', title: 'Noires au métronome', tab: 'rythme',
      text: 'À 60 BPM, un coup vers le bas par clic, sur Em. Le poignet reste souple, le mouvement vient de l’avant-bras.' },
    { id: 'eighth', title: 'Croches bas-haut', tab: 'rythme',
      text: 'La main fait toujours bas-haut-bas-haut, même quand elle ne touche pas les cordes. Ce mouvement continu donne le groove.' },
    { id: 'folk', title: 'Le rythme folk', tab: 'rythme',
      text: 'Bas · bas haut · haut bas haut. Commence à 60 BPM et monte de 5 en 5 seulement quand c’est régulier.' },
  ] },
  { name: 'Accords ouverts', lessons: [
    { id: 'g-c', title: 'Sol et Do majeurs', tab: 'accords', chords: ['G', 'C'],
      text: 'Les deux accords les plus joués en guitare acoustique. Do demande d’écarter les doigts : prends ton temps.' },
    { id: 'gcd', title: 'Enchaîner G – C – D', tab: 'exercices', chords: ['G', 'C', 'D'],
      text: 'Deux mesures par accord, puis une. Pendant le dernier temps, regarde déjà l’accord suivant.' },
    { id: 'ear', title: 'L’oreille : majeur ou mineur', tab: 'oreille',
      text: 'Cinq minutes d’écoute : un accord majeur sonne ouvert et joyeux, un mineur plus sombre. Vise 80 % de bonnes réponses, puis passe à « Quel accord ? » avec Em et Am.' },
    { id: 'pop', title: 'Les quatre accords pop', tab: 'exercices', chords: ['Am', 'F', 'C', 'G'],
      text: 'Le Fa simplifié est le premier vrai obstacle. Cinq minutes par jour dessus, et il finit toujours par venir.' },
  ] },
  { name: 'Aller plus loin', lessons: [
    { id: 'penta', title: 'Pentatonique mineure de La', tab: 'manche',
      text: 'À partir de la case 5 : la gamme de presque tous les solos rock et blues. Joue-la lentement, en montant puis en descendant.' },
    { id: 'blues', title: 'Blues en La', tab: 'exercices', chords: ['A7', 'D7', 'E7'],
      text: 'Douze mesures : A7 ×4, D7 ×2, A7 ×2, E7, D7, A7, E7. La grille de base de tout le blues.' },
    { id: 'barre', title: 'Le barré', tab: 'accords', chords: ['Fbarre', 'Bm'],
      text: 'L’index couche toutes les cordes, roulé légèrement sur sa tranche, coude près du corps. Ça prend des semaines : c’est normal.' },
    { id: 'song', title: 'Ta première chanson', tab: 'chansons',
      text: 'Colle la grille d’une chanson dont tu connais les accords dans l’onglet Chansons, et joue-la en entier, même lentement, sans t’arrêter aux erreurs. C’est le vrai objectif.' },
  ] },
];
