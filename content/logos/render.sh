#!/usr/bin/env bash
# Renders every icon, banner and preview from the team's logo (olympe.webp), the traced
# mark (mark-white.svg) and the gradient without the mark (background.jpg).
# Needs rsvg-convert and ImageMagick 7. Run from the repository root: ./content/logos/render.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
L=content/logos WEB=apps/web MOB=apps/mobile/assets/images TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

# Square of the gradient, centred where the mark sits in the original artwork.
magick "$L/background.jpg" -crop 1034x1034+244+0 +repage -resize 1024x1024 "$TMP/square.png"

# tile <out> <size> <mark share of the height> [radius share]: gradient + white mark
tile() {
  local out=$1 size=$2 share=$3 radius=${4:-0} mh
  mh=$(awk "BEGIN{printf \"%d\", $size*$share}")
  rsvg-convert -h "$mh" "$L/mark-white.svg" -o "$TMP/mark.png"
  magick "$TMP/square.png" -resize "${size}x${size}" "$TMP/mark.png" -gravity center -composite "$TMP/tile.png"
  if [ "$radius" != 0 ]; then
    local r; r=$(awk "BEGIN{printf \"%d\", $size*$radius}")
    magick -size "${size}x${size}" xc:none -fill white -draw "roundrectangle 0,0,$((size-1)),$((size-1)),$r,$r" "$TMP/round.png"
    magick "$TMP/tile.png" "$TMP/round.png" -compose CopyOpacity -composite "$out"
  else
    cp "$TMP/tile.png" "$out"
  fi
}

# Repository banner and link preview: the gradient, the white mark and the wordmark.
rsvg-convert -w 1280 -h 640 "$L/banner.svg" -o "$TMP/overlay.png"
magick \( "$L/background.jpg" -crop 1521x760+0+137 +repage -resize 1280x640\! \) "$TMP/overlay.png" -composite -quality 90 "$L/banner.jpg"
magick "$L/banner.jpg" -resize 1260x630 -gravity center -crop 1200x630+0+0 +repage -quality 90 "$WEB/app/opengraph-image.jpg"
rsvg-convert -h 240 "$L/logo.svg" -o "$L/logo.png"
rsvg-convert -h 240 "$L/logo-white.svg" -o "$L/logo-white.png"

# Web: browser tab, iOS home screen, PWA (any + maskable)
# Tabs: the mark in ink, white in dark mode (SVG); ICO fallback on a white tile.
# The gradient tile is too pale behind a thin white line at 16 px.
cp "$L/favicon.svg" "$WEB/app/icon.svg"
for s in 16 32 48; do
  rsvg-convert -h $((s*86/100)) "$L/mark.svg" -o "$TMP/m.png"
  magick -size ${s}x${s} xc:none -fill white -draw "roundrectangle 0,0,$((s-1)),$((s-1)),$((s/5)),$((s/5))" \
    "$TMP/m.png" -gravity center -composite "$TMP/fav-$s.png"
done
magick "$TMP/fav-16.png" "$TMP/fav-32.png" "$TMP/fav-48.png" "$WEB/app/favicon.ico"
tile "$TMP/fav.png" 256 0.80 0.22
tile "$WEB/app/apple-icon.png" 180 0.62
tile "$WEB/public/icons/icon-192.png" 192 0.62
tile "$WEB/public/icons/icon-512.png" 512 0.62
tile "$WEB/public/icons/icon-maskable-512.png" 512 0.50

# Mobile (Expo): app icon, Android adaptive layers, splash, web favicon
tile "$MOB/icon.png" 1024 0.62
magick "$TMP/square.png" "$MOB/android-icon-background.png"
rsvg-convert -h 440 "$L/mark-white.svg" -o "$TMP/fg.png"
magick -size 1024x1024 xc:none "$TMP/fg.png" -gravity center -composite "$MOB/android-icon-foreground.png"
cp "$MOB/android-icon-foreground.png" "$MOB/android-icon-monochrome.png"
tile "$MOB/splash-icon.png" 512 0.62 0.22
magick "$TMP/fav.png" -resize 48x48 "$MOB/favicon.png"
echo "Rendered Olympe assets."
