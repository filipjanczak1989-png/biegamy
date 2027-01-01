#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha=9ff22dfc83342cc5f27809fb4989ec464fb867cd
git cat-file -e "$sha:native-run/kontrakt/zdarzenia.mjs"
git show "$sha:native-run/wzorzec/silnik.mjs" > silnik-v1.mjs
git show "$sha:native-run/kontrakt/zdarzenia.mjs" | sed '/^import /d;/^export const wiersz/,$d' > walidacja-v1.mjs
node --check walidacja-v1.mjs
