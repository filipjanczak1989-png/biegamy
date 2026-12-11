#!/usr/bin/env bash
# Test 20261270 (reset prób zdjęć przepisów) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej. Trzy tryby:
#   ZDR_Z_MIGRACJA=1   przygotowanie danych (wyczerpany przepis A, w trakcie B, ze zdjęciem C, bez prób D) + niewdrożona migracja + asercje Z1-Z6 (efekt migracji na świeżych wierszach).
#                      ZDR_PODWOJNIE=1 (z nim) uruchamia migrację drugi raz (idempotencja); ZDR_MIGRACJA_PLIK podmienia plik migracji (narzędzie mutacji).
#   ZDR_BEZ_MIGRACJI=1 to samo przygotowanie i asercje, ale BEZ migracji: ma być CZERWONY (FAIL Z1), dowód, że test coś sprawdza.
#   (bez zmiennych)    TEST PO WDROŻENIU na prawdziwej bazie, bez wstawiania danych: asercje z tools/zdjecia-reset-po-wdrozeniu.sql (stan: brak wyczerpanych przepisów bez zdjęcia).
#                      Migracja jest jednorazowym UPDATE-em, więc po wdrożeniu nie można oczekiwać jej efektu na nowym wierszu (to sprawdza tryb z migracją).
#                      ZDR_PODSUN_WYCZERPANY=1 (z nim) wstawia wyczerpany przepis bez zdjęcia: test po wdrożeniu ma być CZERWONY (FAIL Z5).
# WYCOFANIE tej migracji jest puste (zmiana danych), nie ma czego cofać.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' "$1"; }
MIG="${ZDR_MIGRACJA_PLIK:-supabase/migrations/20261270_przepisy_zdjecia_proby_reset.sql}"
{ echo 'begin;'
  if [ "${ZDR_Z_MIGRACJA:-0}" = "1" ] || [ "${ZDR_BEZ_MIGRACJI:-0}" = "1" ]; then
    cat tools/zdjecia-reset-przed.sql
    if [ "${ZDR_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
    if [ "${ZDR_PODWOJNIE:-0}" = "1" ]; then wytnij "$MIG"; fi
    cat tools/zdjecia-reset-po.sql
  else
    if [ "${ZDR_PODSUN_WYCZERPANY:-0}" = "1" ]; then cat tools/zdjecia-reset-przed.sql; fi
    cat tools/zdjecia-reset-po-wdrozeniu.sql
  fi
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZDJECIA RESET ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZDJECIA RESET ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
