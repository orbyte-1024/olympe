import { localeSchema, type FaqResponse } from "@olympe/contracts";
import { apiError, withRequest } from "../../../lib/api/http";
import en from "../../../content/site.en";
import fr from "../../../content/site.fr";
import mg from "../../../content/site.mg";

const SITES = { fr, en, mg } as const;

export const GET = withRequest((request) => {
  const locale = localeSchema.safeParse(new URL(request.url).searchParams.get("locale"));
  if (!locale.success) return apiError(400, "invalid_locale");

  const body: FaqResponse = {
    locale: locale.data,
    items: Object.entries(SITES[locale.data].faq.items).map(([key, item]) => ({ key, ...item })),
  };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" } });
});
