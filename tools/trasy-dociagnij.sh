#!/usr/bin/env bash
# T3: dociągnięcie kształtów tras dla JEDNEGO konta, partiami, aż do końca albo do stopu (429 / 401 / błąd). Wznawialne: uruchom ponownie.
#   TRASY_SEKRET=<sekret funkcji> bash tools/trasy-dociagnij.sh <athlete_id> [limit partii, domyślnie 40] [maks. partii, domyślnie 30]
# TRASY_TYLKO_STARE=1: tylko trasy zapisane w starszej wersji kształtu (przeliczenie po zmianie promienia ucięcia, blizna-463).
# Sekret tylko ze zmiennej środowiskowej (nie zapisuj go w pliku ani w historii poleceń). Identyfikator konta zostaje w terminalu.
# Funkcja robi jedno zapytanie do intervals na sekundę; między partiami skrypt czeka 2 s. Przy 429 kończy i mówi, ile odczekać.
# Kody wyjścia: 0 gotowe albo wyczerpany limit partii, 1 błąd, 2 złe wywołanie, 3 stop z intervals (429 albo 401).
set -uo pipefail
KONTO="${1:-}"; LIMIT="${2:-40}"; MAKS="${3:-30}"
ADRES="${TRASY_ADRES:-https://afqojgkaveykxbltxzwm.supabase.co/functions/v1/trasy-dociagnij}"
if [ -z "${TRASY_SEKRET:-}" ]; then echo "Brak TRASY_SEKRET w środowisku."; exit 2; fi
if ! printf '%s' "$KONTO" | grep -Eq '^[0-9a-fA-F-]{36}$'; then echo "Podaj identyfikator konta (athlete_id)."; exit 2; fi
PRZED=""; RAZEM_SPR=0; RAZEM_ZAP=0; RAZEM_BEZ=0
for nr in $(seq 1 "$MAKS"); do
  CIALO=$(node.exe "$(dirname "$0")/trasy-dociagnij-json.cjs" cialo "$KONTO" "$LIMIT" "$PRZED")
  ODP=$(curl -sS -m 180 -X POST "$ADRES" -H "Content-Type: application/json" -H "x-trasy-sekret: $TRASY_SEKRET" --data-binary "$CIALO") || { echo "partia $nr: błąd sieci"; exit 1; }
  WIERSZ=$(printf '%s' "$ODP" | node.exe "$(dirname "$0")/trasy-dociagnij-json.cjs" wynik)
  IFS='|' read -r STAN SPR ZAP BEZ ZOST NAST STOP WIECEJ RESZTA <<< "$WIERSZ"
  RAZEM_SPR=$((RAZEM_SPR + SPR)); RAZEM_ZAP=$((RAZEM_ZAP + ZAP)); RAZEM_BEZ=$((RAZEM_BEZ + BEZ))
  echo "partia $nr: sprawdzone $SPR, zapisane $ZAP, bez trasy $BEZ, zostało $ZOST, stop: $STOP $RESZTA"
  if [ "$STAN" != "OK" ]; then echo "KONIEC z błędem. Razem: sprawdzone $RAZEM_SPR, zapisane $RAZEM_ZAP, bez trasy $RAZEM_BEZ."; exit 1; fi
  if [ "$STOP" != "-" ]; then echo "STOP ($STOP). Razem: sprawdzone $RAZEM_SPR, zapisane $RAZEM_ZAP, bez trasy $RAZEM_BEZ. Uruchom ponownie później."; exit 3; fi
  if [ "$ZOST" = "0" ] && [ "$WIECEJ" != "tak" ]; then echo "GOTOWE. Razem: sprawdzone $RAZEM_SPR, zapisane $RAZEM_ZAP, bez trasy $RAZEM_BEZ."; exit 0; fi
  if [ "$NAST" = "-" ]; then echo "Brak kursora przy niezakończonej historii: przerywam."; exit 1; fi
  PRZED="$NAST"
  sleep 2
done
echo "Limit partii ($MAKS) wyczerpany. Razem: sprawdzone $RAZEM_SPR, zapisane $RAZEM_ZAP, bez trasy $RAZEM_BEZ. Uruchom ponownie, żeby iść dalej."
exit 0
