import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth")
  return { title: t("loginMetaTitle"), description: t("loginIntro") }
}

export default function LoginPage() {
  return null
}
