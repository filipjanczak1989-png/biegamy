#!/usr/bin/env bash
# Test 20261270 (reset prób zdjęć przepisów) w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej: przygotowanie danych, (migracja), asercje.
# ZDR_Z_MIGRACJA=1 dokłada niewdrożoną migrację; ZDR_PODWOJNIE=1 (z nią) uruchamia ją drugi raz (idempotencja). ZDR_MIGRACJA_PLIK podmienia plik (narzędzie mutacji).
# Bez ZDR_Z_MIGRACJA test jest CZERWONY (FAIL Z1): to jest „test po wdrożeniu” przed migracją. WYCOFANIE tej migracji jest puste (zmiana danych), nie ma czego cofać.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' "$1"; }
MIG="${ZDR_MIGRACJA_PLIK:-supabase/migrations/20261270_przepisy_zdjecia_proby_reset.sql}"
{ echo 'begin;'
  cat tools/zdjecia-reset-przed.sql
  if [ "${ZDR_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${ZDR_PODWOJNIE:-0}" = "1" ]; then wytnij "$MIG"; fi
  cat tools/zdjecia-reset-po.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY ZDJECIA RESET ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY ZDJECIA RESET ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
