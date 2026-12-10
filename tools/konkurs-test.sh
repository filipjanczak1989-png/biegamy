#!/usr/bin/env bash
# Konkurs „Najlepsze zdjęcie biegowe 2026”: testy migracji 20261263 w JEDNEJ transakcji na bazie połączonej, zawsze wycofanej.
# KON_Z_MIGRACJA=1 dokłada niewdrożoną migrację; KON_Z_WYCOFANIEM=1 (razem z nią) dokłada po niej WYCOFANIE: test ma być CZERWONY (FAIL 0, po 9 asercjach stanu sprzed migracji).
# KON_CYKL=1 (razem z KON_Z_MIGRACJA=1): po migracji wycofanie i ponownie migracja: test ma być ZIELONY.
# KON_WYCOFANIE_Z_DANYMI=1 (razem z KON_Z_MIGRACJA=1): zgłoszenie i wpis dziennika, potem wycofanie: ma ODMÓWIĆ (nic nie kasuje po cichu).
# KON_MIGRACJA_PLIK i KON_WYC_PLIK podmieniają pliki migracji i wycofania (narzędzie mutacji). Zmiany testowe giną przy rollback.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp)"; trap 'rm -f "$TMP"' EXIT
wytnij() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d' "$1"; }
MIG="${KON_MIGRACJA_PLIK:-supabase/migrations/20261263_konkurs_zdjecie_biegowe.sql}"
WYC="${KON_WYC_PLIK:-supabase/migrations/20261263_WYCOFANIE_konkurs_zdjecie_biegowe.sql}"
if [ "${KON_WYCOFANIE_Z_DANYMI:-0}" = "1" ]; then
  { echo 'begin;'; wytnij "$MIG"
    echo "insert into public.wpisy (id, athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at) select '00000000-0000-4000-8000-000000000001', a.id, 'x', a.user_id::text || '/00000000-0000-4000-8000-000000000002.jpg', 'zatwierdzone', 'model:test', now() from public.athletes a where a.user_id is not null limit 1;"
    if [ "${KON_DANE:-zgloszenie}" = "zgloszenie" ]; then
      echo "insert into public.konkurs_zgloszenia (wpis_id, konkurs, athlete_id, zgoda_at) select w.id, 'najlepsze-zdjecie-2026', w.athlete_id, now() from public.wpisy w where w.id = '00000000-0000-4000-8000-000000000001';"
    else
      echo "insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie) values (null, 'konkurs', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', true);"
    fi
    wytnij "$WYC"; echo 'rollback;'; } > "$TMP"
  OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
  echo "$OUT" | grep -o 'wycofanie 20261263: w [a-z_ ]* są [a-z ]*' | head -1
  echo "$OUT" | grep -q 'wycofanie 20261263: w ' || { echo "$OUT" | tail -5; exit 1; }
  exit 0
fi
{ echo 'begin;'
  if [ "${KON_Z_MIGRACJA:-0}" = "1" ]; then wytnij "$MIG"; fi
  if [ "${KON_Z_WYCOFANIEM:-0}" = "1" ]; then wytnij "$WYC"; echo "select set_config('test.wycofane', '1', true);"; fi
  if [ "${KON_CYKL:-0}" = "1" ]; then wytnij "$WYC"; wytnij "$MIG"; fi
  cat tools/konkurs-test.sql
  echo 'rollback;'; } > "$TMP"
OUT="$(supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true)"
echo "$OUT" | grep -o 'TESTY KONKURSU ZIELONE[^"\]*\|FAIL[^"\]*\|ERROR:[^"\]*' | head -3 || true
echo "$OUT" | grep -q 'TESTY KONKURSU ZIELONE' || { echo "$OUT" | tail -5; exit 1; }
