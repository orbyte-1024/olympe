import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { AuthPage } from "@/components/auth/auth-page"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth")
  return { title: t("loginMetaTitle"), description: t("loginIntro") }
}

export default function LoginPage() {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  return <AuthPage mode="login" googleEnabled={googleEnabled} />
}