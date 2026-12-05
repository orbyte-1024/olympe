import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { AccountPageClient } from "./account-page-client";
import { getSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("accountMetaTitle") };
}

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <AccountPageClient
      name={session.user.name}
      email={session.user.email}
      isAnonymous={session.user.isAnonymous === true}
    />
  );
}
