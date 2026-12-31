#!/bin/bash
# Podaj katalog roboczy rc26 W OSOBNEJ KOPII i nowy katalog docelowy.
set -euo pipefail
umask 077
mkdir "$2"
export RC24=$(realpath "$2")
cd "$1"
sed 's/base=Date.UTC(2026/base=Date.UTC(2025/g;s/d<365/d<730/g;s/d<362/d<727/g;s/day(365)/day(730)/g;s/\[60,151,242,333\].indexOf(d)/[60,151,242,333].indexOf(d%365)/;s/ledger.csv/two.csv/;s/season.json/two.json/' season.mjs > two.mjs
N=500 node --no-warnings two.mjs
