# Kandydat do zamkniętej Bety

**To nie jest wydanie.** To złożenie, które przechodzi komplet prób laboratoryjnych na danych syntetycznych i nadaje się do niezależnego odbioru. Program `kandydat.mjs` nigdy nie ogłasza wydania, a jego zielony wynik nie zamyka żadnej blokady z listy poniżej. Wydanie może ogłosić wyłącznie Filip, po odbiorze przez kogoś innego niż autor kodu.

## Skład

| Składnik | Gałąź | Commit |
|---|---|---|
| One z portem zatwierdzania FIT | codex/biegamy-one-integration | `8e84fd28` |
| Heritage VII (Preview) | codex/heritage-integration-preview | `60f1481e` |
| Genesis | codex/biegamy-genesis-foundation | `e82f7d2` |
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
```

Bramka zalicza się dopiero z dowodem w wyjściu próby. Kod 0 bez dowodu, przerwanie, brak programu i niezatwierdzone zmiany w drzewie dają niezaliczenie. Sprawdza to `convergence-kandydat.test.mjs`.

## Otwarte blokady

| Nr | Blokada | Stan dzisiaj | Kto | Co ją zamyka |
|---|---|---|---|---|
| B1 | Niezależny audyt Genesis, Convergence i hostingu | Kod sprawdzał jego autor i zestawy Astry Cloud. Doszło logowanie, usuwanie danych i kopie zapasowe, czyli to, co audytu wymaga najbardziej | audytor inny niż autor kodu | Raport z audytu dla dokładnego SHA kandydata |
| B2 | Zestaw odbiorowy RC1 Astry Cloud daje dziś BLOCK | Dwa powody. Po cofnięciu zgody na plan QA01 i próba ekranu trenera żądają odmowy dla wskazanej osoby, a wcześniejszy odbiór C1 tej samej autorki żąda przyciętego profilu. QA03 żąda zatwierdzenia FIT w dowolnej nowej organizacji, co wyklucza B6 | Astra Cloud (jeden kontrakt pulpitu), lokalna Astra (B6) | Powtórka zestawu bez zmian na nominowanym commicie, tryb `--rc1` |
| B3 | Adapter logowania sprawdzony tylko u próbnego wydawcy | Adapter, sesje, drugi składnik i ekrany działają. Istniejące konta wchodzą bez ponownej rejestracji. Brakuje kontaktu z prawdziwym Supabase | Filip, potem Genesis | Rodzaj klucza podpisu sprawdzony w panelu, próba na osobnym pustym projekcie, commit otwierający tryb `beta`. Szczegóły: `KONTA-BIEGAMY.md` |
| B4 | Hosting istnieje jako projekt i narzędzia, nie jako serwer | Architektura, HTTPS, kopie, nadzór i wycofywanie są sprawdzone na komputerze próbnym. Bez sieci zewnętrznej i bez systemd | Filip | Serwer, subdomena, druga lokalizacja, klucz prywatny kopii, pierwsze próbne odtworzenie. Szczegóły: `one/hosting/HOSTING.md` |
| B5 | Próby kontraktu istnieją tylko na tej gałęzi | Zmiany w `serwer.mjs`, `platforma.mjs`, `panel.mjs`, `heritage/one.mjs`, `heritage/most.mjs`, `heritage/odbior.mjs`. Najpilniejsza: odejście osoby z rezerwacją zatrzymuje start One | obie Astry | Przyjęcie albo własny odpowiednik na ich gałęziach. Lista w CONVERGENCE.md |
| B6 | Bramka FIT zamknięta dla nowych organizacji | Zasada zatwierdzona: operator dopuszcza jawnie, po wdrożeniu pełnego kontraktu. Kontrakt jest gotowy i sprawdzony na kopii | lokalna Astra | Cztery zmiany w `bramka-fit.mjs` i `klub.mjs` według GENESIS.md |
| B7 | Zawodnik nie wycofa zatwierdzonego biegu bez zgody trenera | Po odebraniu zgody albo zmianie trenera wycofanie i korekta są odrzucane, a bieg dalej się liczy | lokalna Astra | Wycofanie własnego wpisu jako operacja ochronna, niezależna od zgody i współpracy |
| B8 | Typ treningu ginie przy zatwierdzaniu FIT | Każdy bieg trafia do odznak jako spokojny. Interwały nie liczą się do odznak za interwały, a dają odznaki za spokojne biegi | obie Astry | Bramka zapisuje typ z planu, adapter Heritage go czyta |
| B9 | Zasady moderacji i procedura odwołania | Wyznaczanie osób działa, a kolejka zdjęć i zgłoszeń jest dla nich otwarta. Nie ma zasad dla użytkowników ani drogi odwołania | Filip, ekran lokalna Astra | Krótki regulamin treści, kto rozpatruje odwołanie, kto jest pierwszym moderatorem |
| B10 | Okres przechowywania i polityka prywatności One | Kopia danych i usunięcie konta działają. Nie ustalono, jak długo trzymać dowody zgód, a polityka BiegaMy.run opisuje inne zasady niż One | Filip z prawnikiem | Dokumenty dla One przed pierwszą prawdziwą osobą. Lista pytań: `DANE-OSOBOWE.md` |
| B11 | Odbiór na prawdziwym sprzęcie | Wszystkie próby biegły na Linuksie z Chrome bez okna | Filip z lokalną Astrą | Android, Windows, OBS i plik z prawdziwego zegarka |
| B12 | Publikacja main wystawiłaby katalog one | PR #10 odebrany: poprawka działa, wszystkie próby jej popsucia są wykrywane. Scalenie uruchomi wdrożenie, które nie zmieni treści strony | Filip | Osobna zgoda na scalenie, metodą squash. Szczegóły: `ODBIOR-PR10.md` |
| B13 | Pojemność One: 99 profili i 100 sesji | Setna osoba nie zaimportuje treningu, a setna otwarta sesja odetnie następne. Zamkniętej Becie do około 50 osób to wystarczy | lokalna Astra | Zniesienie obu limitów albo świadoma liczba uczestników |
| B14 | Studio dostaje przykładowe zajęcia i wejścia | Nowa osoba zaczyna już od pustego tygodnia. Nowe studio nadal widzi zajęcia z danych próbnych, a każda osoba 4 wejścia | lokalna Astra | Polecenia: własne zajęcia i przyznanie wejść. Do tego czasu Beta bez modułu studia |

## Proponowana kolejność

1. B12: scalenie PR #10. Poprawka jest odebrana.
2. B5 (awaria startu, A18), B2 i B6: obie Astry. Dopiero z ich poprawkami powstaje RC2.
3. B7, B8 i B14: to, co zawodnik i studio zobaczą pierwszego dnia.
4. B3 i B4: panel Supabase, projekt próbny, serwer i subdomena. Można zacząć równolegle, bo nie wymagają danych użytkowników.
5. B1: niezależny audyt RC2 na jednym commicie.
6. B9, B10 i B13: zasady i dokumenty przed zaproszeniem pierwszej osoby.
7. B11: na końcu, na wersji, która ma trafić do ludzi.
