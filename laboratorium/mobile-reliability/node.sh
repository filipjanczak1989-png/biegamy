#!/bin/bash
set -eu
cd "$(dirname "$0")"
out="$PWD/wyniki"
cd ../..
for f in convergence-bieg-z-telefonu convergence-intervals przebieg skan/odczyt skan/wartosci skan/sport skan/pomiar-pliku skan/plik;do
node --test "one/$f.test.mjs" >"$out/${f##*/}.log" || echo "Błąd $f"
done
