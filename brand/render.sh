#!/usr/bin/env bash
# Renders every PNG/ICO from the SVG masters in brand/. Needs rsvg-convert and ImageMagick 7.
# Run from the repository root: ./brand/render.sh
set -euo pipefail
cd "$(dirname "$0")/.."
B=brand WEB=apps/web MOB=apps/mobile/assets/images
png() { rsvg-convert -w "$2" -h "$2" "$B/$1" -o "$3"; }

# Repository and sharing
rsvg-convert -w 1280 -h 640 "$B/banner.svg" -o "$B/banner.png"
rsvg-convert -h 180 "$B/logo.svg" -o "$B/logo.png"
rsvg-convert -h 180 "$B/logo-white.svg" -o "$B/logo-white.png"
rsvg-convert -w 1260 -h 630 "$B/banner.svg" -o /tmp/olympe-og.png
magick /tmp/olympe-og.png -gravity center -crop 1200x630+0+0 +repage "$WEB/app/opengraph-image.png"

# Web: tab icon, iOS home screen, PWA
cp "$B/favicon.svg" "$WEB/app/icon.svg"
for s in 16 32 48; do png favicon.svg $s "/tmp/olympe-fav-$s.png"; done
magick /tmp/olympe-fav-16.png /tmp/olympe-fav-32.png /tmp/olympe-fav-48.png "$WEB/app/favicon.ico"
png app-icon.svg 180 "$WEB/app/apple-icon.png"
png favicon.svg 192 "$WEB/public/icons/icon-192.png"
png favicon.svg 512 "$WEB/public/icons/icon-512.png"
png app-icon.svg 512 "$WEB/public/icons/icon-maskable-512.png"

# Mobile (Expo): app icon, Android adaptive icon, splash, web favicon
png app-icon.svg 1024 "$MOB/icon.png"
png android-foreground.svg 1024 "$MOB/android-icon-foreground.png"
png android-foreground.svg 1024 "$MOB/android-icon-monochrome.png"
magick -size 1024x1024 xc:'#3c87f7' "$MOB/android-icon-background.png"
rsvg-convert -w 512 -h 512 "$B/symbol-white.svg" -o "$MOB/splash-icon.png"
png favicon.svg 48 "$MOB/favicon.png"
echo "Rendered brand assets."
