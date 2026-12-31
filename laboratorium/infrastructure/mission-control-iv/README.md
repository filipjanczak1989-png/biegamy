# Mission Control IV • odtworzenie prób

Tylko jednorazowe, odłączone laboratorium Linux, Node 24.22.3 i Python 3.11+. Bazy i pośrednik wyłącznie syntetyczne. Bez zmian wspólnego One. Ustawić prywatny TMPDIR, umask 077 i nie publikować wyników ani katalogów roboczych.

1. Wykonać przygotowanie RC26 z ../mission-control-ii/run.sh od początku do drugiego node verify.mjs włącznie. Zachować zmienne BASE, r i repo. Skorzystać z odrębnego pustego katalogu. Z bieżącego katalogu narzędzi wykonać poniższe polecenia. Wymagane lokalne obiekty git przypiętych rewizji.
2. Nie uruchamiać prób na hoście użytkowników. Kod testów wymaga zaufanych, zweryfikowanych kopii. Domyślne polecenie node bez inspektora i bez zmiennych dostawców.

```bash
set -euo pipefail
umask 077
root=$(mktemp -d)
git -C "$repo" archive 959be568bdd205a917904244a8965120da1cb895 | tar xf - -C "$root"
git -C "$repo" archive d69a467a99d8efbf7ca5117725813ccddc0b5fd7 laboratorium/wicedyrektor/rc34 | tar xf - -C "$root"
h="$root/laboratorium/wicedyrektor"
cp -r "$r/laboratorium/wicedyrektor/rc26" "$h/"
node --no-warnings "$h/rc34/zegarek.mjs"
node mix.mjs "$h/rc26" "$(cat "$BASE")" "$root/mix.json"
python3 summary.py "$root/mix.json" > "$root/metrics.csv"
node crash.mjs "$h/rc34"
node cancel.mjs "$h/rc34"
python3 -B barrier.py
python3 -B five.py > "$root/60.csv"
```

mix tworzy w tymczasowej kopii RC26 plik mc4-local.mjs wyłącznie raz. Następna seria wymaga świeżego katalogu. Cztery rotacje kontroli, wysyłki równoległej, FIFO i FIFO z przerwą. To porównanie sposobu dopuszczania żądań w kliencie. Nie ma gwarancji izolacji po stronie produktu. W summary czasy podano w ms, RSS w MiB. Rozdzielono proces serwera i pomocnika kopii. Wynik backupMs obejmuje weryfikację, backup_copy_ms samą kopię. Operacje na pięciu bazach nie gwarantują jednego punktu czasowego.

crash i cancel kończą wyłącznie własne procesy potomne. PASS regresji starej kopii oznacza odtworzenie problemu. Nie jest zgodą na udostępnienie danych. barrier to model wymagający niezależnego aktualnego świadka. Nie wdraża integracji z One. Po próbie zniszczyć wyłącznie tę VM.

five generuje scenariusz na 60 miesięcy. Opcjonalny argument to lokalny JSON z parametrami P. Wartości domyślne modelują przykładową pulę i ceny. Nie stanowią oferty ani pomiaru konta.

## Jednorazowy pilot

Prywatny pakiet z osobnym wydaniem 1.4.5 i Node 24.12.0. Dwie syntetyczne tożsamości, wyłącznie lokalny terminal i przeglądarka w jednorazowej VM z systemd i cgroup v2. Po sprawdzeniu sum użyć bash pilot.sh verify, sudo bash pilot.sh check, po PASS sudo bash pilot.sh start. W drugim terminalu sudo bash pilot.sh status oraz sudo bash pilot.sh stop. Brak trwałego importu danych. W razie błędu nie omijać kontroli. Nie uruchamiać pliku JS bezpośrednio.
