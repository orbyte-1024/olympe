# Thématiser en 30 minutes

Ordre conseillé le jour J : nom et textes (10 min), accent (2 min), URLs (2 min), logos (10 min),
modules (5 min), vérifications.

## 1. Nom et textes — `content/landing.fr.ts`

Un seul fichier. Y changer :

- `app.name` : nom de l'application, affiché dans l'en-tête et le chargement.
- `app.tagline` : précision discrète à côté du nom (événement, lieu).
- `hero` : titre, chapeau, méta, indication de défilement, libellé du bouton d'entrée.
- `sections[]` : une entrée par module, avec `id`, `nav` (puce), `title`, `body`, `note`.
- `links` : titres et libellés du mur final.
- `organisers`, `comfort`, `labels`, `voice` : libellés d'interface.

**Le `id` d'une section doit rester égal au `sectionId` d'un module** (`config/corridor.ts`), sinon
l'étape disparaît du parcours. Ajouter une section = ajouter un module (voir § 5).

## 2. Accent — `config/theme.ts`

```ts
accent: "#6f6f6f", // rouge Red Shalk par exemple
```

Valeur injectée sur `<body>` (`--accent`), lue par la jauge de progression, les pastilles de
surtitre et la puce des notes. L'accent ne porte **aucun texte** : garder un ton assez sombre
pour rester lisible en contraste élevé. Les neutres (papier, encre, filets, ombres) sont dans
`app/globals.css`, bloc `:root`.

## 3. URLs des CTA

Dans `apps/web/.env.local` :

```bash
NEXT_PUBLIC_WEBAPP_URL=https://…
NEXT_PUBLIC_APK_URL=https://…/application.apk
```

Les deux liens du mur final s'ouvrent dans un nouvel onglet. Sans valeur, le repli `#` garde le
lien focusable mais ne mène nulle part : à renseigner avant la démo.

## 4. Logos — `public/logos/`

Remplacer les trois fichiers en gardant les noms (`red-shalk.svg`, `jci-antananarivo.svg`,
`in-charge-madagascar.svg`). Les proportions sont respectées automatiquement dans les cadres 3D
et dans la bande « Organisé par ». Les cadres du mur final n'affichent que **Red Shalk** et
**JCI** ; In Charge reste dans la mention « Organisé par ».

## 5. Modules du couloir — `config/corridor.ts`

```ts
{ id: "m2-constat", kind: "frames", sectionId: "constat", enabled: true }
```

- `kind` : `library`, `frames`, `statue`, `door`, `shelves`, `lightpanel`, `mirror`, `cta`.
- `enabled: false` retire le module du décor **et** du parcours (la caméra se recale seule).
- Réordonner la liste réordonne le couloir ; les puces suivent.
- `CORRIDOR` règle la géométrie : largeur de module, hauteur, distance et focale caméra,
  largeur du panneau CTA.

Les logos du mur sont dans `WALL_LOGOS` (deux entrées, jamais In Charge).

## 6. Typographie et surfaces

Polices chargées dans `app/layout.tsx` via `next/font` (Space Grotesk + Inter). Changer une famille
= changer l'import et la variable `--font-display` ou `--face-ui` dans `app/globals.css`.
Rayons, hauteurs de header et de dock, ombres empilées, palette : `:root` de `app/globals.css`.

## 7. Qualité 3D

Le niveau part de l'appareil et de la connexion (`lib/quality.ts`), puis peut descendre via le
moniteur de performance. Pour forcer un niveau pendant la démo, modifier la valeur de retour de
`detectQuality()`. En `lite` : pas de bloom, pas de reflets, pas d'ombres, DPR 1.

## 8. Vérifier

```bash
pnpm lint && pnpm typecheck && pnpm build
```

Puis, sur le build : contraste du texte (AA), navigation au clavier (← → Début Fin), panneau
confort, CTA focusables au clavier, rendu téléphone (le couloir recule, la caméra ne s'incline pas).
