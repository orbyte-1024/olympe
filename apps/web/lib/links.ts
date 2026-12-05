// URLs des deux CTA. Les définir dans .env.local, ou dans les variables du déploiement.
// Le dièse de repli garde le lien focusable au clavier tant que la valeur manque.
export const LINKS = {
  webapp: process.env.NEXT_PUBLIC_WEBAPP_URL ?? "#",
  apk: process.env.NEXT_PUBLIC_APK_URL ?? "#",
} as const;
