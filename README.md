# Olympe

Monorepo du projet : une landing 3D sur le web, une application mobile Expo, et une extension navigateur.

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
- `packages/` — packages partagés : a11y, ai, contracts, i18n, atlas.
- `content/` — audios MP3 pré-générés, base FAQ, logos HD, médias Atlas.
- `docker/` — Dockerfile de secours.

## Notes

- `.npmrc` utilise `node-linker=hoisted` : Next et Expo partagent le même `node_modules`.
- `ABOUT.md` est versionné pour que `pnpm typecheck` marche sans lancer la doc d'abord.
- Les packages `apps/extension` est un starter WXT rattaché au monorepo (son ancien dépôt Git vide a été retiré).
- Le nom « Olympe » et les textes sont des placeholders à remplacer le jour J.

## Vérifié

- `pnpm typecheck` : web + mobile OK.
- `pnpm --filter web lint` et `pnpm --filter mobile lint` : OK.
- `pnpm build:web` : OK.
- `expo-doctor` : 20/20.
- `pnpm dev:web` : page servie en 200.

## À venir

- Initialisation des packages partagés (`packages/contracts`, `packages/ai`, `packages/a11y`, `packages/i18n`)
- Initialisation du package `packages/atlas` pour la logique du module langue des signes
- Configuration du backend (Better Auth, Drizzle ORM, Neon Postgres)
- Configuration des variables d'environnement
- Écriture des pipelines CI/CD
- Tests finaux et déploiement