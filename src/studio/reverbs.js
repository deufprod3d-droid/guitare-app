// Réverbs à convolution : vraies salles enregistrées (OpenAIR via Reverb.js) et ressorts (Adventure Kid).
// gain : correction de niveau mesurée pour que toutes sonnent aussi fort que la réverb calculée.
export const REVERBS = [
  { key: 'synth', group: 'Simple', name: 'Calculée', detail: 'Réverb simple générée par l’app', gain: 1 },
  { key: 'spring-court', group: 'Ressorts', name: 'Ressort court', detail: 'Le « boing » des combos à lampes', gain: 0.58, by: 'ak' },
  { key: 'spring-ample', group: 'Ressorts', name: 'Ressort ample', detail: 'Ressort doux et rond', gain: 0.45, by: 'ak' },
  { key: 'spring-stereo', group: 'Ressorts', name: 'Ressort stéréo', detail: 'Double ressort brillant', gain: 0.66, by: 'ak' },
  { key: 'spring-surf', group: 'Ressorts', name: 'Ressort surf', detail: 'Long ressort qui ruisselle', gain: 0.53, by: 'ak' },
  { key: 'room-salon', group: 'Pièces', name: 'Salon', detail: 'Salon d’une maison', gain: 0.72, by: 'oa', lic: 'Domaine public' },
  { key: 'room-chambre', group: 'Pièces', name: 'Chambre vide', detail: 'Chambre d’appartement sans meubles', gain: 0.75, by: 'oa', lic: 'Domaine public' },
  { key: 'room-atelier', group: 'Pièces', name: 'Atelier', detail: 'Atelier bois en sous-sol', gain: 1.15, by: 'oa', lic: 'Domaine public' },
  { key: 'room-bureau', group: 'Pièces', name: 'Grand bureau', detail: 'Salle de dactylo d’une usine (York)', gain: 0.48, by: 'oa', lic: 'CC BY-SA' },
  { key: 'hall-bal', group: 'Salles', name: 'Salle de bal', detail: 'Parquet et plafond voûté (Spokane)', gain: 0.41, by: 'oa', lic: 'CC BY' },
  { key: 'hall-parking', group: 'Salles', name: 'Parking souterrain', detail: 'Béton, son dur et métallique', gain: 0.35, by: 'oa', lic: 'CC BY-SA' },
  { key: 'hall-tunnel', group: 'Salles', name: 'Tunnel ferroviaire', detail: 'Tunnel de 80 m', gain: 0.43, by: 'oa', lic: 'Domaine public' },
  { key: 'hall-gymnase', group: 'Salles', name: 'Gymnase', detail: 'Grande salle de sport, longue queue', gain: 0.37, by: 'oa', lic: 'CC BY-SA' },
  { key: 'church-petite', group: 'Églises', name: 'Petite église', detail: 'Église Saint-Laurent (Belgique)', gain: 1.08, by: 'oa', lic: 'Domaine public' },
  { key: 'church-medievale', group: 'Églises', name: 'Église médiévale', detail: 'St Andrew, XIVᵉ siècle', gain: 0.81, by: 'oa', lic: 'CC BY-SA' },
  { key: 'church-gothique', group: 'Églises', name: 'Église gothique', detail: 'St Patrick, Patrington', gain: 0.45, by: 'oa', lic: 'CC BY-SA' },
  { key: 'church-cathedrale', group: 'Églises', name: 'Cathédrale', detail: 'York Minster, immense', gain: 0.33, by: 'oa', lic: 'CC BY-SA' },
  { key: 'church-mausolee', group: 'Églises', name: 'Mausolée', detail: 'Hamilton : l’écho le plus long au monde', gain: 0.32, by: 'oa', lic: 'CC BY-SA' },
  { key: 'rack-80s', group: 'Effet vintage', name: 'Rack années 80', detail: 'Multi-effet numérique d’époque', gain: 0.45, by: 'andi', lic: 'CC BY-SA' },
];
export const REV = Object.fromEntries(REVERBS.map((r) => [r.key, r]));
export const REV_GROUPS = [...new Set(REVERBS.map((r) => r.group))];

// Réverb par défaut selon l'ampli
const BY_MODEL = { blackface: 'spring-court', tweed: 'spring-ample', topboost: 'spring-stereo', plexi: 'room-bureau', jcm: 'hall-bal', recto: 'room-atelier', acoustic: 'room-chambre' };
export function revKey(type, model) {
  if (type && type !== 'auto' && REV[type]) return type;
  return BY_MODEL[model] ?? 'spring-court';
}
export const REV_CREDIT = 'Réverbs : OpenAIR (Univ. de York) via Reverb.js, Adventure Kid (CC BY 4.0)';
