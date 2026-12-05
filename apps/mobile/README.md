# Application mobile — base

Premier écran de l'application : accueil, bienvenue préchargée et lecture à la demande.
Pas de landing page : le jour J, on branche les écrans suivants sur cet accueil.

## Démarrer

Depuis `inclusion-kit/` :

```bash
pnpm install
pnpm --filter mobile start    # Expo (téléphone, émulateur ou navigateur)
pnpm --filter mobile typecheck
pnpm --filter mobile lint
```

## Structure

```
src/app/_layout.tsx     pile Expo Router
src/app/index.tsx       premier écran (bienvenue)
src/content/welcome.ts  textes de la bienvenue
src/components/         textes et vues thémés
src/constants/theme.ts  neutres, espacements, polices
```

## Premier écran

- Affiche le nom, le titre et le texte de bienvenue lus dans `src/content/welcome.ts`.
- Bouton « Écouter la bienvenue » : `expo-speech`, uniquement sur demande, jamais en autoplay.
- Retour haptique à l'appui, thème clair/sombre automatique.

## Déjà en place

- `expo-speech` : lecture de la bienvenue avec la voix de l'appareil.
- `expo-audio` : lecture d'un mp3 quand `assets/audio/welcome.mp3` sera déposé.
- `expo-haptics` : retour tactile sur les boutons.
- `@react-native-async-storage/async-storage` : réglages conservés sur l'appareil.
- `expo-video` : vidéos et sous-titres.

Le nom de l'application et les textes restent des placeholders à remplacer le jour J.
