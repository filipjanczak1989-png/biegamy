#!/usr/bin/env bash
# Wynik workflow „testy” w GitHub Actions dla gałęzi: ZIELONE / CZERWONE / W TOKU + lista czerwonych testów (blizna-421).
#   tools/ci-wynik.sh [gałąź] [--czekaj]
# Kody: 0 zielone, 1 czerwone, 2 w toku, 3 brak przebiegu / przerwany / błąd. Szczegóły: tools/ci-wynik.mjs.
exec node "$(dirname "$0")/ci-wynik.mjs" "$@"
