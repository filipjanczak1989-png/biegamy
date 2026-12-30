#!/bin/bash
# Wymaga dwóch osobnych czystych kopii roboczych z zainstalowanymi zależnościami One.
set -euo pipefail
old=$(realpath "${1:?katalog 1.4.4}")
new=$(realpath "${2:?katalog 1.4.5}")
cd "$(dirname "$0")"
[[ $(node -v) == v24.12.0 ]]
for p in age age-keygen rsync caddy curl python3; do command -v "$p"; done
[[ $(git -C "$old" rev-parse HEAD) == e770292384c13fb8a69a72b2d4702ec649bf8480 ]]
[[ $(git -C "$new" rev-parse HEAD) == 720dde0df83a1b2f1a6e801fcd4dc4860571f931 ]]
for folder in "$old" "$new"; do git -C "$folder" diff --quiet HEAD --; done
python3 test.py
cd "$new"
node --no-warnings --test one/hosting-*.test.mjs
node --no-warnings --test one/convergence-{bieg-z-telefonu,logowanie,sesje}.test.mjs
node --no-warnings one/hosting/proba.mjs
node --no-warnings one/hosting/proba-wydan.mjs "$old"
node --no-warnings one/hosting/proba-niezawodnosci.mjs --smierci-5 --ziarno-7
