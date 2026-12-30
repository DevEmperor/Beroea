#!/bin/sh
# Renders the PNG icons and favicon.ico from the SVG sources.
# Needs rsvg-convert (librsvg) and ImageMagick 7 (magick).
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

rsvg-convert -w 192 -h 192 public/icon.svg -o public/icon-192.png
rsvg-convert -w 512 -h 512 public/icon.svg -o public/icon-512.png
rsvg-convert -w 512 -h 512 scripts/icons/full.svg -o public/icon-maskable-512.png
# iOS cuts less away than Android, so the book may be larger there.
sed 's/scale(.86)/scale(1.04)/' scripts/icons/full.svg > "$tmp/apple.svg"
rsvg-convert -w 180 -h 180 "$tmp/apple.svg" -o public/apple-touch-icon.png
rsvg-convert -w 96 -h 96 scripts/icons/badge.svg -o public/badge.png

# favicon.ico: classic BMP entries for 16/32/48 (read by every client, e.g. KeePassXC).
for s in 16 32; do rsvg-convert -w $s -h $s scripts/icons/small.svg -o "$tmp/$s.png"; done
rsvg-convert -w 48 -h 48 public/icon.svg -o "$tmp/48.png"
magick "$tmp/16.png" "$tmp/32.png" "$tmp/48.png" -define icon:format=bmp public/favicon.ico

# Opaque pictures need no alpha channel (smaller, and iOS shows transparency as black).
for f in apple-touch-icon icon-maskable-512; do magick "public/$f.png" -background '#f3f4f6' -alpha remove -alpha off "public/$f.png"; done
echo "Icons written to public/"
