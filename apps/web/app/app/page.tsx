import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AppHub } from "@/components/app/app-hub";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("appHub");
  return { title: t("metaTitle") };
}

export default function AppPage() {
  return <AppHub />;
}
