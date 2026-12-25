# Apprendre la guitare

App React (Vite) pour apprendre la guitare en accordage standard, en acoustique (Ibanez AEWC621) ou en électrique (Ibanez Gio GRGR330EX).
Le sélecteur en haut change le parcours, la tête de guitare de l'accordeur et le son (acoustique, électrique clair ou saturé).

## Lancer en local

```bash
npm install
npm run dev
```

Ouvre l'adresse affichée (http://localhost:5173). Le micro de l'accordeur ne marche
qu'en `localhost` ou en HTTPS.

## Installer sur un téléphone

L'app est une PWA : une fois en ligne en HTTPS, elle s'installe sur l'écran
d'accueil et fonctionne sans connexion (le micro de l'accordeur aussi).

- **Mise en ligne** : `.github/workflows/deploy.yml` construit l'app et la publie sur
  GitHub Pages à chaque envoi sur `main`. À activer une fois dans le dépôt :
  Settings → Pages → Source : **GitHub Actions**.
  Adresse : `https://<utilisateur>.github.io/guitare-app/`
- **Android (Chrome)** : bouton « Installer l'app » dans l'en-tête, ou menu ⋮ → Installer l'application.
- **iPhone (Safari)** : Partager → Sur l'écran d'accueil.

Les données (progression, chansons, journal) restent dans le navigateur de chaque appareil.

## Sections

- **Parcours** : 19 leçons en 5 étapes, progression enregistrée dans le navigateur.
- **Ma séance** : 10 minutes guidées (accorder, échauffement, accord, mélodie), écoute de la guitare, ressenti à chaque étape ; le programme avance, répète ou revient en arrière selon les réponses, et la séance s'ajoute au journal.
- **Journal** : chrono de séance (continue entre les onglets), objectif quotidien, jours d'affilée, calendrier sur 16 semaines, historique des séances et progression au défi 1 minute.
- **Accordeur** : notes de référence (clic sur les mécaniques) et accordeur au micro.
- **Accords** : 20 accords avec diagramme et son.
- **Rythme** : métronome, tap tempo et motifs de grattage (dont palm mute) joués sur un accord.
- **Studio** : la guitare branchée sur une carte son (entrée instrument) passe dans un ampli à l'écran : 7 modèles inspirés d'amplis célèbres (Fender Twin et Bassman, Marshall Plexi et JCM800, Vox AC30, Mesa Rectifier, préampli acoustique) avec leur vrai circuit de tonalité calculé à partir des composants, étages de préampli, ampli de puissance, présence et baffle : 69 IR intégrées (Darwin's Cat), classées par style, simulation simple ou IR chargée par l'utilisateur ; 12 styles, 6 pédales (compresseur, overdrive, whammy, phaser, chorus, delay), accordeur sur l'entrée, et une vue détaillée avec noise gate ; batterie (9 styles), looper calé sur la batterie et enregistrement des prises à réécouter ou télécharger. Fonctionne dans Chrome, Edge ou Firefox, sur la version en ligne (pas dans un cadre).
- **Riffs** : tablatures qui défilent au tempo (riffs, power chords, médiator alterné, legato, boogie, pentatonique), vitesse réglable.
- **Exercices** : enchaînements d'accords en rythme et défi 1 minute avec records.
- **Oreille** : majeur ou mineur, reconnaître un accord, une corde à vide ou un intervalle ; les réponses ratées reviennent plus souvent, précision enregistrée.
- **Chansons** : grilles collées (ChordPro `[Am]paroles` ou accords au-dessus des paroles), lecture au tempo, transposition.
- **Manche** : notes et gammes (pentatoniques, blues, majeure, mineure) sur 15 cases.

## Structure

- `src/music.js` : données (cordes, accords, rythmes, grilles, gammes, leçons)
- `src/components/GuitarArt.jsx`, `GuitarHero.jsx` : dessins des guitares et photo personnelle (gardée dans le navigateur)
- `src/session.js` : programme de la séance du jour et règles de progression
- `src/riffs.js` : riffs en tablature
- `src/songs.js` : lecture des grilles, noms d'accords, transposition, chansons d'exemple
- `src/store.js` : état partagé enregistré dans le navigateur, dates locales, chrono
- `src/Install.jsx` : bouton et aide à l'installation
- `public/` : icônes de l'app
- `src/audio.js` : synthèse de corde (Karplus-Strong), métronome, détection de hauteur
- `src/pages/` : une page par onglet
- `src/components/ChordDiagram.jsx` : diagramme d'accord en SVG

## Reconnaissance des accords

Dans l'onglet Accords, l'app écoute (micro, ou entrée du Studio) et nomme l'accord joué : 12 fondamentales × 10 types (majeur, mineur, 7, m7, maj7, sus2, sus4, add9, 5, diminué), par comparaison du spectre avec des modèles d'accords harmoniques comprises. « 🎤 Vérifier » sous un diagramme indique si c'est le bon accord et quelles cordes ne sonnent pas.

## Tablatures

Onglet pour apprendre à lire une tab : 12 leçons (6 essentielles) avec exemple à écouter, manche dessiné et question, un exercice « décoder » sans guitare, un exercice « note par note » et un mode « suivre une tab » où l'app écoute la guitare (micro, ou entrée du Studio) et attend chaque bonne note. Mélodies du domaine public (Au clair de la lune, Frère Jacques, Ode à la joie, Jingle Bells, Douce nuit). On peut aussi coller une tab texte trouvée sur Internet : elle est redessinée, jouée et utilisable dans l'exercice. Un aide-mémoire rassemble les signes, les lettres des cordes et les questions fréquentes.

## Crédits

IR de baffles (`public/ir`) : Darwin's Cat, [darwinscat.com](https://darwinscat.com/audio-tools/guitar-cab-builder), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Les 69 IR de l'archive v1.1 (48 kHz), reprises sans modification sous leur nom d'origine (voir `public/ir/LICENSE.txt`).

Réverbs (`public/rev`) : salles enregistrées par l'[OpenAIR](https://www.openair.hosted.york.ac.uk/) (AudioLab, Université de York), distribuées avec [Reverb.js](https://github.com/andigamesandmusic/reverb.js) — domaine public, CC BY ou CC BY-SA selon le fichier ; ressorts d'[Adventure Kid](https://www.adventurekid.se/akrt/free-reverb-impulse-responses/), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Fichiers raccourcis et rééchantillonnés ; détail et licence de chacun dans `public/rev/LICENSE.txt`.
