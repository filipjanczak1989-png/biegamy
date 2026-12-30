#!/bin/sh
# Zestaw Astry III (check146/iv z 9116ad77) na wskazanym zapisie, w dwóch przebiegach:
#   1. bez zmian, dokładnie tak, jak go oddała;
#   2. z jedną opisaną adaptacją atrapy (race.mjs): sygnał „done” po zakończeniu utraconej tury nie wymaga, żeby model został wywołany.
#      Oryginał czeka na „done” tylko wtedy, gdy było wywołanie modelu, a zarazem wymaga zera wywołań w próbie „czytnik × utrata sieci”,
#      więc poprawne zachowanie kończy się w nim przekroczeniem czasu i przerwaniem całego zestawu. Kryteria zaliczenia zostają jej.
# Użycie: astra3.sh <katalog z kopią 9116ad77> <pełny SHA> <katalog wyników> <python z playwright>
set -u
ZRODLO="$1/laboratorium/mobile-reliability/check146/iv"; SHA="$2"; WYNIKI="$3"; PY="$4"
REPO=$(git rev-parse --show-toplevel)
mkdir -p "$WYNIKI/bez-zmian" "$WYNIKI/adaptacja"
przebieg(){ # $1 katalog zestawu, $2 katalog wyników
  rm -f "$1"/iii/logs/"$(echo "$SHA"|cut -c1-8)"-*.log
  (cd "$1" && GIT_DIR="$REPO/.git" "$PY" iii/check.py "$SHA" >/dev/null 2>"$2/stderr-ui.txt"; GIT_DIR="$REPO/.git" "$PY" iii/check.py "$SHA" --voice >/dev/null 2>"$2/stderr-voice.txt")
  cp "$1"/iii/logs/"$(echo "$SHA"|cut -c1-8)"-*.log "$2"/
}
przebieg "$ZRODLO" "$WYNIKI/bez-zmian"
KOPIA=$(mktemp -d); mkdir -p "$KOPIA/a/b/c/d"; cp -r "$ZRODLO" "$KOPIA/a/b/c/d/iv"
STARE='if(lost&&!first&&calls.length&&!finished)'; NOWE='if(lost\&\&!first\&\&!finished)'
[ "$(grep -cF "$STARE" "$KOPIA/a/b/c/d/iv/race.mjs")" = 1 ] || { echo "adaptacja nie pasuje"; exit 2; }
sed -i "s/if(lost&&!first&&calls.length&&!finished)/$NOWE/" "$KOPIA/a/b/c/d/iv/race.mjs"
przebieg "$KOPIA/a/b/c/d/iv" "$WYNIKI/adaptacja"
rm -rf "$KOPIA"
