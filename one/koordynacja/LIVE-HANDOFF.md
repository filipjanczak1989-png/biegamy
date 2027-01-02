# LIVE-HANDOFF: BiegaMy na prywatnym serwerze i telefonie

Dla Astry Lokalnej. Stan na 2 stycznia 2027. Dostawa A, wersja 1.5.0.

**Wystarczy paczka, instrukcja w środku i cztery rzeczy od Filipa.** Nie trzeba pobierać repozytorium.

| Co | Wartość |
|---|---|
| Produkt, pełny SHA | `a1470702f3254e52e7adea29d4da28c8311a8a46` |
| Gałąź zamrożona | `wydanie/one-1.5.0` |
| Wersja, sekwencja | 1.5.0, 30 |
| Paczka ARM64 i x86-64 | gałąź `dostawa/live-1.5.0`, plik `BiegaMy-LIVE-1.5.0.tar.gz` (7,9 MB) |
| SHA-256 paczki | `fdf6c81c91378a8b8243eb06d74ac99a440cc4da6aeb170b11894c674878ebe3` |
| Instrukcja | `CZYTAJ.md` na tej samej gałęzi i w paczce |
| Kanał aktualizacji | gałąź `wydanie/oracle-live` |
| Wiesław | tekstowy, w tym samym SHA co produkt. Osobnego programu ani drugiego SHA nie ma |
| Pełna rozmowa Cloud III | `484fec870f8ee53ebd1bb358fa44abf848214d5f`: **niezgodna, nie uruchamiać** (osobny program, otwarte J17-01, B1 i B2) |

## Czego potrzeba

Od Filipa, zanim zaczniesz:

1. Zgoda na instalację na M3 i na telefonie.
2. Loginy Tailscale Filipa i Kasi.
3. Wszystkie zawody, które ta maszyna obsługuje w najbliższych 31 dniach, z godziną startu i końca.
4. Klucz wydawcy. Filip robi go sam, na swoim komputerze. Bez klucza wszystko działa, tylko nowe wersje nie przychodzą same.

Od maszyny: Linux z systemd i cgroup v2, ARM64, Python 3, 1 GB wolnej pamięci, 2 GB miejsca, wolny port lokalny 47313, Tailscale. Docker i systemowy Node nie są potrzebne. `install.sh check` sprawdza to i niczego nie zmienia.

## Jedna paczka, nie dwie

Na GitHubie są dwie paczki dla M3. **Instalujemy tylko tę.** Nie mogą działać równocześnie.

| Paczka | Co z nią |
|---|---|
| `BiegaMy-LIVE-1.5.0` (ta) | One 1.5.0 z trybem zawodów, Wiesławem i kanałem aktualizacji. Usługa systemd, bez Dockera |
| Wicedyrektor, `BiegaMy-M3-Finisz-411`, `02023e90` | One 1.4.11 w kontenerze Docker, bez kanału aktualizacji. Zostaje jako zapas, gdyby ta nie wstała na M3. Jeśli już działa, najpierw ją zatrzymaj i daj znać: konta i treningi da się przenieść, ale nie robi tego instalator |

## Pobranie

```bash
git clone --depth 1 --branch dostawa/live-1.5.0 https://github.com/filipjanczak1989-png/biegamy.git biegamy-live-1.5.0
cd biegamy-live-1.5.0
sha256sum -c BiegaMy-LIVE-1.5.0.tar.gz.sha256
```

Porównaj sumę także z tabelą powyżej. Tę samą paczkę, co do bajtu, zbudował i zainstalował GitHub na ARM64. Można ją odtworzyć na czystym Ubuntu: `python3 one/live/pack.py KATALOG --sha PEŁNY_SHA --instalator`. Inna biblioteka kompresji (zlib-ng) da inną sumę przy tej samej zawartości. Dalej według `CZYTAJ.md`, punkty 1 do 7 po kolei.

## Pierwsze uruchomienie w skrócie

1. `install.sh check`, potem dwa pliki: `/etc/biegamy-live.conf` i kalendarz zawodów.
2. `install.sh install`, potem `live.py sprawdz`.
3. `tailscale serve`, nigdy `funnel`. Sprawdzenie z obcego konta, że adres odmawia.
4. Próba na zmyślonych kontach: konto, trening ręczny, zmyślony plik, wylogowanie, restart.
5. Odłożenie danych próbnych i dopiero wtedy konto Filipa. Hasło i kod odzyskania wpisuje i zapisuje Filip.
6. Kopia poza serwerem, przed pierwszym prawdziwym treningiem.
7. Na końcu włączenie aktualizacji.

## Aktualizacja i powrót

Aktualizacja: integrator zamraża wydanie na `wydanie/one-NUMER`, właściciel klucza podpisuje je jednym poleceniem (`wydaj.py`), serwer pobiera je w ciągu dwóch minut. Kolejno: podpis, kopia danych, próba na kopii, przełączenie, sprawdzenie. Telefon pokazuje nową wersję i listę zmian w „Moje konto, Aplikacja”.

Powrót: `live.py powrot` jednym poleceniem z tabeli w `CZYTAJ.md`. Zmienia program, nie dane. Cofnięta zgoda zostaje cofnięta. Kanał stoi, dopóki nie usuniesz pliku `hold`.

Zawody: godzinę przed startem nie ma aktualizacji, pół godziny przed startem BiegaMy staje, pół godziny po końcu wstaje samo. Aplikacja otwarta wcześniej na telefonie nadal analizuje plik FIT lub GPX bez serwera, a zapis czeka.

## Co Filip może robić

| Funkcja | Stan |
|---|---|
| Jedna ikona „BiegaMy”, własne konto z hasłem, osobne konto Kasi | działa |
| Logowanie zachowane po zamknięciu, restarcie serwera i aktualizacji, 30 dni | działa |
| Dziennik, trening ręczny, plan, kalendarz, cele, historia | działa |
| Import FIT i GPX z pamięci telefonu, trasa, wykresy, kilometry, powtórka | działa |
| Ten sam plik drugi raz | nie tworzy drugiego treningu |
| Zgody dla trenera i ich cofnięcie | działa |
| Analiza pliku bez serwera, także w czasie zawodów | działa, jeśli aplikacja była wcześniej otwarta |
| Wiesław tekstowy: pytania o własne treningi i plan | działa, domyślnie wyłączony, „Moje konto, Aplikacja” |
| Numer wersji, czas aktualizacji, lista zmian | działa |
| Aktualizacje same z siebie | działa po utworzeniu klucza wydawcy |
| Pomiar biegu z GPS w telefonie | osobna aplikacja, Dostawa B |
| Głos, mapy z podkładem, zegarek przez Intervals, zdjęcia, studio | nie ma w tej dostawie |

## Dowody

| Próba | Wynik |
|---|---|
| ARM64 i x86-64 z prawdziwym systemd, `one-live` 53331521637, dokładnie ten SHA | oba zielone: telefony 21 kroków, serwer 22 kroki, 0 błędów |
| Regresja na mojej maszynie, `ad23299f563c5801bf6f7b59bda60247158df346` | 2696 z 2700, 3 pominięte, 1 błąd: test nie znał nowych plików serwera |
| Ten sam test po poprawce, na SHA produktu | 9 z 9. Od `ad23299f` zmienił się tylko plik testu |
| Pełny Linux i Windows na SHA produktu | w toku, wyniki dopiszę w `STAN.md` |
| Wcześniejsze czerwone przebiegi `one-live` | pięć. Trzy po stronie próby, dwa prawdziwe błędy powrotu po zepsutym wydaniu, naprawione |

Próba serwera obejmuje: zły podpis, uszkodzoną paczkę, starszą wersję, kogoś w trakcie pisania, zawody, nagłe zabicie procesu, wydanie, które nie wstaje, powrót i STOP. Próba telefonu to dwa okna Chrome o wymiarach telefonu, dwie osoby i prawdziwy restart serwera.

## Czego nikt jeszcze nie sprawdził

- Oracle M3 z działającym radiem i wynikami.
- Prawdziwy Tailscale Serve. W próbie zastępuje go przekaźnik.
- Samsung M12: instalacja ikony z adresu `ts.net`, wybór pliku, tydzień używania.
- Niezależny odbiór 1.5.0. Wicedyrektor ocenił pozytywnie 1.4.11 w zakresie kodu domowego, a nie tę wersję.

## Znane przeszkody

| Przeszkoda | Kto |
|---|---|
| Brak klucza wydawcy, więc nie ma podpisanego kanału | Filip |
| Kalendarz ważny najwyżej 31 dni. Po terminie BiegaMy staje | Astra Lokalna i Filip |
| Kopie leżą na tej samej maszynie i nie są zaszyfrowane | Astra Lokalna, przed prawdziwymi danymi |
| Tailscale musi być włączony w telefonie | Filip |
| Pomiary Wicedyrektora nie pozwalają uruchomić BiegaMy razem z zawodami | zostaje zatrzymanie |
| Pytania o ból i choroby pozostają zamknięte. „Pomoc i bezpieczeństwo” działa bez Wiesława | decyzja lekarza i prawnika |

## Co odesłać

Lista jest w `CZYTAJ.md`, punkt 10. Najważniejsze: wynik `check` i `sprawdz`, zrzut ekranu Dzisiaj z telefonu i czas radia oraz wyników przed i po. Bez loginów, adresu i danych treningów.
