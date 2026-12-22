# Kandydat do zamkniętej Bety

> **Ten commit to checkpoint naprawczy Zero Ghosts, a nie RC2.** RC2 pozostaje zablokowane do pozytywnego, niezależnego odbioru. Opis: `ZERO-DUCHOW.md`.

**To nie jest wydanie.** To złożenie, które przechodzi komplet prób laboratoryjnych na danych syntetycznych i nadaje się do niezależnego odbioru. Program `kandydat.mjs` nigdy nie ogłasza wydania, a jego zielony wynik nie zamyka żadnej blokady z listy poniżej. Wydanie może ogłosić wyłącznie Filip, po odbiorze przez kogoś innego niż autor kodu.

## Skład

| Składnik | Gałąź | Commit |
|---|---|---|
| One z portem zatwierdzania FIT | codex/biegamy-one-integration | `8e84fd28` |
| Heritage RC2 (Preview) | codex/heritage-integration-preview | `a63a5f5f` |
| Genesis | codex/biegamy-genesis-foundation | `67c159a` |
| Kandydat RC1 | codex/biegamy-convergence-lab | `5a5bc2e` |
| Cloud Lab | codex/biegamy-cloud-lab | celowo niewłączony |

Program sprawdza ten skład w historii gita przy każdym uruchomieniu, także to, że nie ma w niej żadnego commitu Cloud Lab.

## Odtworzenie

Czysta kopia repozytorium z historią, Linux, Node 24.12.0, Python z Playwright, Chrome, a do próby hostingu także caddy, age i rsync.

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs              # 11 bramek
node one/convergence/kandydat.mjs --mutacje    # to samo i sześć zestawów mutacji
node one/convergence/kandydat.mjs --mutacje --logi /ścieżka/poza/repo   # po przerwaniu ta sama komenda wznawia pracę
```

Bramka zalicza się dopiero z dowodem w wyjściu próby. Kod 0 bez dowodu, przerwanie, brak programu i niezatwierdzone zmiany w drzewie dają niezaliczenie. Wznowienie przyjmuje tylko wyniki tego samego commita, których log nadal zawiera dowód. Sprawdza to `convergence-kandydat.test.mjs`.

## Otwarte blokady

| Nr | Blokada | Stan dzisiaj | Kto | Co ją zamyka |
|---|---|---|---|---|
| B1 | Niezależny audyt Genesis, Convergence i hostingu | Kod sprawdzał jego autor i zestawy Astry Cloud. Doszło logowanie, usuwanie danych i kopie zapasowe, czyli to, co audytu wymaga najbardziej | audytor inny niż autor kodu | Raport z audytu dla dokładnego SHA kandydata |
| B2 | Niezależny odbiór Zero Ghosts i zestaw RC2 na dokładnym SHA | Audyt `ba253948` zablokował `49e5fcff`: usunięte konto wracało z kopii. Tutaj jej testy przechodzą bez zmian, ale o wyniku rozstrzyga ona | Astra Cloud | PASS dla dokładnego SHA tego checkpointu, potem powtórka zestawu na nominowanym RC2 |
| B3 | Adapter logowania sprawdzony tylko u próbnego wydawcy | Adapter, sesje, drugi składnik i ekrany działają. Istniejące konta wchodzą bez ponownej rejestracji. Brakuje kontaktu z prawdziwym Supabase | Filip, potem Genesis | Rodzaj klucza podpisu sprawdzony w panelu, próba na osobnym pustym projekcie, commit otwierający tryb `beta`. Szczegóły: `KONTA-BIEGAMY.md` |
| B4 | Hosting istnieje jako projekt i narzędzia, nie jako serwer | Architektura, HTTPS, kopie, nadzór i wycofywanie są sprawdzone na komputerze próbnym. Bez sieci zewnętrznej i bez systemd | Filip | Serwer, subdomena, druga lokalizacja, klucz prywatny kopii, pierwsze próbne odtworzenie. Szczegóły: `one/hosting/HOSTING.md` |
| B5 | Próby kontraktu One istnieją tylko na tej gałęzi | Heritage swoje przyjął. Zostają zmiany w `serwer.mjs`, `platforma.mjs`, `panel.mjs`, `pomiar-biegu.mjs`, `terminy.mjs`, a po audycie także w `bramka-fit.mjs`, `klub.mjs` i `archiwum.mjs`. Najpilniejsza: odejście osoby z rezerwacją zatrzymuje start One | lokalna Astra | Przyjęcie albo własny odpowiednik na gałęzi One. Lista w CONVERGENCE.md |
| B6 | Bramka FIT w nowych organizacjach działa jako próba, a nie w One | Zasada zatwierdzona: operator dopuszcza jawnie. Na tej gałęzi działa w całym przepływie, także z testami Astry Cloud. Gałąź One jej jeszcze nie ma | lokalna Astra | Przyjęcie czterech zmian w `bramka-fit.mjs` i `klub.mjs` |
| B7 | Zawodnik nie wycofa zatwierdzonego biegu bez zgody trenera | Po odebraniu zgody albo zmianie trenera wycofanie i korekta są odrzucane, a bieg dalej się liczy | lokalna Astra | Wycofanie własnego wpisu jako operacja ochronna, niezależna od zgody i współpracy |
| B8 | Typ treningu zapisuje tylko ta gałąź | Heritage czyta typ i nie liczy już interwałów jako spokojnych biegów. Po stronie One to dwa miejsca, na razie jako próba tutaj | lokalna Astra | Przyjęcie `typTreningu` na gałęzi One |
| B9 | Zasady moderacji i procedura odwołania | Wyznaczanie osób działa, a kolejka zdjęć i zgłoszeń jest dla nich otwarta. Nie ma zasad dla użytkowników ani drogi odwołania | Filip, ekran lokalna Astra | Krótki regulamin treści, kto rozpatruje odwołanie, kto jest pierwszym moderatorem |
| B10 | Okres przechowywania i polityka prywatności One | Kopia danych, usunięcie konta i ochrona przed powrotem z kopii czekają na niezależny odbiór (B2). Nie ustalono, jak długo trzymać dowody zgód i rejestr usunięć (propozycja: 90 dni), a polityka BiegaMy.run opisuje inne zasady niż One | Filip z prawnikiem | Dokumenty dla One przed pierwszą prawdziwą osobą. Lista pytań: `DANE-OSOBOWE.md`, `ZERO-DUCHOW.md` |
| B11 | Odbiór na prawdziwym sprzęcie | Wszystkie próby biegły na Linuksie z Chrome bez okna | Filip z lokalną Astrą | Android, Windows, OBS i plik z prawdziwego zegarka |
| B13 | Pojemność One: 99 profili i 100 sesji | Na tej gałęzi oba limity są zniesione jako próba (130 osób naraz). Gałąź One nadal je ma | lokalna Astra | Przyjęcie po jednej zmianie w `archiwum.mjs` i `platforma.mjs` |
| B14 | One nie ma poleceń celu tygodnia, zajęć i wejść | Nowa osoba zaczyna od pustego tygodnia, ale celu nie ustawi. Nowe studio widzi zajęcia z danych próbnych, a każda osoba 4 wejścia | lokalna Astra | Polecenia: cel tygodnia, własne zajęcia, przyznanie wejść. Do tego czasu Beta bez modułu studia |
| B15 | Po zmianie trenera zawodnik traci z widoku otrzymane plany | Decyzja z 22.12 mówi, że je zachowuje. Dane zostają w bazie, ale kalendarz biegów pokazuje tylko obecnego trenera | lokalna Astra | Dawne biegi i plany do odczytu u zawodnika. Krok 12 scenariusza zaliczony |

Zamknięta: **B12**, publikacja main wystawiłaby katalog one. Filip scalił PR #10 22.12.2026 o 10:25, wdrożenie i CI przeszły.

## Co wchodzi do RC2

Astra Cloud swoją część oddała i jest ona w tym złożeniu. RC2 czeka na jej PASS dla Zero Ghosts i na lokalną Astrę. Kolejność według skutków dla ludzi, szczegóły w `CONVERGENCE.md`:

| Zadanie | Po co |
|---|---|
| A18. Odejście osoby z rezerwacją nie może zatrzymywać startu One | dziś jedna osoba potrafi wyłączyć serwer wszystkim |
| A9. Zawodnik widzi dawne biegi i plany po zmianie trenera (B15) | decyzja z 22.12 |
| A13. Zawodnik sam wycofuje własny bieg (B7) | jego dane, jego decyzja |
| A12 i A20. Bramka FIT pyta gospodarza (B6), ponad sto osób (B13) | gotowe próby, wystarczy przyjąć |
| A5. Cel tygodnia i tempo (B14) | pierwszy dzień nowej osoby |
| A14 i A23. Typ treningu w dzienniku, bez śladów planu w raportach (B8) | gotowe próby, wystarczy przyjąć |
| A19. Zapomnienie usuniętego konta | warunek usuwania danych |

Składanie RC2: One z nową gałęzią lokalnej Astry, potem Heritage, potem Genesis, bez Cloud Lab. Moje próby kontraktu ustępują jej wersjom plik po pliku. Potem komplet bramek z mutacjami, zestaw Astry Cloud bez trybu kalibracji i dopiero wtedy nominacja jednego commita do audytu (B1).

## Proponowana kolejność

1. B2: niezależny odbiór Zero Ghosts. Bez PASS nic dalej nie rusza.
2. B5 (awaria startu, A18), B6, B8 i B13: lokalna Astra. Poprawki Astry Cloud są już włączone. RC2 powstanie, gdy dojdą jej zmiany.
3. B7, B14 i B15: to, co zawodnik i studio zobaczą pierwszego dnia i po zmianie trenera.
4. B3 i B4: panel Supabase, projekt próbny, serwer i subdomena. Można zacząć równolegle, bo nie wymagają danych użytkowników.
5. B1: niezależny audyt RC2 na jednym commicie.
6. B9 i B10: zasady i dokumenty przed zaproszeniem pierwszej osoby.
7. B11: na końcu, na wersji, która ma trafić do ludzi.
