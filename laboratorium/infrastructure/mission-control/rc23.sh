#!/bin/bash
set -euo pipefail
repo=$(realpath "${1:?katalog repo}")
d=$(mktemp -d)
trap 'rm -rf -- "$d"' EXIT
cd "$d"
rc=laboratorium/wicedyrektor/rc23
git -C "$repo" archive 6dda969453583d4c2ee7ee95a03767faffa5f889 "$rc" | tar xf -
for id in 37a9e98184e3e5138235915afaaab0a5eeb0c188 5a907db40aaf6aa55e4ce9df214033a46cc40292; do
 mkdir "$id"
 git -C "$repo" archive "$id" one wieslaw-lab js | tar xf - -C "$id"
 cp "$rc/"{http,probe}.mjs "$id/"
 (cd "$id" && TZ=Europe/Warsaw node --no-warnings probe.mjs "$id") >"$id.json"
done
(cd "$id" && TZ=Europe/Warsaw node --no-warnings probe.mjs "$id" krotka) >short.json
(cd "$id" && TZ=Europe/Warsaw node --no-warnings http.mjs) >"$rc/http.json"
cd "$rc"
node compare.mjs "$d"/*.json >/dev/null
sha256sum -c SHA256SUMS
node -e 'for(const r of require("./http.json"))console.log(r.mode,r.inAdapter,r.planInAdapter);for(const r of require("./summary.json")) console.log(r.mode,r.long.calls,r.long.chars)'
