"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

export function AccountPageClient({
  name,
  email,
  isAnonymous,
}: {
  name: string;
  email: string;
  isAnonymous: boolean;
}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [fullName, setFullName] = useState(name);
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await authClient.signUp.email({
        name: fullName.trim(),
        email: newEmail.trim(),
        password,
        callbackURL: "/account",
      });
      if (result.error) {
        setFeedback({ kind: "error", text: t("requestFailed") });
        return;
      }
      setFeedback({ kind: "info", text: t("accountCreated") });
      setPassword("");
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: t("networkError") });
    } finally {
      setIsPending(false);
    }
  }

  async function addPasskey() {
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await authClient.passkey.addPasskey({ name: "Olympe" });
      if (result.error) {
        setFeedback({ kind: "error", text: t("methodUnavailable") });
        return;
      }
      setFeedback({ kind: "info", text: t("passkeyAdded") });
    } catch {
      setFeedback({ kind: "error", text: t("networkError") });
    } finally {
      setIsPending(false);
    }
  }

  async function signOut() {
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setFeedback({ kind: "error", text: t("requestFailed") });
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: t("networkError") });
    } finally {
      setIsPending(false);
    }
  }

  async function deleteAccount() {
    setIsPending(true);
    setFeedback(null);
    try {
      const result = await authClient.deleteUser();
      if (result.error) {
        // Deleting needs a recent sign-in, so a stolen old session cannot erase the account.
        const text = result.error.code === "SESSION_EXPIRED" ? t("deleteNeedsFreshSession") : t("requestFailed");
        setFeedback({ kind: "error", text });
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: t("networkError") });
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="min-h-svh bg-background px-4 py-10 text-foreground sm:px-8">
      <section className="mx-auto w-full max-w-xl rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-9">
        <Link href="/" className="text-sm font-semibold text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          Olympe
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">{t("accountTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("accountIntro")}</p>

        <dl className="mt-7 space-y-4 rounded-2xl bg-muted/50 p-4">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">{t("accountEmail")}</dt>
            <dd className="mt-1 break-all text-sm font-medium">{isAnonymous ? t("guestAccount") : email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">{t("fullName")}</dt>
            <dd className="mt-1 text-sm font-medium">{name}</dd>
          </div>
        </dl>

        {isAnonymous && (
          <section className="mt-8 border-t border-border pt-7" aria-labelledby="convert-account-title">
            <h2 id="convert-account-title" className="text-xl font-semibold">{t("conversionTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("conversionIntro")}</p>
            <form onSubmit={createAccount} className="mt-5 space-y-4">
              <div className="space-y-2">
                <label htmlFor="account-name" className="text-sm font-medium">{t("accountName")}</label>
                <input
                  id="account-name"
                  name="name"
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="h-12 w-full rounded-xl border border-input bg-background px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="account-email" className="text-sm font-medium">{t("email")}</label>
                <input
                  id="account-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder={t("emailPlaceholder")}
                  className="h-12 w-full rounded-xl border border-input bg-background px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="account-password" className="text-sm font-medium">{t("accountPassword")}</label>
                <input
                  id="account-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-xl border border-input bg-background px-4 outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isPending}
                className="min-h-12 w-full rounded-xl bg-brand px-4 font-semibold text-brand-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring disabled:opacity-60"
              >
                {isPending ? t("working") : t("saveAccount")}
              </button>
            </form>
            <p className="mt-4 text-sm text-muted-foreground">
              {t("linkExistingAccount")}{" "}
              <Link href="/login" className="font-semibold text-brand underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {t("toLogin")}
              </Link>
            </p>
          </section>
        )}

        <section className="mt-8 flex flex-col gap-3 border-t border-border pt-7">
          <button
            type="button"
            disabled={isPending}
            onClick={() => void addPasskey()}
            className="min-h-12 rounded-xl border border-input px-4 font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            {t("addPasskey")}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => void signOut()}
            className="min-h-12 rounded-xl px-4 font-semibold text-muted-foreground hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
          >
            {t("signOut")}
          </button>
        </section>

        <section className="mt-8 border-t border-border pt-7" aria-labelledby="delete-account-title">
          <h2 id="delete-account-title" className="text-xl font-semibold">{t("deleteAccount")}</h2>
          {confirmingDelete ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("deleteConfirmBody")}</p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => void deleteAccount()}
                  className="min-h-12 rounded-xl border-2 border-destructive px-4 font-semibold text-destructive hover:bg-destructive/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  {isPending ? t("working") : t("deleteConfirm")}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-12 rounded-xl border border-input px-4 font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                >
                  {t("deleteCancel")}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setConfirmingDelete(true)}
              className="mt-4 min-h-12 w-full rounded-xl border border-destructive/60 px-4 font-semibold text-destructive hover:bg-destructive/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              {t("deleteAccount")}
            </button>
          )}
          <p className="mt-4 text-sm">
            <Link href="/privacy" className="text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              {t("privacyLink")}
            </Link>
          </p>
        </section>

        {feedback && (
          <p role={feedback.kind === "error" ? "alert" : "status"} className={`mt-5 text-sm ${feedback.kind === "error" ? "text-destructive" : "text-muted-foreground"}`}>
            {feedback.text}
          </p>
        )}
      </section>
    </main>
  );
}
