#!/bin/bash
# Tylko lokalne, bez usług. Argument to repozytorium z obiektem badanego main.
set -euo pipefail
sha=13e0ae07174c6005f5bb66aed90b5f3e225a3784
pkg="$(cd "$(dirname "$0")" && pwd)"
dir=$(mktemp -d)
trap 'rm -rf -- "$dir"' EXIT
git -C "${1:?katalog repozytorium}" archive "$sha" | tar -xf - -C "$dir"
cd "$dir"
node "$pkg/scan.cjs" .
for f in kod.tsv cron.tsv raise.tsv; do cmp "$pkg/$f" "$f"; done
tests=(tests/blizna-{22-,372-,390-,354-,422-,433-,605-,608-}*.test.js)
node --test "${tests[@]}"
cp supabase/functions/morning-brief-cron/index.ts before.ts
git apply --no-index --check "$pkg/rozmowy.patch" "$pkg/pogoda.patch" "$pkg/poranek.patch" "$pkg/minimalizacja.patch"
git apply --no-index "$pkg/rozmowy.patch" "$pkg/pogoda.patch" "$pkg/poranek.patch" "$pkg/minimalizacja.patch"
node --test "${tests[@]}" "$pkg/proby.cjs"
