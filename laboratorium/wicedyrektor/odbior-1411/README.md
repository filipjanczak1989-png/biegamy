# Odbiór Wicedyrektora · One 1.4.11 · sekwencja 28

Produkt `c93432821928fc604b80aa902c8b082ca67629ef` z wydanie/one-1.4.11. [Zakres Architekta](https://github.com/filipjanczak1989-png/biegamy/blob/1600852dc5dd8303df5719549341873993828dbe/one/koordynacja/ODBIOR-1.4.11.md). Linux x64, Chromium, wyłącznie fikcyjne konta. Produkt bez zmian.

**PASS w badanym zakresie kodu domowego. INCOMPLETE dla tożsamości paczek Windows.** Bez stwierdzonego P0 w tych scenariuszach. Brak decyzji o dopuszczeniu. Osobno pozostają Janusz, fizyczny Windows i decyzja Dyrektora. Nie oceniałem Wiesława, GPS telefonu ani hostingu w ramach odbioru.

| Sprawdzenie | Wynik | Dowód |
|---|---|---|
| Konta, Centrum, zgody, kopie i zasady, w tym wiosenna zmiana czasu | 30/30, 115 biegów w cyklu autora | native.log |
| Pierwszy dzień dwóch osób | 47 kroków, zero błędów | day.log |
| Centrum z odtworzonego wydania 1.4.11 | 14 kroków, w tym zabicie serwera i Centrum, uszkodzone dane i odtworzenie | centrum.log |
| 1.4.10 → odrzucenie uciętego ZIP → 1.4.11 → 1.4.10 | 17 kroków. 1.4.10 wyłącznie jako punkt startowy powrotu | powrot.log |
| Dwa warianty zgody oraz własne 90 dni | 3/3 | sezon.mjs, sezon.log |
| Brak miejsca na nośniku i uszkodzona kopia | 1/1 | dysk.mjs, dysk.log |

## Co widzi trener

Dwa konta, ten sam bieg 4123 m sprzed zgody wpisany po jej udzieleniu. W trybie prywatnym trener widzi tylko późniejszy bieg 5234 m. W wariancie widoczne widzi oba. Oznaczenia dla właściciela zgadzają się z listą trenera. Cofnięcie daje 403, odnowienie pozostawia pustą listę. Dla wdrożenia sieciowego zachować ustawienie prywatne.

## Jesień i cofnięcie danych

Od 10 września do 8 grudnia 2026 włącznie. Po jednym wpisie dziennie na konto oraz po dwa dodatkowe w obu wystąpieniach 02:30 dnia 25 października w Warszawie. Sześć restartów planowych. Dla każdego dnia porównanie całej wielostronicowej listy dystansów z osobnym wzorcem dla każdego konta. 92 biegi i 374 006 m oraz 92 biegi i 650 006 m. Zero utraconych lub dodatkowych wpisów.

Kopia z dnia 36, cofnięcie zgody w dniu 51, przywrócenie w dniu 66 z zachowaniem lokalnego rejestru. Obie listy kompletne, trener nadal otrzymał 403. Po ponownej zgodzie w dniu 71 widział dokładnie 19 późniejszych biegów. Nie jest to dowód odzyskania ostatnich wpisów po utracie całego komputera. Symulacja zerowego wolnego miejsca dotyczy kontroli przed kopią. Po zmianie bajtów w kopii One odmówiło odtworzenia i zachowało oryginalny wpis 7134 m.

Dwie pierwsze próby mojego testera zatrzymały się przez moje błędne założenia. Pierwsza pobierała tylko 10 wpisów z pierwszej strony. Druga oczekiwała pola ok zamiast liczby osób w sprawdzonej kopii. Zachowane w pierwsza i druga. Zmieniłem wyłącznie tester. Końcowa powtórka po dostosowaniu ścieżek do repozytorium jest w kontrola.log.

## Paczki do wyjaśnienia

Odtworzyłem ZIP-y skryptem prywatne/zbuduj-paczke.py z oficjalnym node.exe i LICENSE z node-v24.12.0-win-x64.zip. SHA-256 node.exe zgodny z kartą. Python 3.12 i 3.13 dały te same sumy dla obu archiwów. Zmiana końców linii licencji na LF też nie dała oczekiwanej sumy prywatnego ZIP. Brak oryginalnych paczek do porównania plik po pliku. Przyczyna nieustalona. Nie świadczy to samo w sobie o uszkodzeniu paczek. Szczegóły w build.log, build2.log i lf.log.

| ZIP | Karta Architekta | Lokalna budowa |
|---|---|---|
| Prywatny | 11226b932c7211af56bc6964e7d582ae5314f0fd58106e73630142b2bcfc88dc | c0515e012196ac8d2ec22f158cdcc61e4649500157afcd86c0d7fc0e4f3ea575 |
| Demonstracyjny | d9c58dc2583e3240c9f325515b4fa06fd22b6ad16ac5953474754c3f6ed48ad3 | e8b33d4493f1e51b8d76800641d3b851747c68618bef8fbdb223107c6d97af02 |

Astra Lokalna powinna porównać sumy otrzymanych oryginałów z kartą przed startem. Architekt powinien przekazać manifesty SKLAD.txt, sumy.json i opis środowiska budowy do porównania. Próby Centrum użyły lokalnej budowy oraz linuksowego Node 24.12.0 przez BM_WEZEL. Nośnik symulowany katalogiem. Testy native.log i day.log użyły Node 24.22.3.

## Powtórzenie z katalogu głównego

Na gałęzi raportu, z Node 24.12.0 dla niezależnych prób, na osobnym stanowisku z Chromium i Playwright.

```sh
node --test laboratorium/wicedyrektor/odbior-1411/{sezon,dysk}.mjs
node --test one/prywatne*.test.mjs one/zasady-do-decyzji.test.mjs
BM_CHROMIUM=/usr/bin/chromium python3 one/prywatne/proba-domu.py
```
