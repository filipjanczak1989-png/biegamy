# Finisz z otwartym One

[Wbudowany tryb zawodów w One · pomiary dwóch sesji i instrukcja](TELEFON.md)

Laboratorium dla One 1.4.11, sekwencja 28, obraz ARM64 z [testu M3](../README.md). Bez połączenia z Oracle, zmiany limitów usług gospodarza, publicznego portu, zmian w kalendarzu lub w bramce startowej. Zasada RACE pozostaje w sile.

**Werdykt dla równoczesnej pracy podczas zawodów — HOLD.** Żaden profil z zapisami nie spełnił celu poniżej 10% w każdej rundzie. Na czas finiszu rekomenduję [analizę lokalną](#lokalna-analiza-w-czasie-zawodów). Zachować oryginał do późniejszego importu. Nie wyłączać zabezpieczeń M3.

W 35 właściwych oknach obu przebiegów potwierdzono 17 500 symulowanych wyników i 112 000 ramek, w tym 80 000 ramek przy aktywnym One. Żadna nie przekroczyła 250 ms. W dziennikach zweryfikowano łącznie 250 dodatkowych zapisów treningów. Rzeczywistej transmisji nie badano.

## Druga próba z osobnym dyskiem wirtualnym

Osobny obraz ext4 na vdb dla danych One, ten sam magazyn fizyczny hosta. Bez zakupu woluminu. Pozostałe limity gościa jak wcześniej. Wariant pin powtarza serię 12 zapisów. Wariant pair zmniejsza obciążenie do dwóch zapisów w oknie, po jednym na osobę, w odstępie pięciu sekund. To osobny scenariusz użytkowania.

| Profil | Mediana p95 wyników | Mediana zmian w parach | Poniżej 10% | Serie zakończone w 10 s | p95 zapisu One |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kontrola | 24,110 ms | — | — | — | — |
| pin | 21,396 ms | +15,11% | 2/5 | 1/5 | 2513 ms |
| pair | 22,410 ms | −1,38% | 3/5 | 5/5 | 1657 ms |

Kontrola w czwartej rundzie osiągnęła 75,219 ms wobec 18,141–25,157 ms w pozostałych. Porównanie samych median sugerowałoby poprawę obu profili, choć w drugiej rundzie pin dał +251,07%. Tylko jedna seria pin spełniła jednocześnie warunek czasu i opóźnienia. Dla pair przekroczenia wyniosły +23,53% oraz +22,60%. Wszystkie 70 dodatkowych zapisów potwierdzone. Nie przypisujemy skoków samemu dyskowi. Przed zmianą trybu RACE potrzeba pomiaru na docelowym sprzęcie poza zawodami z możliwością natychmiastowego odłączenia One.

[Drugi log ARM64](separate.txt) · [Dane CSV](separate.csv)

## Porównanie na wspólnym dysku

| Wariant | Mediana p95 wyników | Wzrost względem kontroli | Poniżej 10% w parach | Zapisy One w 10 s | p95 żądania zapisu z odczytem wersji |
| --- | ---: | ---: | ---: | ---: | ---: |
| Procesy One zamrożone | 19,078 ms | — | — | — | — |
| Poprzedni profil laboratorium | 24,736 ms | 29,66% | 1/5 | 2/5 serii | 1785 ms |
| Jeden rdzeń, krótszy okres i niższa waga | 21,739 ms | 13,95% | 2/5 | 3/5 serii | 1845 ms |
| Ten sam profil i rozłożenie obu zapisów | 32,529 ms | 70,51% | 0/5 | 2/5 serii | 1429 ms |

Poprzednie +32,3% pochodziło z innej próby z ciągłą pętlą. Tutaj najszybsza konfiguracja obniżyła medianę p95 o 2,997 ms w porównaniu z bieżącą bazą. Do granicy 20,986 ms brakuje ponad 0,75 ms. W najgorszej parze tego wariantu wynik był wolniejszy o 85%. Średnia dla całego dnia ukryłaby tę zmienność. Wszystkie 180 dodatkowych zapisów oraz sześć początkowych wpisów w obu dziennikach zweryfikowano po zakończeniu. Niektóre zapisy skończyły się już po zamknięciu okna pomiarowego. Dlatego nie wolno wnioskować, że obciążenie w każdej sekundzie było identyczne.

[Log ARM64](shared.txt) · [Dane CSV](shared.csv)

## Jak mierzymy

W każdej z pięciu rund kolejność wariantów się zmienia. Na serię przypada 500 potwierdzonych wyników z fsync i kontrolą zawartości oraz 32 symulowanych odbiorców po 100 ramek o długości 1600 bajtów. Radio i wyniki pracują wewnątrz tego samego gościa ARM64. Czas wyniku obejmuje oczekiwanie od planowanej chwili zgłoszenia. P95 to 475. uporządkowany czas z 500. Powyżej 250 ms opóźnienie ramki traktujemy jako sygnał ostrzegawczy. Pełny kod symulatora pozostaje bez zmian w [race.go](../lab/race.go).

* off — cgroup One wraz z klientem jest zamrożona na czas każdej kontroli. W pamięci pozostaje stan One. Pomiary całkowicie bez procesów One przed i po przebiegu są w logach jako offBefore i offAfter. Nie wliczamy ich ani rozgrzewki do par.
* base — poprzedni laboratoryjny profil, rdzenie 0–1, waga CPU 100, limit 50 ms na każde 100 ms. To wartości pomiaru w gościu, bez gwarancji odwzorowania domyślnych wag Docker Compose.
* pin — wyłącznie One i jego klient mogą pracować tylko na CPU 1. Dla tej grupy cpu.weight wynosi 10, limit 5 ms na 10 ms. W obu profilach to maksymalnie pół rdzenia. Żaden rdzeń nie jest zarezerwowany. Nie przypisujemy procesów radia ani wyników do CPU. Zmiany działają łącznie, więc nie przypisujemy zysku pojedynczemu parametrowi.
* base i pin — obie osoby zapisują równocześnie, sześć par co 1350 ms. Klient wysyła następną parę po potwierdzeniu poprzedniej. pace — wariant pin z przesunięciem drugiego zapisu o 675 ms i oczekiwaniem na zakończenie pierwszego. To model kształtowania ruchu po stronie klienta.
* Pierwszy zapis planowany 500 ms po sygnale. elapsed_ms obejmuje czas od odczytania sygnału do końca ostatniego zapisu. Sygnał wyprzedza start symulacji o czas uruchomienia symulatora i rozgrzewkę 400 ms. Sprawdzenie 10 s jest przybliżonym testem wydajności klienta. P95 zapisów obejmuje odczyt aktualnej wersji, nie obejmuje oczekiwania na termin wysyłki.
* Wzrost median to 100 × (mediana p95 wariantu / mediana p95 kontroli − 1). Druga miara to liczba rund, w których p95 było niższe niż 1,10 × p95 kontroli w tej samej rundzie. W pliku CSV każda runda ma własny mianownik. Cel dotyczy wyników zawodów. Równie ważne są brak utraty zapisów, opóźnienia radia oraz czas odpowiedzi użytkownikom One.

Emulacja QEMU TCG, 2 vCPU, 2 GiB RAM. Jedna grupa One z klientem ma 512 MiB, 64 zadania, 8 MiB/s odczytu i 2 MiB/s zapisu na dysku danych. Bez zewnętrznej sieci, kodeka, realnego obciążenia i pomiarów sprzętowych. Host współdzielony z innymi procesami, w pierwszym przebiegu również z krótkimi próbami narzędzi. Nie uruchamiano importów masowych, kopii, aktualizacji ani zewnętrznego AI. Niewielka liczba par i rozrzut ograniczają wnioski. Nie wyliczamy z tego gwarancji ani nie przenosimy milisekund na M3.

## Powtórzenie

W katalogu m3-arm64 przygotować KERNEL, MMIO, BLK i BUSYBOX zgodnie z [instrukcją](../README.md). Wyłącznie na niezależnym stanowisku. W tym laboratorium użyto lokalnie rozpakowanych narzędzi oraz eksportu obrazu. Skrypt replay.sh automatyzuje te kroki na stanowisku z narzędziami w PATH.

```bash
MODE=finish bash lab/replay.sh > /tmp/finisz-a.log
MODE=second bash lab/replay.sh > /tmp/finisz-b.log
python3 finisz/compare.py /tmp/finisz-a.log /tmp/a.csv
python3 finisz/compare.py /tmp/finisz-b.log /tmp/b.csv
(cd finisz && python3 -B -m unittest -v)
bash finisz/check-compose.sh
```

[Limit Docker Compose](limit.yaml) jest wyłącznie do laboratorium. Kontrola tworzy tymczasowy kontener bez startu, sprawdza jego parametry i usuwa go. Waga ustawiana przez cpu_shares zależy od konwersji przez runtime. Przed kolejnym pomiarem odczytać z cgroup rzeczywiste cpu.weight, cpu.max i cpuset.cpus.effective. Aktualny kontroler zawodów wymaga NanoCpus, a ten profil używa CpuPeriod i CpuQuota. Jest celowo poza wdrożeniem.

## Lokalna analiza w czasie zawodów

[Źródło](offline.js) korzysta z jeden-plik.mjs, przebieg.mjs oraz silnika odpowiedzi używanego przez tekstowego Wiesława. Do zbudowania wymagany jest katalog /app/one z obrazu oraz esbuild 0.25.12. Z katalogu m3-arm64, z ustawionymi bezwzględnymi ścieżkami ONE i ESBUILD, uruchomić:

```bash
bash finisz/build-offline.sh /tmp/BiegaMy-Finisz.html
bash finisz/test-offline.sh /tmp/BiegaMy-Finisz.html
```

Otworzyć pobrany HTML w przeglądarce z obsługą JavaScript. Jeden bieg z próbkami i czasem, bez dyscyplin łączonych. Dla nieznanej dyscypliny przyjmujemy bieg i pokazujemy założenie. Szkic trasy bez podkładu, pomijamy odległe czasowo próbki przy rysowaniu. Nie jest to mapa z ochroną stref prywatnych. Nie udostępniać zrzutu z lokalizacją. Nie ma połączenia z kontem, historii, zaleceń zdrowotnych, rejestracji GPS ani zapisu do dziennika. Po zawodach import oryginału w One wykonuje użytkownik, jeśli biegu jeszcze nie ma.

[Kontrola w Chromium offline](browser.txt) obejmuje FIT, GPX, TCX, pojedynczy uszkodzony plik, zaznaczenie odcinka, odpowiedź o najszybszym kilometrze i czyszczenie, 360 oraz 1280 px. Pierwsza wersja testera używała dynamicznego eval zablokowanego przez politykę strony. Zmieniono oczekiwanie na widoczność elementu, bez luzowania zabezpieczeń. To symulacja przeglądarki z załadowanym HTML. Fizycznego telefonu nie użyto.
