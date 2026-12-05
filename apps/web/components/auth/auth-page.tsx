"use client"

import Link from "next/link"
import { useTranslations } from "next-intl"
import { useReducedMotionPreference } from "@/lib/preferences"
import { useState, type FormEvent } from "react"
import { AnimatePresence, motion } from "framer-motion"

type AuthMode = "login" | "register"

export function AuthPage({ mode }: { mode: AuthMode }) {
  const t = useTranslations("auth")
  const hero = useTranslations("hero")
  const isRegister = mode === "register"
  const prefersReducedMotion = useReducedMotionPreference()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: "error" | "info"; text: string } | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (
      (isRegister && !fullName.trim()) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 8
    ) {
      setFeedback({
        kind: "error",
        text: t("invalid"),
      })
      return
    }

    setFeedback({
      kind: "info",
      text: t("unavailable"),
    })
  }

  return (
    <main className="relative min-h-svh overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/hero-bg.png')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(17,24,31,0.3)_0%,rgba(17,24,31,0.08)_45%,rgba(17,24,31,0.2)_100%)]"
      />

      <div className="relative mx-auto flex min-h-svh w-full max-w-[1440px] flex-col justify-end px-4 pt-8 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.8fr)] lg:items-center lg:gap-16 lg:px-16 lg:py-12">
        <section
          aria-labelledby="auth-hero-title"
          className="flex min-h-[230px] flex-col justify-end px-2 pb-7 pt-12 text-white sm:px-6 lg:min-h-0 lg:justify-center lg:pb-0"
        >
          <Link
            href="/"
            className="mb-9 w-fit rounded-full border border-white/40 bg-black/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Olympe
          </Link>
          <p className="mb-3 text-sm text-white/90">{hero("brand")}</p>
          <h1
            id="auth-hero-title"
            className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-balance drop-shadow-[0_2px_12px_rgba(0,0,0,0.28)] sm:text-5xl lg:text-6xl"
          >
            {hero("headlineFirst")}
            <br />
            {hero("headlineSecond")}
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
            {t("tagline")}
          </p>
        </section>

        <div className="w-full [perspective:1200px]">
          <AnimatePresence mode="wait" initial={false} custom={isRegister ? 1 : -1}>
            <motion.section
              key={mode}
              custom={isRegister ? 1 : -1}
              variants={{
                enter: (direction: number) => ({
                  opacity: prefersReducedMotion ? 0 : 1,
                  rotateY: prefersReducedMotion ? 0 : direction * 90,
                }),
                center: { opacity: 1, rotateY: 0 },
                exit: (direction: number) => ({
                  opacity: prefersReducedMotion ? 0 : 1,
                  rotateY: prefersReducedMotion ? 0 : direction * -90,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                duration: prefersReducedMotion ? 0.18 : 0.26,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ backfaceVisibility: "hidden", transformStyle: "preserve-3d" }}
              aria-labelledby="auth-form-title"
              className="w-full rounded-t-[28px] border border-border/70 bg-background/95 px-6 pb-8 pt-7 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)] backdrop-blur-md sm:px-9 sm:pt-9 lg:rounded-[28px]"
            >
              <div className="mb-7">
                <p className="mb-2 text-sm font-medium text-brand">Olympe</p>
                <h2 id="auth-form-title" className="text-3xl font-semibold tracking-tight text-foreground">
                  {isRegister ? t("registerTitle") : t("loginTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {isRegister
                    ? t("registerIntro")
                    : t("loginIntro")}
                </p>
              </div>

              <form onSubmit={submit} className="space-y-5">
                {isRegister && (
                  <div className="space-y-2">
                    <label htmlFor="auth-name" className="text-sm font-medium text-foreground">
                      {t("fullName")}
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      autoComplete="name"
                      autoCapitalize="words"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder={t("fullNamePlaceholder")}
                      className="h-13 w-full rounded-2xl border border-input bg-background px-4 text-base text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor="auth-email" className="text-sm font-medium text-foreground">
                    {t("email")}
                  </label>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    inputMode="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t("emailPlaceholder")}
                    className="h-13 w-full rounded-2xl border border-input bg-background px-4 text-base text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor="auth-password" className="text-sm font-medium text-foreground">
                      {t("password")}
                    </label>
                    <button
                      type="button"
                      aria-pressed={passwordVisible}
                      onClick={() => setPasswordVisible((visible) => !visible)}
                      className="min-h-11 rounded-lg px-2 text-sm font-medium text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {passwordVisible ? t("hidePassword") : t("showPassword")}
                    </button>
                  </div>
                  <input
                    id="auth-password"
                    name="password"
                    type={passwordVisible ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    minLength={8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t("passwordPlaceholder")}
                    className="h-13 w-full rounded-2xl border border-input bg-background px-4 text-base text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
                    required
                  />
                </div>

                {feedback && (
                  <p
                    aria-live="polite"
                    className={`text-sm leading-relaxed ${feedback.kind === "error" ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {feedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-14 w-full rounded-2xl bg-brand px-5 text-base font-semibold text-brand-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {isRegister ? t("registerSubmit") : t("loginSubmit")}
                </button>
              </form>

              <p className="mt-7 text-center text-sm text-muted-foreground">
                {isRegister ? t("hasAccount") : t("noAccount")}{" "}
                <Link
                  href={isRegister ? "/login" : "/register"}
                  onClick={() => {
                    setPassword("")
                    setPasswordVisible(false)
                    setFeedback(null)
                  }}
                  className="rounded-sm font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {isRegister ? t("toLogin") : t("toRegister")}
                </Link>
              </p>
            </motion.section>
          </AnimatePresence>
        </div>
      </div>
    </main>
  )
}
