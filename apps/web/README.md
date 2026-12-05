# Le couloir — landing page

Application web du monorepo `inclusion-kit` (dossier `apps/web`). Landing page pour le hackathon
« Inclusion à travers le digital » : un couloir en coupe, huit salles, une caméra qui glisse
horizontalement au scroll. Base neutre et thémable, sans nom d'équipe dans l'interface.

## Démarrer

Depuis `inclusion-kit/` :

```bash
pnpm install
pnpm --filter web dev        # http://localhost:3000
pnpm --filter web lint
pnpm --filter web typecheck  # next typegen + tsc --noEmit
pnpm --filter web build
```

Copier `apps/web/.env.example` vers `apps/web/.env.local` :

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_WEBAPP_URL` | Lien « Accéder à l'application » du mur final |
| `NEXT_PUBLIC_APK_URL` | Lien « Télécharger pour Android » du mur final |
| `ELEVENLABS_*` | Voix de présentation (facultatif ; repli sur le navigateur) |
| `AI_*` | Fournisseurs IA préparés pour le jour J (facultatif) |

Sans URL de CTA, le lien pointe vers `#` mais reste focusable : remplacer les valeurs avant la démo.

## Stack

Next.js 16 (App Router, TypeScript strict) · React 19 · Tailwind CSS v4 via Turbopack ·
Three.js / React Three Fiber / drei · GSAP + ScrollTrigger · Framer Motion.

Répartition tenue : **GSAP** pilote tout ce qui suit le scroll (progression du store, caméra,
révélations de texte). **Framer Motion** ne touche que le chrome (header, panneau confort,
chargement). Aucun élément ne reçoit les deux.

## La scène

- Vue de profil, caméra centrée sur le mur du fond, champ de vision 56°, distance 6 unités,
  glissement en X au scroll. Aucune rotation de caméra ; micro-parallax de position en qualité
  élevée seulement.
- Huit modules configurables dans `config/corridor.ts` : bibliothèque, cadres + banc, statue,
  porte accessible, étagères, panneau lumineux, miroir + plante, mur des liens.
- Géométries fusionnées en quatre lots (architecture, objets, luminaires, ombres de contact) :
  une dizaine d'appels de dessin pour tout le décor.
- Éclairage procédural (`Lightformer`, aucun HDRI téléchargé), ombres de contact cuites,
  occlusion dans les couleurs de sommets, brouillard clair, tonemapping ACES, bloom léger.
- Textures canvas (dalles, rugosité, ombres), aucun GLB ni CDN au runtime.

### Trois niveaux de rendu

`lib/quality.ts` choisit au chargement : connexion économe, petit écran ou peu de mémoire →
**lite** ; milieu de gamme → **medium** ; sinon **high**. `PerformanceMonitor` (drei) peut
descendre d'un cran si les images ralentissent.

| | high | medium | lite |
| --- | --- | --- | --- |
| Bloom + ACES post | oui | non (ACES direct) | non |
| Reflets du sol | oui | non | non |
| Ombres de contact | oui | oui | non |
| Environnement procédural | 64 px | 32 px | non |
| DPR max | 1,6 | 1,25 | 1 |

`prefers-reduced-motion` et le réglage « Réduire les animations » suppriment le parallax, les
révélations et les transitions ; la caméra suit alors le scroll sans inertie.

### CTA ancrés sur le mur

Les deux liens du dernier mur sont de vrais `<a>` HTML. Une ancre 3D est projetée vers l'écran
(`components/three/CtaProjector.tsx`) et le bloc DOM suit le mur, parallax compris. Si WebGL ne
démarre pas, le bloc reste dans le flux de la section et demeure utilisable.

## Structure

```
app/                 layout, page, globals.css, api/tts
components/Journey   assemblage de la page (client)
components/three/    Scene, Corridor, geometry, CameraRig, Lights, textures, Effects, CtaProjector
components/ui/       header, dock, sections, CTA, confort, voix, préloader, poster, footer
config/              theme.ts (accent), corridor.ts (modules), content.ts (types)
content/             landing.fr.ts (tous les textes)
lib/                 store de scroll, qualité, préférences, liens, projection CTA, voice, ai/
public/logos/        logos provisoires des organisations
```

## Accessibilité

Lien d'évitement, navigation clavier complète (← → Début Fin), puces de section avec
`aria-current`, `aria-live` pour la section courante, focus visible, panneau de confort
(taille du texte, contraste élevé, animations réduites mémorisées), canvas `aria-hidden` et
textes réels dans le document, CTA en liens natifs, alternatives textuelles des logos.

## Performance

- Scène chargée en client uniquement (`next/dynamic`, `ssr: false`), chunk three séparé.
- Le canvas est `pointer-events: none` et mis en pause quand l'onglet est masqué.
- DPR plafonné par niveau, aucune texture téléchargée, reflets uniquement en `high`.
- Libération des géométries, textures et du compositeur différée pour rester compatible
  StrictMode.

## Limites connues

- Les logos de `public/logos/` sont provisoires ; les remplacer par les fichiers d'origine.
- Le nom « Inclusion numérique » et tous les textes de `content/landing.fr.ts` sont des
  placeholders à valider le jour J.
- Aucun fichier `welcome.mp3` n'est fourni : la voix dépend de la clé ou du navigateur.
- Le rendu 3D n'a pas été contrôlé dans un navigateur dans cet environnement : seuls le lint,
  le typage, le build et le HTML servi ont été vérifiés.
