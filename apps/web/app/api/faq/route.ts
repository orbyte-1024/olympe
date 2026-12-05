import { localeSchema, type FaqResponse } from "@olympe/contracts";
import { NextResponse } from "next/server";
import en from "../../../content/site.en";
import fr from "../../../content/site.fr";
import mg from "../../../content/site.mg";

const SITES = { fr, en, mg } as const;

export function GET(request: Request) {
  const locale = localeSchema.safeParse(new URL(request.url).searchParams.get("locale"));
  if (!locale.success) return NextResponse.json({ error: "invalid_locale" }, { status: 400 });

  const body: FaqResponse = {
    locale: locale.data,
    items: Object.entries(SITES[locale.data].faq.items).map(([key, item]) => ({ key, ...item })),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" } });
}
