# READY TO RUN • integracja Klaudiusza I

Narzędzia laboratoryjne, bez zmian produktu. Tylko izolowana VM i dane syntetyczne. Nie uruchamiać na M3 ani publicznie. One 1.4.7 w próbach to 37a8c607edd7fa7e181346180ee07abf129f47ae. Roboczy poprzednik fafa86dd03392d9cad29f02edc623c8e6328d39c jest wyłącznie celem próby zmiany kodu. Żaden nie jest dopuszczonym wydaniem.

## Budowa na Linux x86-64

Świeże, zaufane drzewo integratora z dostępnymi obiektami Git i przypiętymi zależnościami Next oraz Three 0.180.0. Przed budową w jego katalogu wykonać node one/przygotuj.mjs, wymagane zero błędów. W środowisku testowym użyto lokalnego cache pakietu Three zgodnego z wersje.json. Przy brakach postępować według one/instaluj.mjs w oddzielnym środowisku budującym. Skaner opcjonalny nie jest w zestawie. Przygotować dwa zweryfikowane pliki wykonywalne Node 24.12.0, x64 z dystrybucji node-linux-x64 i ARM64 z archiwum Linux arm64. Skróty obu użytych plików są przypięte w build.sh. Nie podmieniać skrótów bez niezależnej weryfikacji pochodzenia i licencji.

W katalogu tych narzędzi ustawić REPO, OUT (nowy prywatny katalog), NODE_X64, NODE_ARM64 i SHA (pełny numer, uprzednio uzgodniony z integratorem). Nie uruchamiać kodu z nieprzejrzanych gałęzi.

```bash
set -eu
umask 077
mkdir "$OUT"
bash build.sh "$REPO" "$SHA" "$OUT/releases/$SHA.tgz" "$NODE_X64" "$NODE_ARM64"
cp mc.py vault.py offsite.py panel.html "$OUT/"
cd "$OUT"
python3 -c 'from vault import *; Path("catalog.json").write_text(json.dumps({f.stem:sha(f.read_bytes()) for f in Path("releases").glob("*.tgz")}))'
python3 mc.py preflight "$SHA"
```

Dla pary wersji powtórzyć build.sh przed wygenerowaniem katalogu. Dołączyć tekst licencji Node oraz sumy pakietu niezależnym kanałem. Budowa nie podpisuje wydania. Katalog lokalny i sumy wykrywają uszkodzenie, nie poświadczają wydawcy. Nowe SHA wymagają ponownego testu ścieżek statycznych, logowania, aktualizacji i powrotu. W szczególności pliki SQL w supabase/migrations są czytane lokalnie jako dane reguł. Nie wykonywać migracji w Supabase.

## Próby

W katalogu narzędzi, z REPO wskazującym testowane 37a8c607 i tym samym Node w PATH. Python 3.12, cryptography, Pillow. Natywne testy kopii wymagają też age, age-keygen i rsync. W repozytorium wymagany jest obiekt RC39 d22b940cba0f575e39f5580842fa62ce21ddaa62. Nie modyfikować wyników BEFORE.

```bash
set -eu
umask 077
lab=$(mktemp -d)
unset SMALL
python3 rc39.py "$REPO" "$lab/code"
mkdir "$lab/data"
node --no-warnings "$lab/code/seed.mjs" "$lab/data"
python3 replay.py "$lab/data" "$lab/code" "$(command -v node)"
python3 faults.py "$REPO" "$(command -v node)"
(cd "$REPO" && node --no-warnings --test one/niezalezne-one.test.mjs one/kop01-kopia.test.mjs one/hosting-kopie.test.mjs one/hosting-zdrowie.test.mjs)
python3 cost.py > "$lab/cost.csv"
```

Po próbie zniszczyć jednorazową VM. Narzędzia nie modyfikują danych użytkowników ani drzewa produktu. Przywracają najnowszy zamknięty stan bloków. Nie odzyskują operacji niezapisanych w żadnym punkcie. rc39.py generuje osobny przebieg z bazą FIT i dwoma przyrostami, potem stanem po zmianach oraz świadkiem One. Nie używa add do naprawy wyników. Odczyt w nowym procesie sprawdza pary UTC i dystansu, statystyki, liczbę i unikalność odznak, pierwsze_10km, uprawnienia i plany. To jedna odbudowa, nie powtórzenie pięciu rund RC. Pełny stan końcowy jest porównany bajtowo przed startem.

## Do integracji przed prywatnymi danymi

1. Domyślne wyłączenie Wiesława i odrębne API ochrony zachować także w Native Run. Zweryfikować J17-01, decyzję o alarmie po 30 dobach oraz XXXIX-01 na konkretnym kandydacie. Nie utożsamiać dwóch wpisów 02:10 bez UTC, strefy, oryginału i decyzji.
2. Dla każdej operacji biznesowej zapisać w tej samej transakcji identyfikator instalacji, konta, organizacji, epoki i klucza operacji, wersję poprzednią i końcową, skrót treści i wynik. Jedna odpowiedź na ten sam klucz, konflikt przy odmiennej treści. Po stronie zapasowej stosować idempotentnie do potwierdzonego wspólnego numeru. Wiadomości wraz ze wskaźnikami do zaszyfrowanych załączników dopiero po zweryfikowaniu wszystkich bloków. Bez odtwarzania wysyłek zewnętrznych.
3. Dla ograniczeń wymagany niezależny zapis synchroniczny przed potwierdzeniem, trwały stan oczekujący, monotoniczna epoka i osobne zarządzanie kluczami. Spójność pięciu baz oraz wszystkich plików świadka musi być uzgodniona w jednej epoce. Odciąć obcych piszących. Zakaz ręcznego zwolnienia kwarantanny przy braku aktualnych dowodów. Zachować blokadę planu i eksportu do sprawdzenia wersji i zdalnego kalendarza.
4. Stan bieżącej integracji podlega odrębnemu odbiorowi. Nic nie scalać z main automatycznie. Wycofanie laboratorium przez usunięcie tylko jego dedykowanego katalogu po STOP. Wspólny produkt bez zmian.
