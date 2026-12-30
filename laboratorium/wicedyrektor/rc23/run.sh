#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for sha in 37a9e98184e3e5138235915afaaab0a5eeb0c188 5a907db40aaf6aa55e4ce9df214033a46cc40292; do
  mkdir "$tmp/$sha"
  git -C ../../.. archive "$sha" one wieslaw-lab js | tar -x -C "$tmp/$sha"
  cp probe.mjs "$tmp/$sha/"
  (cd "$tmp/$sha"; TZ=Europe/Warsaw node probe.mjs "$sha") > "$tmp/$sha.json"
done
(cd "$tmp/$sha"; TZ=Europe/Warsaw node probe.mjs "$sha" krotka) > "$tmp/short.json"
cp http.mjs "$tmp/$sha/"
(cd "$tmp/$sha"; TZ=Europe/Warsaw node http.mjs) > http.json
node compare.mjs "$tmp"/*.json
