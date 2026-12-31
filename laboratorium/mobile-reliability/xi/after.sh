#!/usr/bin/env bash
# Run only in a separate disposable laboratory checkout.
set -eu
: "${1:?Podaj pełny SHA oficjalnej nominacji}"
: "${2:?Podaj pełną nazwę lokalnej referencji wydania}"
[[ $1 =~ ^[0-9a-f]{40}$ ]]
test "$(git rev-parse --verify "$2^{commit}")" = "$1"
test ! -e logs/qa.log || { echo 'Zachowaj poprzednie logi. Użyj świeżej kopii xi obok oryginału.';exit 2; }
export d=$(mktemp -d)
mkdir -p logs
printf '%s\n' "$1" >logs/candidate
bash prepare.sh "$1"
# Never apply experimental patch 03 to a candidate.
bash clock.sh
bash choice.sh qa
bash journey.sh
bash mobile.sh
bash health.sh || echo 'J17 wymaga sprawdzenia'
bash sync.sh
bash fit.sh
bash impact.sh
git show 802c4da9:one/sport-science/zasady-wysilku.mjs >"$d/rules.mjs"
cp fair.mjs "$d/"
node "$d/fair.mjs" >logs/fair.log
python3 verify.py
