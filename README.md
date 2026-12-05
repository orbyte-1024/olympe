<p align="center">
  <img src="content/logos/banner.jpg" alt="Olympe, le numérique lisible par chacun" width="100%">
</p>

<p align="center">
  <strong>Olympe rend le numérique lisible par chacun.</strong><br>
  L’application lit la page à voix haute, adapte l’affichage à chaque personne,<br>
  comprend les demandes en langage courant et continue de fonctionner sur une connexion fragile.<br>
  En français, en malgache et en anglais.
</p>

<p align="center">
  <a href="https://olympe-mg.vercel.app"><img alt="Ouvrir l’application web" src="https://img.shields.io/badge/application-olympe--mg.vercel.app-AFAFD0?style=for-the-badge&labelColor=161616"></a>
  <a href="https://olympe-mg.vercel.app/download"><img alt="Télécharger l’application Android" src="https://img.shields.io/badge/android-t%C3%A9l%C3%A9charger-F5A8B6?style=for-the-badge&labelColor=161616"></a>
  <a href="https://github.com/orbyte-1024/olympe/actions/workflows/ci.yml"><img alt="Intégration continue" src="https://img.shields.io/github/actions/workflow/status/orbyte-1024/olympe/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=161616&color=6EBCCB"></a>
</p>

<p align="center">
  <img alt="Langues : français, malgache, anglais" src="https://img.shields.io/badge/langues-fr%20%7C%20mg%20%7C%20en-FAD7C2?style=flat-square&labelColor=161616">
  <img alt="Hackathon Inclusion à travers le digital, Antananarivo" src="https://img.shields.io/badge/hackathon-Inclusion%20%C3%A0%20travers%20le%20digital-AFAFD0?style=flat-square&labelColor=161616">
  <img alt="Web, Android et extension" src="https://img.shields.io/badge/plateformes-web%20%7C%20android%20%7C%20extension-6EBCCB?style=flat-square&labelColor=161616">
</p>

<img src="docs/readme/divider.png" alt="" width="100%">

## Sommaire

- [Pourquoi Olympe](#pourquoi-olympe)
- [Ce que l’on peut faire](#ce-que-lon-peut-faire)
- [Le panthéon d’Olympe](#le-panthéon-dolympe)
- [Comment fonctionnent les IA](#comment-fonctionnent-les-ia)
- [La stack](#la-stack)
- [Architecture du dépôt](#architecture-du-dépôt)
- [Démarrer en local](#démarrer-en-local)
- [Sécurité et vie privée](#sécurité-et-vie-privée)
- [Qualité et déploiement](#qualité-et-déploiement)
- [Pour aller plus loin](#pour-aller-plus-loin)

<img src="docs/readme/divider.png" alt="" width="100%">

## Pourquoi Olympe

Un texte trop petit, une consigne en anglais, une vidéo sans sous-titres : il suffit d’un détail
pour qu’une démarche en ligne devienne un mur. Olympe lève ces obstacles pour les personnes
malvoyantes, sourdes, à mobilité réduite ou peu à l’aise avec l’écrit, y compris avec un
téléphone modeste et une connexion lente, ce qui est encore le quotidien d’une grande partie
de Madagascar.

Le projet est né au hackathon **« Inclusion à travers le digital »** à Antananarivo, organisé
par **Red Shalk Inclusion**, **JCI Antananarivo** et **In Charge Madagascar**.

Trois principes guident chaque choix :

- **Sans compte.** Tout fonctionne en invité. Un compte sert seulement à retrouver ses réglages
  sur un autre appareil.
- **Hors ligne d’abord.** Le site s’installe comme une application, garde les pages déjà vues et
  allège son affichage quand le réseau faiblit.
- **Aucune donnée de santé.** Olympe ne demande jamais de handicap ni de diagnostic : seulement
  des réglages d’affichage.

## Ce que l’on peut faire

| | Sur le web | Sur Android | Dans l’extension |
| --- | :---: | :---: | :---: |
| Régler la taille du texte, le contraste, la police pour la dyslexie, les palettes pour daltoniens et les animations | oui | | oui |
| Demander à Hermès, en langage courant : « agrandis le texte et lis la page » | oui | | |
| Simplifier un texte difficile (Ariane) | oui, via Hermès | | oui, sur la sélection |
| Poser une question sur l’événement (Pythie) | oui | oui | |
| Dicter au lieu de taper (Écho) | oui | oui, même hors ligne | |
| Écouter la voix d’accueil avec sous-titres (Calliope) | oui | | |
| Lire la page à voix haute | oui | | oui |
| Apprendre la langue des signes (Atlas) | oui, en cours | | |
| Utiliser l’application hors ligne | oui (PWA) | oui (mode léger) | |
| Se connecter : e-mail et mot de passe, code par e-mail, Google, passkey ou invité | oui | oui, sans passkey | |

<img src="docs/readme/divider.png" alt="" width="100%">

## Le panthéon d’Olympe

Chaque fonction d’intelligence artificielle porte le nom d’une figure grecque dont l’histoire
ressemble à son rôle. Ces noms servent aux personnes (l’équipe, le jury, les utilisateurs) ;
dans le code, les routes et les variables gardent leurs noms techniques.

<table>
  <tr>
    <td align="center" width="33%"><a href="#hermès-lassistant-qui-agit-sur-linterface"><img src="docs/readme/pantheon/hermes.webp" width="240" alt="Hermès, l’assistant"></a></td>
    <td align="center" width="33%"><a href="#hermès-lassistant-qui-agit-sur-linterface"><img src="docs/readme/pantheon/ariane.webp" width="240" alt="Ariane, la simplification"></a></td>
    <td align="center" width="33%"><a href="#hermès-lassistant-qui-agit-sur-linterface"><img src="docs/readme/pantheon/pythie.webp" width="240" alt="Pythie, les réponses FAQ"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="#écho-la-dictée-vocale"><img src="docs/readme/pantheon/echo.webp" width="240" alt="Écho, la dictée vocale"></a></td>
    <td align="center"><a href="#calliope-la-voix-daccueil"><img src="docs/readme/pantheon/calliope.webp" width="240" alt="Calliope, la voix d’accueil"></a></td>
    <td align="center"><a href="#iris-et-hestia-ce-qui-vient-ensuite"><img src="docs/readme/pantheon/iris.webp" width="240" alt="Iris, la traduction"></a></td>
  </tr>
  <tr>
    <td align="center"><a href="#hydre-la-chaîne-de-fournisseurs"><img src="docs/readme/pantheon/hydre.webp" width="240" alt="Hydre, les fournisseurs IA"></a></td>
    <td align="center"><a href="#iris-et-hestia-ce-qui-vient-ensuite"><img src="docs/readme/pantheon/hestia.webp" width="240" alt="Hestia, l’IA hors ligne"></a></td>
    <td align="center"><a href="#pour-aller-plus-loin"><img src="docs/readme/pantheon/atlas.webp" width="240" alt="Atlas, la langue des signes"></a></td>
  </tr>
</table>

| Nom | Rôle dans Olympe | Pourquoi cette figure | État |
| --- | --- | --- | --- |
| **Hermès** | Assistant qui agit sur l’interface : langue, taille du texte, lecture à voix haute | Messager et guide des dieux : il comprend la demande, puis il agit | En ligne (web) |
| **Ariane** | Simplification de texte | Son fil fait sortir du labyrinthe, comme une réécriture simple fait sortir d’un texte dense | En ligne, via Hermès et l’extension |
| **Pythie** | Réponses à la FAQ de l’événement en fr, mg et en | L’oracle que l’on venait interroger | En ligne, via Hermès et `GET /api/faq` |
| **Écho** | Dictée vocale (Whisper) | La nymphe qui répète ce qu’elle entend | En ligne (web et mobile) |
| **Calliope** | Voix d’accueil (ElevenLabs) | La muse dont le nom signifie « belle voix » | En ligne |
| **Iris** | Traduction entre fr, mg et en | La messagère arc-en-ciel qui relie les mondes | Prête dans `packages/ai`, pas encore branchée |
| **Hydre** | Chaîne de secours entre Groq, Gemini, OpenRouter et NVIDIA | Coupez une tête, une autre prend le relais | En ligne (serveur) |
| **Hestia** | IA sur le téléphone, sans réseau | Déesse du foyer, qui ne quitte jamais la maison | Prévue |
| **Atlas** | Apprentissage de la langue des signes | Il porte le monde ; nom choisi par l’équipe pour le module d’apprentissage | En cours |

<p><sub>Illustrations : œuvres du domaine public retravaillées aux couleurs d’Olympe. <a href="docs/readme/pantheon/CREDITS.md">Sources et licences</a>.</sub></p>

<img src="docs/readme/divider.png" alt="" width="100%">

## Comment fonctionnent les IA

### Vue d’ensemble

Les trois clients parlent à une seule API, hébergée avec le site sur Vercel. Les clés des
fournisseurs d’IA et de voix restent sur le serveur : ni le navigateur, ni le téléphone, ni
l’extension n’en voient jamais une.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "15px", "primaryColor": "#EEEBF8", "primaryTextColor": "#161616", "primaryBorderColor": "#8E8FC0", "lineColor": "#8E8FC0", "clusterBkg": "#F7F5FC", "clusterBorder": "#AFAFD0", "edgeLabelBackground": "#FFFFFF", "titleColor": "#161616"}}}%%
flowchart LR
  subgraph clients["Clients"]
    web["Site web et PWA<br/>Next.js"]
    mob["Application Android<br/>Expo"]
    ext["Extension navigateur<br/>WXT"]
  end
  subgraph api["API Olympe, sur Vercel"]
    asst["/api/assistant<br/>Hermès, Ariane, Pythie"]
    stt["/api/stt<br/>Écho"]
    tts["/api/tts<br/>Calliope"]
    auth["/api/auth et /api/me<br/>comptes et réglages"]
    misc["/api/faq et /api/telemetry"]
  end
  hydre{{"Hydre<br/>packages/ai"}}
  subgraph prov["Fournisseurs"]
    groq["Groq"]
    gem["Gemini"]
    orr["OpenRouter"]
    nv["NVIDIA NIM"]
    el["ElevenLabs"]
  end
  db[("Neon Postgres<br/>Drizzle ORM")]

  clients -->|"client typé<br/>@olympe/contracts"| api
  asst --> hydre
  hydre --> groq & gem & orr & nv
  stt -->|"Whisper"| groq
  tts --> el
  auth --> db
  misc --> db

  classDef client fill:#FDEEE6,stroke:#F5A8B6,color:#161616
  classDef server fill:#EEEBF8,stroke:#8E8FC0,color:#161616
  classDef provider fill:#E4F3F6,stroke:#6EBCCB,color:#161616
  classDef store fill:#FBE3E8,stroke:#F5A8B6,color:#161616
  class web,mob,ext client
  class asst,stt,tts,auth,misc,hydre server
  class groq,gem,orr,nv,el provider
  class db store
```

Chaque requête et chaque réponse passe par les schémas Zod de `@olympe/contracts`, partagés par
le web, le mobile et l’extension. Si un champ change, la compilation échoue partout où il est
utilisé, avant toute mise en ligne.

### Hermès, l’assistant qui agit sur l’interface

Hermès vit dans le panneau de confort de lecture. On lui écrit (ou on lui dicte, grâce à Écho)
une demande en langage courant. Il ne répond pas seulement par du texte : il renvoie des
**actions** que l’interface applique elle-même. Le modèle ne touche jamais directement à la page.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "15px", "primaryColor": "#EEEBF8", "primaryTextColor": "#161616", "primaryBorderColor": "#8E8FC0", "lineColor": "#8E8FC0", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart TD
  ask["Demande en langage courant<br/>et langue de l’interface, rien d’autre"]
  quota{"Quota : 20 par minute<br/>par IP et par session"}
  valid{"Validation Zod<br/>1 000 caractères au plus"}
  prompt["Prompt système fixe :<br/>règles de sécurité et liste des outils"]
  model["Hydre interroge un modèle<br/>qui choisit des outils"]
  check{"Chaque appel d’outil<br/>revalidé par son schéma"}
  act["Actions : changer de langue,<br/>agrandir le texte, lire, arrêter"]
  ariane["Ariane : texte réécrit<br/>en phrases courtes"]
  pythie["Pythie : réponse tirée<br/>des fichiers de contenu, pas du modèle"]
  rejected["Outil inconnu ou arguments invalides :<br/>rejeté et signalé"]
  fallback["Analyseur déterministe fr, mg, en :<br/>langue, taille, lecture"]
  leak{"La réponse cite-t-elle<br/>les consignes internes ?"}
  neutral["Remplacée par<br/>un message neutre"]
  client["Le navigateur applique les actions<br/>et affiche la réponse"]
  e429["429 et délai d’attente"]
  e400["400 et champs en cause"]

  ask --> quota
  quota -->|"dépassé"| e429
  quota --> valid
  valid -->|"invalide"| e400
  valid --> prompt --> model --> check
  model -->|"aucun fournisseur ne répond<br/>ou appareil hors ligne"| fallback
  check --> act & ariane & pythie
  check --> rejected
  act & ariane & pythie --> leak
  leak -->|"oui"| neutral --> client
  leak -->|"non"| client
  fallback --> client

  classDef stop fill:#FFFFFF,stroke:#F5A8B6,color:#161616,stroke-dasharray: 4 3
  classDef god fill:#FDEEE6,stroke:#F5A8B6,color:#161616
  classDef safe fill:#E4F3F6,stroke:#6EBCCB,color:#161616
  class e429,e400,rejected,neutral stop
  class ariane,pythie,act god
  class quota,valid,check,leak safe
```

Les outils proposés au modèle sont `set_language`, `increase_text_size`, `read_page_aloud`,
`stop_reading`, `simplify_text` (Ariane) et `answer_faq` (Pythie). Le même schéma Zod décrit
chaque outil au modèle puis contrôle ses arguments avant exécution.

### Hydre, la chaîne de fournisseurs

Les offres gratuites des fournisseurs d’IA saturent vite. Hydre essaie donc les fournisseurs l’un
après l’autre, et chacun peut avoir plusieurs clés qui tournent. Tous parlent le format compatible
OpenAI ; Hydre les appelle avec `fetch`, sans SDK.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "15px", "primaryColor": "#E4F3F6", "primaryTextColor": "#161616", "primaryBorderColor": "#6EBCCB", "lineColor": "#8E8FC0", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart LR
  req(["Requête"]) --> g1["Groq<br/>gpt-oss-120b"]
  g1 -->|"429, erreur 5xx,<br/>délai ou réseau"| g2["Gemini<br/>flash-lite"]
  g2 -->|"échec"| g3["OpenRouter<br/>Nemotron, gratuit"]
  g3 -->|"échec"| g4["NVIDIA NIM<br/>Nemotron"]
  g4 -->|"échec"| fb["Mode dégradé :<br/>commandes simples"]
  g1 & g2 & g3 & g4 -->|"réponse"| ok(["Réponse"])

  classDef end1 fill:#EEEBF8,stroke:#8E8FC0,color:#161616
  classDef degraded fill:#FDEEE6,stroke:#F5A8B6,color:#161616
  class req,ok end1
  class fb degraded
```

- Plusieurs clés par fournisseur (`GROQ_API_KEYS=cle1,cle2`) sont utilisées à tour de rôle. Une
  clé qui reçoit un `429` est mise de côté 60 secondes.
- Chaque modèle peut être remplacé sans toucher au code (`GROQ_MODEL`, `GEMINI_MODEL`…), car les
  catalogues gratuits changent souvent.
- Les journaux notent une ligne par tentative (fournisseur, durée, raison de l’échec), jamais le
  prompt, la réponse ni une clé.

### Écho, la dictée vocale

Pour les personnes qui ne peuvent pas taper, chaque grand champ de texte se remplit à la voix.
Le parcours est le même partout : **Enregistrer, Arrêter, corriger le texte, Insérer**, avec
**Annuler** tant que le champ n’a pas changé.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "15px", "primaryColor": "#EEEBF8", "primaryTextColor": "#161616", "primaryBorderColor": "#8E8FC0", "lineColor": "#8E8FC0", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart TD
  rec["Enregistrer, puis Arrêter<br/>60 secondes au plus"] --> where{"Sur quel support ?"}
  where -->|"Web"| mr["MediaRecorder<br/>webm, ogg ou mp4"]
  mr --> api["POST /api/stt<br/>5 Mo au plus, langue en indice"]
  api --> whisper["Groq Whisper<br/>large-v3-turbo"]
  where -->|"Android"| local{"Modèle local<br/>téléchargé ?"}
  local -->|"oui"| wrn["whisper.rn sur le téléphone<br/>sans réseau"]
  local -->|"non, en ligne"| api
  whisper & wrn --> edit["Texte modifiable"] --> insert["Insérer, avec Annuler"]

  classDef device fill:#FDEEE6,stroke:#F5A8B6,color:#161616
  classDef cloud fill:#E4F3F6,stroke:#6EBCCB,color:#161616
  class rec,mr,wrn,edit,insert device
  class whisper cloud
```

L’audio n’est jamais conservé. Le serveur le garde en mémoire le temps de la requête, sans
l’écrire ni le journaliser. Sur le téléphone, l’enregistrement est supprimé après chaque
transcription, réussie ou non.

### Calliope, la voix d’accueil

La voix d’accueil est produite une fois par langue, puis servie comme un simple fichier : elle ne
coûte rien à l’écoute et fonctionne hors ligne une fois en cache.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontSize": "15px", "primaryColor": "#EEEBF8", "primaryTextColor": "#161616", "primaryBorderColor": "#8E8FC0", "lineColor": "#8E8FC0", "edgeLabelBackground": "#FFFFFF"}}}%%
flowchart LR
  text["Textes d’accueil<br/>fr, mg, en"] --> gen["pnpm voice:generate"]
  gen --> el["ElevenLabs<br/>multilingual v2"]
  el --> mp3["Fichiers MP3 statiques<br/>et manifeste des sous-titres"]
  mp3 --> player["Lecteur web<br/>sous-titres synchronisés"]
  player -.->|"fichier absent<br/>ou hors ligne"| synth["Synthèse vocale<br/>du navigateur"]

  classDef cloud fill:#E4F3F6,stroke:#6EBCCB,color:#161616
  classDef device fill:#FDEEE6,stroke:#F5A8B6,color:#161616
  class el cloud
  class player,synth device
```

### Iris et Hestia, ce qui vient ensuite

- **Iris** : le mode `translate` existe déjà dans `packages/ai` (prompts, limites, tests). Il reste
  à le proposer dans l’interface.
- **Hestia** : un petit modèle sur le téléphone, téléchargé en Wi-Fi, pour répondre aux commandes
  sans réseau.

### Les garde-fous communs

Tous les appels aux modèles passent par `buildAccessiblePromptContext` (`packages/ai/src/prompts`) :

- **Vie privée.** Seuls des champs connus du profil sont lus, puis traduits en consignes neutres
  (« phrases courtes, mots simples »). Noms, coordonnées, diagnostics et notes libres ne peuvent
  pas atteindre un prompt.
- **Injection de consignes.** Le message système ne contient que du texte de ce dépôt. Le texte
  d’une page ou d’un collage est placé dans des balises `<untrusted_content>` qu’il ne peut pas
  imiter, et les outils ne sont pas proposés quand ce contenu est présent.
- **Longueur.** Le niveau de simplification fixe la longueur des phrases et des réponses ; un
  texte trop long est coupé en fin de phrase, et le modèle en est prévenu.

<img src="docs/readme/divider.png" alt="" width="100%">

## La stack

| Couche | Technologies |
| --- | --- |
| **Web** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, next-intl 4, Framer Motion, GSAP, Three.js avec React Three Fiber, Radix UI, lucide |
| **Hors ligne** | Serwist (service worker et PWA), page hors ligne traduite, mode léger sur mobile |
| **Mobile** | Expo SDK 58, React Native 0.88, Expo Router, Reanimated 4, expo-audio, expo-network, expo-secure-store, whisper.rn |
| **Extension** | WXT 0.21, Manifest V3, React 19, `speechSynthesis` du navigateur |
| **API et contrats** | Route handlers Next.js, Zod 4, client typé partagé `@olympe/contracts` |
| **Comptes** | Better Auth 1.7 : e-mail et mot de passe, code par e-mail (Resend), Google, passkeys, invité, plugin Expo |
| **Données** | Neon Postgres 18 (pilote serverless en WebSocket), Drizzle ORM 0.45, Postgres dans Docker en local |
| **IA** | Groq, Google Gemini, OpenRouter et NVIDIA NIM, via l’API compatible OpenAI ; Whisper chez Groq et whisper.rn sur le téléphone |
| **Voix** | ElevenLabs (multilingual v2), synthèse vocale du navigateur en secours |
| **Outillage** | pnpm 10 (workspaces), Turborepo, Vitest 5, ESLint, Husky et commitlint |
| **Livraison** | GitHub Actions (Node 22, Postgres 18), Vercel (`iad1`), EAS Build pour l’APK |

### Polices et couleurs

| Rôle | Choix |
| --- | --- |
| Titres | Playfair Display |
| Texte | Inter |
| Option dyslexie | Atkinson Hyperlegible |
| Ciel de l’application | lavande `#AFAFD0`, pêche `#FAD7C2`, rose `#F5A8B6`, lagon `#6EBCCB` |
| Encre et action | encre `#161616`, bleu `#3C87F7` |

Le logo, les icônes et les règles d’usage sont dans [content/logos](content/logos/README.md).

<img src="docs/readme/divider.png" alt="" width="100%">

## Architecture du dépôt

```text
olympe/
├── apps/
│   ├── web/          Site Next.js, API, PWA, page Atlas
│   ├── mobile/       Application Expo (Android)
│   └── extension/    Extension navigateur WXT (Chrome, Edge, Brave, Firefox)
├── packages/
│   ├── ai/           Hydre : chaîne de fournisseurs, rotation des clés, prompts, Whisper
│   ├── contracts/    Schémas Zod et client d’API partagés
│   └── atlas/        Programme et progression du module de langue des signes
├── content/logos/    Identité visuelle : logo, icônes, bandeau
└── docs/             Guide développeur et illustrations du README
```

<img src="docs/readme/divider.png" alt="" width="100%">

## Démarrer en local

Il faut Node 22 ou plus récent, pnpm 10 et, au choix, Docker ou un accès à la base Neon de l’équipe.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # puis remplir les valeurs
docker compose up -d db                        # Postgres local sur le port 5433
pnpm --filter web db:migrate                   # crée les tables
pnpm --filter web dev                          # http://localhost:3000
```

Pour l’application mobile, lancer le site, puis `pnpm --filter mobile start` et scanner le QR code
avec Expo Go. Pour l’extension, `pnpm --filter extension build`, puis charger
`apps/extension/.output/chrome-mv3` dans `chrome://extensions`.

Une clé d’au moins un fournisseur d’IA suffit pour Hermès ; sans clé, l’assistant reste
utilisable en mode dégradé. Toutes les variables sont décrites dans le
[guide développeur](docs/DEVELOPMENT.md).

<img src="docs/readme/divider.png" alt="" width="100%">

## Sécurité et vie privée

- **Clés côté serveur uniquement.** Aucune clé dans une variable `NEXT_PUBLIC_*` ou `EXPO_PUBLIC_*` ;
  un test fait échouer la CI si du code client en lit une.
- **Limites de débit.** Cinq essais de connexion par minute, trois codes par e-mail, vingt
  requêtes IA par minute et par IP comme par session.
- **Erreurs sobres.** Une erreur indique le champ en cause, jamais le texte saisi, un message
  interne ni une trace.
- **Statistiques anonymes.** Les événements d’usage ne contiennent ni identifiant, ni adresse IP,
  ni texte libre, et sont effacés au bout de 90 jours.
- **Droit à l’effacement.** Le bouton « Supprimer mon compte » efface tout de suite le compte,
  les sessions, les passkeys et les réglages.
- **En-têtes de sécurité.** HSTS, politique de sécurité du contenu, pas d’intégration dans une
  autre page, micro limité au site.
- La page [/privacy](https://olympe-mg.vercel.app/privacy) détaille ce qui est conservé, où et
  combien de temps, en français, en anglais et en malgache.

## Qualité et déploiement

Chaque pull request passe par la CI : lint, vérification des types, tests (y compris contre une
vraie base Postgres) et build. La branche `main` est déployée en production sur Vercel, et chaque
pull request obtient un aperçu. Les commits suivent la convention `feat`, `fix`, `docs`…,
contrôlée par commitlint.

L’accessibilité fait partie des critères de relecture : contraste d’au moins 4,5:1, focus clavier
visible, cibles tactiles d’au moins 44 px, et respect de la préférence pour réduire les animations.

## Pour aller plus loin

| Document | Contenu |
| --- | --- |
| [Guide développeur](docs/DEVELOPMENT.md) | Variables d’environnement, base de données, API, voix, mobile, extension, déploiement, en anglais |
| [À propos](ABOUT.md) | Vision du produit et piliers |
| [Contribuer](CONTRIBUTING.md) | Branches, commits et relecture |
| [Identité visuelle](content/logos/README.md) | Logo, couleurs, icônes |
| [Crédits des illustrations](docs/readme/pantheon/CREDITS.md) | Œuvres d’origine et licences |

<img src="docs/readme/divider.png" alt="" width="100%">

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="content/logos/logo-white.png">
    <img src="content/logos/logo.png" alt="Olympe" width="180">
  </picture>
</p>

<p align="center">
  <sub>Conçu à Antananarivo pour le hackathon « Inclusion à travers le digital ».</sub>
</p>
