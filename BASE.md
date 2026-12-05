# BASE — état des lieux

Dernière mise à jour : 5 décembre 2026.

Ce fichier récapitule tout ce qui a été migré, installé, corrigé et vérifié dans
`Olympe`. Il sert de point de départ le jour J.

## 1. Ce qui a été fait

- La landing 3D `redshalk-3d-base-corridor` a été migrée dans `apps/web` et remplace
  l'ancien starter Next.js. Le dossier source d'origine n'a pas été supprimé.
- Les dépendances de l'ancien starter web et celles du couloir ont été fusionnées.
- Une base mobile Expo a été préparée : un seul écran d'accueil, avec la bienvenue
  préchargée et la lecture à la demande.
- L'installation du monorepo a été réparée (deux installations concurrentes étaient
  bloquées), puis validée.
- Les README racine, web et mobile ont été mis à jour.
- Tous les .md documentation files ont été restructurés selon la nouvelle architecture.

## 2. Structure

```
Olympe/
├── apps/
│   ├── web/          landing 3D Next.js (le couloir migré)
│   ├── mobile/       application Expo, premier écran
│   └── extension/    starter WXT (extension navigateur)
├── packages/         a11y, ai, contracts, i18n (dossiers vides, à remplir)
├── package.json      scripts du monorepo
├── pnpm-workspace.yaml
├── .npmrc            node-linker=hoisted
├── .gitignore
├── ABOUT.md
└── BASE.md
```

## 3. Outils et versions

| Outil | Version |
| --- | --- |
| Node.js | 26.13.0 (testé ; 20+ suffit) |
| pnpm | 10.16.0 |
| Next.js | 16.4.6 |
| React / React DOM | 19.3.0 |
| TypeScript | 5.x (web), 6.0.3 (mobile) |
| Tailwind CSS | 4.3.3 (via `@tailwindcss/turbopack`) |
| Three.js | 0.187.0 |
| Expo SDK | 58 |
| React Native | 0.88.1 |

Le monorepo utilise `node-linker=hoisted` dans `.npmrc` pour que Next et Expo
partagent le même `node_modules`.

## 4. Dépendances web (`apps/web`)

### Utilisées par la landing

`next`, `react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`,
`gsap`, `@gsap/react`, `framer-motion`.

### Préparées pour le jour J (installées, pas encore branchées)

- **UI** : `shadcn`, `@base-ui/react`, `lucide-react`, `class-variance-authority`,
  `cn`, `tw-animate-css`.
- **Données** : `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`.
- **Auth** : `better-auth`.
- **IA** : `ai`, `@ai-sdk/google`, `@ai-sdk/groq`, `@ai-sdk/openai-compatible`,
  `@openrouter/ai-sdk-provider`, `zod`.
- **Produit** : `next-intl`, `zustand`, `qrcode`, `hono`, `@serwist/next`, `serwist`.

### Versions exactes

```json
{
  "dependencies": {
    "@ai-sdk/google": "^4.0.126",
    "@ai-sdk/groq": "^4.0.86",
    "@ai-sdk/openai-compatible": "^3.0.94",
    "@base-ui/react": "^1.9.0",
    "@gsap/react": "2.1.2",
    "@neondatabase/serverless": "^1.2.1",
    "@openrouter/ai-sdk-provider": "^3.1.0",
    "@react-three/drei": "^10.7.9",
    "@react-three/fiber": "^9.8.2",
    "@serwist/next": "^9.6.0",
    "ai": "^7.0.181",
    "better-auth": "^1.7.28",
    "class-variance-authority": "^0.7.1",
    "cn": "^0.5.2",
    "drizzle-orm": "^0.45.4",
    "framer-motion": "^14.14.0",
    "gsap": "^3.15.1",
    "hono": "^4.13.22",
    "lucide-react": "^1.80.0",
    "next": "16.4.6",
    "next-intl": "^4.16.2",
    "qrcode": "^1.5.4",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "shadcn": "^4.23.0",
    "three": "^0.187.0",
    "tw-animate-css": "^1.4.0",
    "zod": "^4.6.7",
    "zustand": "^5.1.0"
  },
  "devDependencies": {
    "@tailwindcss/turbopack": "4.3.3",
    "@types/node": "^20",
    "@types/qrcode": "^1.5.6",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "@types/three": "^0.187.0",
    "drizzle-kit": "^0.31.11",
    "eslint": "^9",
    "eslint-config-next": "16.4.6",
    "serwist": "^9.6.0",
    "tailwindcss": "4.3.3",
    "typescript": "^5"
  }
}
```

`components.json` est réglé sur `app/globals.css` et `lib/utils.ts` réexporte `cn`
depuis le paquet `cn`.

## 5. Dépendances mobile (`apps/mobile`)

### Ajoutées pour la base

- `expo-speech` : lecture de la bienvenue avec la voix de l'appareil.
- `expo-audio` : lecture d'un mp3 quand `assets/audio/welcome.mp3` sera fourni.
- `expo-haptics` : retour tactile sur les boutons.
- `expo-video` : vidéos et sous-titres.
- `@react-native-async-storage/async-storage` : réglages conservés sur l'appareil.

### Déjà présentes dans le starter Expo

`expo`, `expo-router`, `expo-constants`, `expo-device`, `expo-font`,
`expo-glass-effect`, `expo-image`, `expo-linking`, `expo-splash-screen`,
`expo-status-bar`, `expo-symbols`, `expo-system-ui`, `expo-web-browser`,
`@expo/ui`, `react`, `react-dom`, `react-native`, `react-native-gesture-handler`,
`react-native-reanimated`, `react-native-safe-area-context`, `react-native-screens`,
`react-native-web`, `react-native-worklets`.

### Versions exactes

```json
{
  "dependencies": {
    "@expo/ui": "~58.0.29",
    "@react-native-async-storage/async-storage": "2.2.0",
    "expo": "~58.0.26",
    "expo-audio": "~58.0.12",
    "expo-constants": "~58.0.16",
    "expo-device": "~58.0.5",
    "expo-font": "~58.0.12",
    "expo-glass-effect": "~58.0.5",
    "expo-haptics": "~58.0.8",
    "expo-image": "~58.0.18",
    "expo-linking": "~58.0.17",
    "expo-router": "~58.0.32",
    "expo-speech": "~58.0.4",
    "expo-splash-screen": "~58.0.14",
    "expo-status-bar": "~58.0.5",
    "expo-symbols": "~58.0.5",
    "expo-system-ui": "~58.0.7",
    "expo-video": "~58.0.14",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "react-native": "0.88.1",
    "react-native-gesture-handler": "~3.3.0",
    "react-native-reanimated": "4.7.1",
    "react-native-safe-area-context": "~5.11.1",
    "react-native-screens": "~4.30.1",
    "react-native-web": "~0.21.4",
    "react-native-worklets": "0.13.0"
  },
  "devDependencies": {
    "@types/react": "~19.3.0",
    "eslint": "^9",
    "eslint-config-expo": "~58.0.4",
    "typescript": "~6.0.3"
  }
}
```

`app.json` : nom affiché « Olympe », slug `mobile`, scheme `mobile`,
package Android `com.bashfulfah.mobile`, Expo Router, splash screen et routes typées.

## 6. Premier écran mobile

Fichiers :

- `src/app/_layout.tsx` : pile Expo Router, barre d'état claire/sombre, fond thémé.
- `src/app/index.tsx` : écran d'accueil.
- `src/content/welcome.ts` : nom, titre, texte, script vocal et libellés.
- `src/components/themed-text.tsx`, `themed-view.tsx` : texte et fond thémés.
- `src/constants/theme.ts` : neutres gris, espacements, polices.
- `src/hooks/use-color-scheme*.ts` : thème clair/sombre, avec hydratation web corrigée.

Comportement :

- Affiche le nom de l'application, « Bienvenue. » et le texte de bienvenue.
- Bouton « Écouter la bienvenue » : `expo-speech`, uniquement sur demande,
  jamais en autoplay.
- Retour haptique à l'appui.
- Thème clair/sombre automatique.
- Aucune variable d'environnement nécessaire.

## 7. Corrections et incidents

- **Installations concurrentes** : deux `pnpm install` tournaient en parallèle, dont
  un orphelin. Ils ont été arrêtés, puis une installation unique a été relancée.
  Les erreurs `ECONNRESET` sur les paquets Expo ont été absorbées par les tentatives.
- **`next: command not found`** : conséquence de l'installation incomplète. Après
  l'installation terminée, `next`, `expo` et `tsc` sont dans `node_modules/.bin` et
  `pnpm dev:web` sert la page en 200.
- **Lint mobile** : le hook d'hydratation du starter appelait `setState` dans un
  effet. Réécrit avec `useSyncExternalStore`.
- **Typecheck mobile** : `expo-env.d.ts` a été ajouté et sorti du `.gitignore` pour
  que `tsc --noEmit` fonctionne sans lancer Expo d'abord.
- **`.env.example` web** : ajout des clés IA déjà lues par `lib/ai`.
- **Extension** : son ancien dépôt Git vide (`.git` sans commit) a été retiré ; ses
  fichiers appartiennent maintenant au monorepo.
- **`.gitignore` racine** : ajouté pour ignorer `node_modules`, `.next`, `.expo`,
  `dist`, `build`, les fichiers `.env*` (sauf `.env.example`) et les `.tsbuildinfo`.

## 8. Commandes

Depuis `Olympe/` :

```bash
pnpm install
pnpm dev:web       # web sur http://localhost:3000
pnpm dev:mobile    # Expo : QR code, émulateur ou navigateur
pnpm typecheck     # web + mobile
pnpm build:web
```

Mobile :

```bash
pnpm --filter mobile android
pnpm --filter mobile ios
pnpm --filter mobile web
pnpm --filter mobile lint
pnpm --filter mobile typecheck
pnpm --filter mobile exec expo start -c        # vider le cache Metro
pnpm --filter mobile exec expo start --tunnel  # si le QR ne se connecte pas
```

Web :

```bash
pnpm --filter web dev
pnpm --filter web lint
pnpm --filter web typecheck
pnpm --filter web build
```

## 9. Variables d'environnement

Copier `apps/web/.env.example` vers `apps/web/.env.local`.

| Variable | Rôle | Obligatoire |
| --- | --- | --- |
| `ELEVENLABS_API_KEYS` | Clés ElevenLabs séparées par des virgules | Non |
| `ELEVENLABS_VOICE_ID` | Voix ElevenLabs | Non |
| `ELEVENLABS_MODEL_ID` | Modèle ElevenLabs | Non |
| `AI_OPENAI_API_KEY` | Fournisseur compatible OpenAI | Non |
| `AI_OPENAI_BASE_URL` | URL du fournisseur compatible | Non |
| `AI_OPENAI_MODEL` | Modèle compatible OpenAI | Non |
| `AI_ANTHROPIC_API_KEY` | Fournisseur Anthropic | Non |
| `AI_ANTHROPIC_MODEL` | Modèle Anthropic | Non |

Sans clé ElevenLabs, la voix se rabat sur `public/audio/welcome.mp3` puis sur la
synthèse vocale du navigateur. Sans clé IA, `lib/ai` utilise le stub local.

## 10. Vérifications effectuées

- `pnpm typecheck` : web + mobile OK.
- `pnpm --filter web lint` : OK.
- `pnpm --filter mobile lint` : OK.
- `pnpm build:web` : OK (compilation, TypeScript, pages statiques, route `/api/tts`).
- `expo-doctor` : 20/20.
- `pnpm --filter mobile exec expo export --platform web` : OK.
- `pnpm dev:web` : page servie en 200, contenu vérifié.
- `next start` en production : page servie en 200.

## 11. Limites et reste à faire

- Le nom « Olympe », les textes et les logos sont des placeholders.
- `apps/mobile/assets/audio/welcome.mp3` n'est pas fourni : la voix de l'appareil
  est utilisée pour l'instant.
- Auth, base de données, IA, PWA/Serwist et internationalisation sont installés mais
  pas branchés.
- Aucun build EAS ni test sur téléphone physique n'a été fait.
- Les icônes et le splash mobile sont encore ceux d'Expo.
- Le rendu 3D n'a pas été contrôlé visuellement dans un navigateur ; seuls le build
  et le HTML servi ont été vérifiés.
- Rien n'est commité : le dépôt `Olympe` n'a encore aucun commit.
- Le dossier source `redshalk-3d-base-corridor` est conservé à côté, avec ses
  modifications non commitées.

## 12. Où coder

- Web : `apps/web/app`, `components`, `config`, `content`, `lib`.
  Les textes sont dans `content/landing.fr.ts`, le thème dans `config/theme.ts`,
  les modules 3D dans `config/corridor.ts`.
- Mobile : `apps/mobile/src/app/index.tsx` pour l'écran, `src/content/welcome.ts`
  pour les textes, `src/constants/theme.ts` pour les couleurs.
- Documentation : `ABOUT.md` (racine), `BASE.md`.

## 13. À venir

- Initialisation des packages partagés (`packages/contracts`, `packages/ai`, `packages/a11y`, `packages/i18n`)
- Initialisation du package `packages/atlas` pour la logique du module langue des signes
- Configuration du backend (Better Auth, Drizzle ORM, Neon Postgres)
- Configuration des variables d'environnement
- Écriture des pipelines CI/CD
- Tests finaux et déploiement