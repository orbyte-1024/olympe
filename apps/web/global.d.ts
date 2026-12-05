import type atlas from "./content/atlas.fr";
import type hero from "./content/hero.fr";
import type site from "./content/site.fr";
import type { Locale } from "./lib/locale";

// hero.*.ts are `as const`: widen their literal strings so every locale matches the shape.
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

// Typed message keys: an unknown key passed to t() fails typecheck.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Widen<typeof hero> & typeof site & { atlas: typeof atlas };
  }
}
