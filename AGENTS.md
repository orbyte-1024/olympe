# Agent instructions

Read this before changing anything in the repository. Package-level `AGENTS.md` files
(`apps/web/AGENTS.md`, `apps/mobile/AGENTS.md`) add rules for their folder.

## Atlas must look like the rest of Olympe

Atlas (sign-language learning) lives in `apps/web/app/atlas/`, `apps/web/components/atlas/`
and `packages/atlas/`. Today it looks like a separate app: a flat `#f4f4f4` page with blue
radial gradients. The rest of Olympe sits on a landscape (lavender-to-peach sky, sea,
cliffs, wildflowers). Make Atlas part of the same world.

### Background: the same one as the whole app

- Use `/images/hero-bg.png`, the image behind the landing hero (`components/homie-template/hero-section.tsx`)
  and the login/register pages (`components/auth/auth-page.tsx`).
- Copy the auth page pattern, the reference for "content on top of the landscape":

  ```tsx
  <main className="relative min-h-svh overflow-hidden bg-background">
    <div aria-hidden="true" className="fixed inset-0 bg-cover bg-center"
         style={{ backgroundImage: "url('/images/hero-bg.png')" }} />
    <div aria-hidden="true"
         className="fixed inset-0 bg-[linear-gradient(180deg,rgba(17,24,31,0.3)_0%,rgba(17,24,31,0.08)_45%,rgba(17,24,31,0.2)_100%)]" />
    <div className="relative">{/* Atlas content */}</div>
  </main>
  ```

  Use `fixed` (not `absolute`) because Atlas pages scroll and are longer than one screen.
- Remove the radial-gradient `div` in `AtlasFrame` (`atlas-learning-page.tsx`). Do not add
  new gradients, blobs or colours on top of the image.
- Content goes on surfaces that keep text readable over the photo, like the auth card:
  `bg-background/95 backdrop-blur-md`, `border-border/70`, `rounded-[28px]` for the main
  panels, the existing shadow
  `shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_8px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.08)]`.
  Never put body text straight on the image. Headings placed on the image are white with
  the auth page's `drop-shadow`, like "L'inclusion, à travers le digital".

### Same design language

- Tokens only: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`,
  `bg-brand`, `text-brand`, `border-border`, `ring`. No hex values or Tailwind palette
  colours (`blue-500`…) in Atlas components. Dark mode, high contrast and the reading
  palettes from the comfort panel must keep working, so check them in the comfort panel.
- Type: Playfair Display (`font-serif`, as on the landing) for page titles, Inter for
  everything else. Keep the Atlas pages' existing sizes. Atkinson Hyperlegible stays the
  dyslexia option, set globally; do not override it.
- Buttons: copy the auth page primary button (`min-h-14 rounded-2xl bg-brand
  text-brand-foreground`) and its focus outline. Pills and secondary buttons keep the
  `rounded-full border border-border bg-card/80` style already used in Atlas.
- Header: keep the "← Olympe" pill back to `/` and the comfort-panel button. They must sit
  on the image the same way the landing header does (glass surface, readable).

### Do not break

- Accessibility: contrast of at least 4.5:1 for all text over the image (check the
  lightest part of the sky), visible keyboard focus, `prefers-reduced-motion` honoured,
  images `alt=""` with `aria-hidden` when decorative, touch targets of at least 44 px.
- Do not change the landing, auth or comfort-panel design to match Atlas. Atlas follows them.
- Keep every Atlas string in `apps/web/content/site.{fr,en,mg}.ts` (fr, en and mg).
- Keep the existing Atlas tests passing (`pnpm --filter web test`) and update snapshots or
  queries only when the markup really changed.

### Check before opening the PR

1. `pnpm --filter web lint`, `typecheck` and `test` pass.
2. Open `/atlas` and a lesson at 375 px and 1440 px wide, in light and dark mode and with
   high contrast on. The landscape shows behind every screen, and every text is readable.
3. Put the Atlas page next to `/login`: they should look like the same product.

## Repository rules

- Code, commits, branches and PR titles in English. Conventional commits
  (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`), small and atomic.
- One branch per issue, a PR to `main`, and merge only when CI is green.
- Never commit `.env.local` or any key. Provider keys are server-only. Never put a secret in
  `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*`.
- The logo is the team's (`content/logos/olympe.webp`). Use `content/logos/` and the
  `OlympeMark` component; never draw, redraw or recolour a logo. See `content/logos/README.md`.
