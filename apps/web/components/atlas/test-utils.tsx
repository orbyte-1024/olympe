import type { ReactElement } from "react";
import { NextIntlClientProvider } from "next-intl";
import { render, type RenderOptions } from "@testing-library/react";
import atlasFr from "@/content/atlas.fr";
import heroFr from "@/content/hero.fr";
import siteFr from "@/content/site.fr";

// Same merge order as i18n/request.ts, so tests see the real French messages.
const messages = { ...heroFr, ...siteFr, atlas: atlasFr };

/** Renders a component inside the French next-intl provider used by the app. */
export function renderWithI18n(ui: ReactElement, options?: RenderOptions) {
  return render(
    <NextIntlClientProvider
      locale="fr"
      timeZone="Indian/Antananarivo"
      messages={messages}
    >
      {ui}
    </NextIntlClientProvider>,
    options,
  );
}
