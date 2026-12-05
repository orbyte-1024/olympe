# Olympe brand

![Olympe](banner.png)

## Idea: the accessible summit

Olympe is the mountain of the gods. The symbol draws it as a summit everyone can reach:
a **gentle ramp** on the left, the way an access ramp replaces stairs, a steeper face on
the right, held inside an **O**. Thick ring and solid peak, no thin detail, so it stays
readable at 16 px and in high contrast.

## Colours

Taken from the web app tokens (`apps/web/app/globals.css`); the brand adds no new colour.

| Name | Hex | Use |
| --- | --- | --- |
| Olympe blue | `#3c87f7` | Symbol, icon tiles, primary buttons |
| Ink | `#161616` | Wordmark, text |
| Paper | `#f4f4f4` | Backgrounds |
| Soft blue | `#eaf2ff` | Large quiet areas (banner horizon) |

White on Olympe blue is for the symbol only (large shapes). For body text on blue use Ink.

## Type

- **Playfair Display** 700: the wordmark and display headings (as on the landing).
- **Inter**: interface and running text.
- **Atkinson Hyperlegible**: the dyslexia-friendly reading option, never replaced.

The wordmark and banner text are outlined paths: no font needs to be installed to show them.

## Files

| File | Use |
| --- | --- |
| `logo.svg`, `logo.png` | Horizontal logo on light backgrounds (README, documents, slides) |
| `logo-white.svg`, `logo-white.png` | Horizontal logo on dark or photo backgrounds |
| `symbol.svg`, `symbol-white.svg` | The symbol alone (avatars, stickers, watermarks) |
| `favicon.svg` | Rounded tile for browser tabs and the PWA |
| `app-icon.svg` | Full-bleed tile for iOS, Android and maskable PWA icons (the OS rounds it) |
| `android-foreground.svg` | Android adaptive icon foreground and monochrome (themed) icon |
| `banner.svg`, `banner.png` | 1280×640 README header and GitHub social preview |

`./brand/render.sh` (rsvg-convert and ImageMagick 7) renders every PNG and ICO from these
masters into the apps:

- Web: `app/icon.svg`, `app/favicon.ico` (16/32/48), `app/apple-icon.png` (180),
  `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`,
  `app/opengraph-image.png` (1200×630, link previews).
- Mobile: `assets/images/icon.png` (1024, iOS and Android), the adaptive icon
  foreground, background and monochrome, `splash-icon.png`, `favicon.png`.

Edit the SVG masters, run the script, commit both.

## Usage rules

- Keep clear space around the logo equal to the ring's thickness × 2.
- Minimum size: symbol 16 px, horizontal logo 96 px wide.
- Do not recolour the symbol outside the palette, stretch it, add shadows or outlines,
  or put the blue symbol on a busy photo (use `logo-white` on a dark overlay instead).
- The assistant's name **Hermès** and the other AI names (see `ABOUT.md`) are written in
  Inter, never as separate logos.

To set the GitHub social preview: repository Settings → General → Social preview → upload
`brand/banner.png`.
