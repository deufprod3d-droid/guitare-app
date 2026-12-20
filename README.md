# Apprendre la guitare

App React (Vite) pour apprendre la guitare acoustique en accordage standard.

## Lancer en local

```bash
npm install
npm run dev
```

Ouvre l'adresse affichée (http://localhost:5173). Le micro de l'accordeur ne marche
qu'en `localhost` ou en HTTPS.

## Sections

- **Parcours** : 19 leçons en 5 étapes, progression enregistrée dans le navigateur.
- **Journal** : chrono de séance (continue entre les onglets), objectif quotidien, jours d'affilée, calendrier sur 16 semaines, historique des séances et progression au défi 1 minute.
- **Accordeur** : notes de référence (clic sur les mécaniques) et accordeur au micro.
- **Accords** : 20 accords avec diagramme et son.
- **Rythme** : métronome, tap tempo et motifs de grattage joués sur un accord.
- **Exercices** : enchaînements d'accords en rythme et défi 1 minute avec records.
- **Oreille** : majeur ou mineur, reconnaître un accord, une corde à vide ou un intervalle ; les réponses ratées reviennent plus souvent, précision enregistrée.
- **Chansons** : grilles collées (ChordPro `[Am]paroles` ou accords au-dessus des paroles), lecture au tempo, transposition.
- **Manche** : notes et gammes (pentatoniques, blues, majeure, mineure) sur 15 cases.

## Structure

- `src/music.js` : données (cordes, accords, rythmes, grilles, gammes, leçons)
- `src/songs.js` : lecture des grilles, noms d'accords, transposition, chansons d'exemple
- `src/store.js` : état partagé enregistré dans le navigateur, dates locales, chrono
- `src/audio.js` : synthèse de corde (Karplus-Strong), métronome, détection de hauteur
- `src/pages/` : une page par onglet
- `src/components/ChordDiagram.jsx` : diagramme d'accord en SVG
