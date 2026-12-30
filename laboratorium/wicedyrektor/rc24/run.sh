#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha=2c75ea0228281b50945840052cdc92f9949fb25f
git -C ../../.. diff --quiet "$sha" -- one js supabase || { echo 'Niezgodne źródła'; exit 1; }
export RC24=$(mktemp -d "${TMPDIR:-/tmp}/rc24.XXXXXXXX")
trap 'rm -rf -- "$RC24"' EXIT
unset N
node season.mjs
node crash.mjs
node --test club.mjs
bash cold.sh
node --test year.mjs
node verify.mjs
