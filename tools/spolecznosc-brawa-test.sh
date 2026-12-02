#!/usr/bin/env bash
# BRAWA (20261247): jeden wpis w dzwonku na zdarzenie, push tylko przy pierwszym brawie, cofnięcia, lista osób i kto ją widzi
# (autor, obcy, trener, niezalogowany, osoba z profilem prywatnym, profil prywatny autora). Jedna transakcja, zawsze wycofana.
# SBR_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261247; SBR_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma wtedy być
#   CZERWONY na „FAIL 0” (funkcji nie ma), a samo wycofanie sprawdza, że spolecznosc_brawo wróciła co do znaku (inaczej ERROR z wycofania).
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin isolation level repeatable read;'
  if [ "${SBR_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261247_spolecznosc_brawa_powiadomienia.sql; fi
  if [ "${SBR_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261247_WYCOFANIE_spolecznosc_brawa_powiadomienia.sql; fi
  cat tools/spolecznosc-brawa-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY BRAW ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY BRAW ZIELONE' || { echo "$OUT" | tail -5 | sed -E 's/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/<id>/g'; exit 1; }
