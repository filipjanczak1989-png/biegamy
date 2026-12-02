#!/usr/bin/env bash
# TABLICA SPOŁECZNOŚCI (E1: 20261234, S-B2: 20261235, S-B3: 20261236): testy spolecznosc_tablica() (zdarzenia, tydzień, miniatury) i reguły odznak kafla w JEDNEJ transakcji (repeatable read) na bazie
# połączonej, zawsze wycofanej.
# SPT_Z_MIGRACJA=1 dokłada niewdrożoną migrację 20261236 (brawa; przed wdrożeniem; 20261234 i 20261235 są już w bazie); bez niej test sprawdza bazę taką, jaka jest (po wdrożeniu).
# SPT_Z_WYCOFANIEM=1 (razem z SPT_Z_MIGRACJA=1) dokłada po migracji jej WYCOFANIE: test ma wtedy być CZERWONY (funkcji nie ma),
#   (stary kształt odpowiedzi), a samo wycofanie sprawdza, że funkcja wróciła co do znaku (inaczej ERROR z wycofania).
# Zapisy testowe (imiona, miasta, treningi, zapisy na bieg, wpis organizatora, odznaki, obserwacje) giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
{ echo 'begin isolation level repeatable read;'
  if [ "${SPT_Z_MIGRACJA:-0}" = "1" ]; then wytnij supabase/migrations/20261236_spolecznosc_brawa.sql; fi
  if [ "${SPT_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij supabase/migrations/20261236_WYCOFANIE_spolecznosc_brawa.sql; fi
  # SPT_Z_WLASNE=1 dokłada niewdrożoną migrację 20261242 (własne wpisy, pole ja); SPT_Z_WLASNE_WYCOFANIE=1 dokłada po niej jej WYCOFANIE
  # (test ma wtedy przejść jak na wersji sprzed migracji, a samo wycofanie sprawdza, że funkcja wróciła co do znaku)
  if [ "${SPT_Z_WLASNE:-0}" = "1" ]; then wytnij supabase/migrations/20261242_spolecznosc_tablica_wlasne.sql; fi
  if [ "${SPT_Z_WLASNE_WYCOFANIE:-0}" = "1" ]; then wytnij supabase/migrations/20261242_WYCOFANIE_spolecznosc_tablica_wlasne.sql; fi
  # SPT_Z_KSZTALTEM=1 dokłada niewdrożoną migrację 20261246 (publiczny kształt trasy przy treningu); SPT_Z_KSZTALTEM_WYCOFANIE=1 jej WYCOFANIE
  if [ "${SPT_Z_KSZTALTEM:-0}" = "1" ]; then wytnij supabase/migrations/20261246_spolecznosc_tablica_ksztalt.sql; fi
  if [ "${SPT_Z_KSZTALTEM_WYCOFANIE:-0}" = "1" ]; then wytnij supabase/migrations/20261246_WYCOFANIE_spolecznosc_tablica_ksztalt.sql; fi
  # SPT_Z_DLA48=1 dokłada niewdrożoną migrację 20261248 („dla Ciebie” z dzwonka, 48 h, Ktoś z BiegaMy); test ma przejść na obu wersjach
  if [ "${SPT_Z_DLA48:-0}" = "1" ]; then wytnij supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql; fi
  cat tools/spolecznosc-tablica-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY SPOLECZNOSC_TABLICA ZIELONE[^"\\]*\|FAIL[^"\\]*\|ERROR:[^"\\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY SPOLECZNOSC_TABLICA ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
