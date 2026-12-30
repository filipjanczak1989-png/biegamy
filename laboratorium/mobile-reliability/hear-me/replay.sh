#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
base=65bf4e3e3309e6ba68e909195a30f262e6966ba7
git -C ../../.. archive "$base" "*.html" js one supabase | tar x -C "$tmp"
git -C ../../.. archive c8ae5b3d05c184af43d35d119c166266665e53b3 laboratorium/mobile-reliability/rc14 | tar x -C "$tmp"
export BM_CHROMIUM=${CHROMIUM:-/usr/bin/chromium}
mkdir -p "$tmp/laboratorium/mobile-reliability/hear-me" results
cp proposal*.mjs "$tmp/laboratorium/mobile-reliability/hear-me/"
node --test "$tmp/laboratorium/mobile-reliability/hear-me/proposal.test.mjs" >results/proposal.log
node --test "$tmp/laboratorium/mobile-reliability/rc14/plan.test.mjs" >results/rc14.log
node --test "$tmp/one/glos-lokalny/stan.test.mjs" >results/state.log
python3 "$tmp/one/glos-lokalny/rc6.py" >results/turns.log
