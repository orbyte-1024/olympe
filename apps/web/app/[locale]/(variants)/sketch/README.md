# Hero illustré

La page d’accueil `/` et les démos `/fr/sketch`, `/mg/sketch` et `/en/sketch`
utilisent `@/components/ui/inclusion-hero`. Les textes sont dans `content/hero.*.ts`.

L’illustration locale `public/images/inclusion-footer.webp` est mise en cache à la
première visite par le service worker de l’application (`app/sw.ts`). Après tout remplacement, lancer
`pnpm --filter web measure:sky` et reporter le tableau dans `SKY` du composant.
L’animation réseau peut être désactivée avec `network={false}` ; la qualité `lite`
la coupe automatiquement.

Les logos sont provisoires. Les six voix attendues (trois par cas de visite) vont dans
`public/audio/inclusion-hero/<locale>/`, puis leurs chemins doivent être ajoutés à `AUDIO`
dans le service worker. Sans enregistrements, le navigateur utilise sa synthèse vocale.
La traduction malgache est à faire relire.
