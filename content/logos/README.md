# Olympe identity

![Olympe](banner.jpg)

## The logo

`olympe.webp` is the team's original artwork: two signing hands that join into a heart,
drawn as a white line on a dusk gradient. The hands speak for Atlas and sign language,
and the heart speaks for inclusion. The gradient is the app's own sky: lavender, peach,
rose and lagoon blue, as in the landing hero.

Every other file here comes from that artwork. Do not redraw, reshape or recolour the hands.

## Colours

The logo uses the gradient (`background.jpg`, the artwork with the hands removed) and white.
The interface keeps its tokens from `apps/web/app/globals.css`.

| Name | Hex | Use |
| --- | --- | --- |
| Lavender | `#AFAFD0` | Top of the gradient |
| Peach | `#FAD7C2` | Warm left side |
| Rose | `#F5A8B6` | Warm right side |
| Lagoon | `#6EBCCB` | Bottom of the gradient |
| Ink | `#161616` | Mark and wordmark on light backgrounds |
| White | `#FFFFFF` | Mark on the gradient or on dark backgrounds |

## Type

The wordmark is **Playfair Display** 700, the landing headline font, set as outlined paths,
so no font needs to be installed. Inter is the interface font, and Atkinson Hyperlegible is
the dyslexia option.

## Files

| File | Use |
| --- | --- |
| `olympe.webp` | Original artwork (source) |
| `mark.svg`, `mark-white.svg` | The hands alone, in ink or white |
| `logo.svg`, `logo.png` | Hands with the wordmark, on light backgrounds |
| `logo-white.svg`, `logo-white.png` | Hands with the wordmark, on the gradient, photos or dark backgrounds |
| `favicon.svg` | Browser tab icon: ink, switching to white in dark mode |
| `background.jpg` | The gradient without the hands, the base of the app icons |
| `banner.svg` → `banner.jpg` | 1280×640 README header and GitHub social preview |

In the web app, the `OlympeMark` component (`apps/web/components/ui/olympe-mark.tsx`) draws
the hands in `currentColor` in the header and footer.

`./content/logos/render.sh` (rsvg-convert and ImageMagick 7) renders every icon:

- Web: `app/icon.svg`; `app/favicon.ico` (16, 32 and 48 px, on a white tile so it stays
  readable); `app/apple-icon.png`; `public/icons/icon-192.png`, `icon-512.png` and
  `icon-maskable-512.png`; and `app/opengraph-image.jpg` for link previews.
- Mobile: `assets/images/icon.png` (iOS and Android), the adaptive icon foreground,
  background and monochrome layers, `splash-icon.png` and `favicon.png`.

## Usage rules

- At 32 px and below, use the hands in ink or white on a plain background, never on the
  gradient: the thin white line disappears.
- Keep clear space around the mark of at least the width of one finger.
- Do not stretch the mark, add shadows or outlines, or put it on a busy photo.

To set the GitHub social preview, go to Settings → General → Social preview and upload
`content/logos/banner.jpg`.
