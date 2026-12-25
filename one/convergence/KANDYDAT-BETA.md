# Macierz wydania zamkniętej Bety

Stan na 24.12.2026, dla wspólnego złożenia (`RC3.md`), które nie jest jeszcze nominowane. **To nie jest wydanie.** Zielony przebieg programu `kandydat.mjs` pozwala przekazać commit do odbioru i nie podnosi żadnego stopnia w tej tabeli. Wydanie ogłasza wyłącznie Filip.

## Stopnie

| Stopień | Znaczenie |
|---|---|
| laboratoryjnie | działa u autora na danych syntetycznych. Brakuje odbioru kogoś innego albo przyjęcia przez właścicielkę modułu |
| do rzeczywistego odbioru | kod i instrukcja są gotowe. Brakuje prawdziwego środowiska, sprzętu, podpisu albo decyzji |
| odebrane na prawdziwym środowisku | sprawdzone tam, gdzie będzie działać |
| do wydania | odebrane i zatwierdzone przez dyrektora |

Dziś żadna blokada nie jest odebrana na prawdziwym środowisku.

## 15 blokad

| Nr | Blokada | Stopień | Dowód dzisiaj | Kto | Zależy od | Co zostało |
|---|---|---|---|---|---|---|
| B1 | Niezależny audyt Genesis, Convergence i hostingu | laboratoryjnie | `one/genesis-*.test.mjs`, mutacje Genesis i Convergence, grupa Genesis z zestawu Astry Cloud | Astra Cloud | SHA RC3 | Poprawki RC2 i przejście odebrane zakresowo. Zostaje audyt całego RC3 (`ODBIOR-RC3.md`) |
| B2 | Niezależny zestaw odbiorowy bez kalibracji | laboratoryjnie | Zero Ghosts z PASS dla `9404d563`. Scenariusze 20/20 i 15/15 w tym złożeniu | Astra Cloud | nominowany SHA, decyzja o próbie `usuwanie.mjs` (`RC2.md`) | Pełny przebieg `odbior.py` |
| B3 | Logowanie kontem BiegaMy.run | do rzeczywistego odbioru | `genesis-logowanie`, `genesis-wydawca`, `convergence-sesje`, próba w Chromium, 17 kroków odbioru na atrapie z prawdziwym Postgresem | Filip, potem Klaudiusz | zgoda na trzeci projekt Supabase | Jedno polecenie z `one/supabase-test/SUPABASE-TEST.md` na pustym projekcie. Potem odczyt trzech ustawień produkcji |
| B4 | Hosting | do rzeczywistego odbioru | Próba instalatora w prawdziwym trybie Bety, lista gotowości (`biegamy-one gotowosc`), powrót między wydaniami o różnej budowie baz, One w przeglądarce przez HTTPS za prawdziwym Caddy (`proba-https.py`), próba usługi w ograniczeniach systemd, utrata serwera i odtworzenie przez HTTPS, pomiar dla 20, 50 i 100 osób (`one/hosting/VPS.md`) | Filip | zakup serwera, subdomena, druga lokalizacja | Instalator na prawdziwym serwerze i pierwsze próbne odtworzenie |
| B5 | Zmiany w plikach One i Heritage przyjęte przez właścicielki | laboratoryjnie | One `900aaa12` przyjęło większość wcześniejszych prób. Rozliczenie plik po pliku i nowe próby: `CONVERGENCE.md` | lokalna Astra, Astra Cloud | publikacja RC2 | Przyjęcie albo własny odpowiednik listy z `CONVERGENCE.md` |
| B6 | Bramka FIT decyzją operatora | do rzeczywistego odbioru | Przyjęte w One. `convergence-fit-kontrakt`, `genesis-fit`, grupa kontrakty. Cała droga na serwerze, od polecenia operatora do wpisu w dzienniku: `hosting-gospodarz` i próba instalatora | lokalna Astra, odbiór Astra Cloud | B2, B4, decyzja o prawdziwych plikach | `biegamy-one dopusc-fit test <organizacja>` na serwerze testowym |
| B7 | Zawodnik wycofuje własny bieg bez trenera | do rzeczywistego odbioru | Przyjęte w One. `convergence-fit`, `convergence-rc2`, próba B7 z `rc2-gate/historia.mjs` | lokalna Astra, odbiór Astra Cloud | B2 | Próba z prawdziwym plikiem z zegarka |
| B8 | Typ treningu w dzienniku i odznakach | do rzeczywistego odbioru | Przyjęte w One. `convergence-fit`, grupy korekta i odznaki | lokalna Astra, odbiór Astra Cloud | B2 | Decyzja, czy „Bieg ciągły” liczy się jako Tempo |
| B9 | Moderacja i odwołania | do rzeczywistego odbioru | Wyznaczanie osób, kolejka, decyzja z uzasadnieniem i odwołanie rozpatrywane przez inną osobę. `convergence-moderacja`, grupa moderacja | Filip | druga osoba do odwołań | Wskazanie drugiej osoby i zatwierdzenie zasad w `REGULAMIN-BETY.md` |
| B10 | Prywatność i retencja | do rzeczywistego odbioru | Eksport i usunięcie w pięciu bazach, kopiach i drugiej lokalizacji, PASS dla ZG1 do ZG7. Projekty dokumentów w `one/dokumenty`. Tester przyjmuje regulamin przed wejściem, a serwer Bety nie rusza, dopóki teksty mają braki (`convergence-regulamin`). Osobne zgody na tętno, odczucia i żywienie, usuwanie po cofnięciu także z kopii (`convergence-zdrowie`, `hosting-zdrowie`). Niezależny odbiór prywatności, fazy I do III: oba ustalenia zamknięte, żadne nie jest otwarte (`ODBIOR-PRYWATNOSC.md`) | Filip z prawnikiem | przegląd prawny, niezależny odbiór zgód | Zatwierdzenie terminów, polityki, regulaminu, wieku i treści trzech zgód. Pytania do prawnika są w `DO-KONSULTACJI-PRAWNEJ.md` |
| B11 | PWA na prawdziwym telefonie i prawdziwy zegarek | do rzeczywistego odbioru | Chrome nie widzi przeszkód w instalacji (`proba-konta.py`). Ekrany każdej roli na szerokości telefonu, razem z podstawionymi awariami (`proba-ekranow.py`). Powrót do aplikacji, wybór pliku i braki sieci (`proba-telefonu.py`). Wyłącznie Linux i Chrome bez okna | Filip | B3, B4 | Lista „Sprawdzenie na telefonie” w `one/hosting/VPS.md`: jeden Android, jeden iPhone, jeden prawdziwy plik FIT. Google Play i APK nie blokują pierwszej Bety |
| B12 | Publikacja `main` nie wystawia katalogu `one` | do rzeczywistego odbioru | PR #10 scalony 22.12.2026 o 10:25, wdrożenie przeszło. Test `blizna-319` z prawdziwym rsync w tym złożeniu | Filip, odbiór Astra Cloud | nic | Potwierdzenie audytorki. Katalogu `one` na `main` nie ma, więc wykluczenia nie widać jeszcze w praktyce |
| B13 | Pojemność ponad 100 osób i sesji | do rzeczywistego odbioru | Przyjęte w One. `convergence-pojemnosc`, obciążenie 20, 50 i 100 osób. Na Windows lokalna Astra zmierzyła przy 100 osobach naraz przestój do 7,4 s | lokalna Astra, pomiar Filip | B4 | Pomiar na kupionym serwerze, zanim testerów będzie więcej niż 20 |
| B14 | Cel tygodnia, własne zajęcia i wejścia studia | laboratoryjnie | `convergence-cel`, `convergence-studio`, próba `proba-studia.py` w Chromium, `rc2-gate/studio.mjs` | lokalna Astra | B5 | Przyjęcie trzech kontraktów w One |
| B15 | Plany po zmianie trenera zostają u zawodnika | laboratoryjnie | `convergence-cel`, próba B15 z `rc2-gate/historia.mjs`, ekran w `proba-studia.py` | lokalna Astra | B5 | Przyjęcie kontraktu w One |

Zgodność tej tabeli z programem sprawdza `convergence-kandydat.test.mjs`.

## Decyzje, na które czekamy

| Decyzja | Propozycja | Co blokuje |
|---|---|---|
| Trzeci projekt Supabase do prób | wstrzymać stary testowy albo wykupić plan płatny | B3 |
| Serwer | mały VPS w Unii, od około 20 zł brutto miesięcznie | B4 |
| Druga lokalizacja kopii | inny dostawca niż serwer | B4, B10 |
| Gdzie trafia świadek usunięć | prywatny kanał powiadomień na telefonie i skrzynka, do której serwer nie ma dostępu | B4, B10 |
| Zatwierdzanie prawdziwych biegów z pliku FIT w Becie | tak, decyzją operatora dla konkretnej organizacji, w tym samym commicie, który otworzy Betę. Bez tej decyzji do dziennika trafiają biegi z zegarka, a plik FIT służy tylko do porównania z planem | B6 |
| Osobna aplikacja intervals.icu dla One | tak, bo stara obsługuje użytkowników BiegaMy.run | zegarki w Becie |
| Retencja rejestru usunięć | 90 dni | B10 |
| Pozostałe terminy | tabela w `one/dokumenty/RETENCJA.md` | B10 |
| Treść trzech zgód na dane o zdrowiu | `one/dokumenty/ZGODY-ZDROWIE.md`, po przeczytaniu przez prawnika | B10 |
| Najniższy wiek | 18 lat w Becie | B10 |
| Druga osoba do odwołań | ktoś inny niż Filip, bo system nie pozwala rozpatrzyć odwołania od własnej decyzji | B9 |
| „Bieg ciągły” jako Tempo w odznakach | do decyzji Filipa | B8 |

## Kolejność

1. B1 i B2: niezależny odbiór RC3.
2. B5, B14 i B15: przyjęcie kontraktów. Można równolegle.
3. B3 i B4: projekt testowy i serwer. Można zacząć od razu po zgodzie, bo nie wymagają danych użytkowników.
4. B9 i B10: zasady i dokumenty przed zaproszeniem pierwszej osoby.
5. B11: telefon i zegarek na serwerze testowym, na wersji, która ma trafić do ludzi.
6. Zgoda dyrektora i osobny commit otwierający tryb `beta` (`one/hosting/decyzje.mjs`).

## Odtworzenie prób

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/odbior-srodowisko.mjs                                          # bez „kompletne” żaden wynik się nie liczy
node one/convergence/kandydat.mjs                                       # 16 bramek
node one/convergence/kandydat.mjs --mutacje --logi /katalog/poza/repo   # to samo i dwanaście zestawów mutacji
```

Bramka zalicza się dopiero z dowodem w wyjściu próby. Kod 0 bez dowodu, krok częściowy, przerwanie, brak programu i niezatwierdzone zmiany w drzewie dają niezaliczenie. Po przerwaniu ta sama komenda wznawia pracę i przyjmuje tylko wyniki tego samego commita, których log nadal zawiera dowód.
