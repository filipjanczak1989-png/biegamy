#!/usr/bin/env bash
# DLA CIEBIE (20261248): brawa z nieprzeczytanych wpisów dzwonka (wspólny stan przeczytane), 48 h, jeden wiersz na zdarzenie, obserwacje 48 h, pusta karta,
# „Ktoś z BiegaMy” w jednej funkcji imienia, skrót e-maila w powiadomieniu o rejestracji. Jedna transakcja, zawsze wycofana.
# SDC_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261248; SDC_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma wtedy być CZERWONY
#   na „FAIL 0” (wersja sprzed migracji), a samo wycofanie sprawdza, że funkcje wróciły co do znaku (inaczej ERROR z wycofania).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin isolation level repeatable read;'
  if [ "${SDC_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql; fi
  if [ "${SDC_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261248_WYCOFANIE_spolecznosc_dla_ciebie_48h.sql; fi
  cat tools/spolecznosc-dla-ciebie-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY DLA CIEBIE ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 | sed -E 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/<id>/g' || true
echo "$OUT" | grep -q 'TESTY DLA CIEBIE ZIELONE' || { echo "$OUT" | tail -5 | sed -E 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/<id>/g; s/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/<e-mail>/g'; exit 1; }
