# Inclusion Kit

Monorepo du projet : une landing 3D sur le web, une application mobile Expo.

État complet de la base (migration, dépendances, corrections, vérifications) :
voir [BASE.md](./BASE.md).

## Prérequis

- Node.js 20 ou plus (testé avec Node 26).
- pnpm 10 (`corepack enable` si besoin).

## Installer

```bash
pnpm install
```

## Démarrer

```bash
pnpm dev:web      # http://localhost:3000
pnpm dev:mobile   # Expo (téléphone, émulateur ou navigateur)
```

## Vérifier

```bash
pnpm typecheck    # web + mobile
pnpm build:web
```

## Variables d'environnement

- Web : copier `apps/web/.env.example` vers `apps/web/.env.local`.
  - `ELEVENLABS_*` : voix de bienvenue (facultatif, repli sur le mp3 puis la voix du navigateur).
  - `AI_*` : fournisseurs IA déjà lus par `lib/ai` (facultatif, repli sur le stub local).
- Mobile : rien à configurer pour le premier écran.

## Contenu

- `apps/web` — landing 3D (Next.js 16, React 19, Three.js, Tailwind v4).
- `apps/mobile` — premier écran Expo Router avec la bienvenue préchargée.
- `apps/extension` — extension navigateur (starter WXT).

## Dépendances préparées

Le web embarque déjà, en plus du couloir 3D : shadcn et Base UI, Better Auth,
Drizzle ORM et Neon, le AI SDK (Google, Groq, OpenAI-compatible, OpenRouter),
Zod, Zustand, next-intl, qrcode, Hono et Serwist. Rien n'est branché : ces paquets
sont là pour coder vite le jour J.

Le mobile embarque `expo-speech`, `expo-audio`, `expo-haptics`, `expo-video` et
AsyncStorage pour la voix, les médias et les réglages.

## Notes

- `.npmrc` utilise `node-linker=hoisted` : Next et Expo partagent le même `node_modules`.
- `apps/mobile/expo-env.d.ts` est versionné pour que `pnpm typecheck` marche sans lancer Expo.
- `apps/extension` est un starter WXT rattaché au monorepo (son ancien dépôt Git vide a été retiré).
- Le nom « Inclusion numérique » et les textes sont des placeholders à remplacer le jour J.

## Vérifié

- `pnpm typecheck` : web + mobile OK.
- `pnpm --filter web lint` et `pnpm --filter mobile lint` : OK.
- `pnpm build:web` : OK.
- `expo-doctor` : 20/20.
- `pnpm dev:web` : page servie en 200.
