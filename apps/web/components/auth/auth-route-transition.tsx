"use client"

import { usePathname } from "next/navigation"

import { AuthPage } from "@/components/auth/auth-page"

export function AuthRouteTransition({ googleEnabled }: { googleEnabled: boolean }) {
  const pathname = usePathname()

  return <AuthPage mode={pathname.endsWith("/register") ? "register" : "login"} googleEnabled={googleEnabled} />
}
