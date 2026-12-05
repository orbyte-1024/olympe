// URLs des deux CTA. Les définir dans .env.local, ou dans les variables du déploiement.
// Le dièse de repli garde le lien focusable au clavier tant que la valeur manque.
export const LINKS = {
  webapp: process.env.NEXT_PUBLIC_WEBAPP_URL ?? "#",
  // The download page holds the QR code and the stable /apk link.
  apk: "/download",
} as const;
