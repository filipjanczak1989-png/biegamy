# Kandydat do zamkniętej Bety

**To nie jest wydanie.** To złożenie, które przechodzi komplet prób laboratoryjnych na danych syntetycznych i nadaje się do niezależnego odbioru. Program `kandydat.mjs` nigdy nie ogłasza wydania, a jego zielony wynik nie zamyka żadnej blokady z listy poniżej. Wydanie może ogłosić wyłącznie Filip, po odbiorze przez kogoś innego niż autor kodu.

## Skład

| Składnik | Gałąź | Commit |
|---|---|---|
| One z portem zatwierdzania FIT | codex/biegamy-one-integration | `8e84fd28` |
| Heritage VII (Preview) | codex/heritage-integration-preview | `60f1481e` |
| Genesis | codex/biegamy-genesis-foundation | `836a38e` |
| Cloud Lab | codex/biegamy-cloud-lab | celowo niewłączony |

Program sprawdza ten skład w historii gita przy każdym uruchomieniu, także to, że nie ma w niej żadnego commitu Cloud Lab.

## Odtworzenie

Czysta kopia repozytorium z historią, Linux, Node 24.12.0, Python z Playwright, Chrome.

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs              # 10 bramek
node one/convergence/kandydat.mjs --mutacje    # to samo i sześć zestawów mutacji
```

Bramka zalicza się dopiero z dowodem w wyjściu próby. Kod 0 bez dowodu, przerwanie, brak programu i niezatwierdzone zmiany w drzewie dają niezaliczenie. Sprawdza to `convergence-kandydat.test.mjs`.

## Otwarte blokady

| Nr | Blokada | Stan dzisiaj | Kto | Co ją zamyka |
|---|---|---|---|---|
| B1 | Niezależny audyt Genesis i Convergence | Kod sprawdzał tylko jego autor i zestawy Astry Cloud | audytor inny niż autor kodu | Raport z audytu dla dokładnego SHA kandydata |
| B2 | Zestaw odbiorowy RC1 Astry Cloud daje dziś BLOCK | Dwa powody. Po cofnięciu zgody na plan QA01 i próba ekranu trenera żądają odmowy dla wskazanej osoby, a wcześniejszy odbiór C1 tej samej autorki żąda przyciętego profilu. QA03 żąda zatwierdzenia FIT w dowolnej nowej organizacji, co wyklucza B6 | Astra Cloud (jeden kontrakt pulpitu), lokalna Astra (B6) | Powtórka zestawu bez zmian na nominowanym commicie, tryb `--rc1` |
| B3 | Rzeczywiste logowanie | Jest kontrakt, usługa sesji i dostawca testowy. Nie ma adaptera logowania BiegaMy | Genesis, po decyzji Filipa | Adapter przechodzi testy kontraktowe, serwer działa bez trybu laboratoryjnego |
| B4 | Miejsce uruchomienia serwera | Serwer słucha tylko na 127.0.0.1. GitHub Pages, na którym stoi BiegaMy, nie uruchamia serwera | Filip | Decyzja: komputer w studiu albo hosting. Przy hostingu także HTTPS, kopie zapasowe i nadzór |
| B5 | Próby kontraktu istnieją tylko na tej gałęzi | Zmiany w `serwer.mjs`, `platforma.mjs`, `heritage/one.mjs`, `heritage/most.mjs`, `heritage/odbior.mjs` | obie Astry | Przyjęcie albo własny odpowiednik na ich gałęziach. Lista w CONVERGENCE.md |
| B6 | Bramka FIT zamknięta dla nowych organizacji | Działa tylko dla `bm`, `klub`, `fit`. Docelowy kontrakt Genesis jest gotowy i sprawdzony na kopii | lokalna Astra, potem decyzja Filipa | Cztery zmiany w `bramka-fit.mjs` i `klub.mjs` według GENESIS.md, potem jawna decyzja operatora dla każdej organizacji |
| B7 | Zawodnik nie wycofa zatwierdzonego biegu bez zgody trenera | Po odebraniu zgody albo zmianie trenera wycofanie i korekta są odrzucane, a bieg dalej się liczy | lokalna Astra | Wycofanie własnego wpisu jako operacja ochronna, niezależna od zgody i współpracy |
| B8 | Typ treningu ginie przy zatwierdzaniu FIT | Każdy bieg trafia do odznak jako spokojny. Interwały nie liczą się do odznak za interwały, a dają odznaki za spokojne biegi | obie Astry | Bramka zapisuje typ z planu, adapter Heritage go czyta |
| B9 | Moderacja zdjęć bez przydziału | Zdjęcie czeka i widzi je tylko autor. Nikt nie może go zatwierdzić | Astra Cloud, zasady Filip | Zasada, kto moderuje, i podłączenie `nadzor` w routerze |
| B10 | Usunięcie konta i kopia własnych danych | Nie ma żadnej z tych operacji, a dziennik Genesis jest niezmienny | Genesis z obiema Astrami, zasady Filip | Zasady przechowywania, obie operacje i ich testy, zanim pojawi się pierwsza prawdziwa osoba |
| B11 | Odbiór na prawdziwym sprzęcie | Wszystkie próby biegły na Linuksie z Chrome bez okna | Filip z lokalną Astrą | Android, Windows, OBS i plik z prawdziwego zegarka |
| B12 | Publikacja main wystawiłaby katalog one | Dzisiejszy `deploy.yml` opublikowałby 397 plików laboratorium | Filip | Scalenie PR #10. Sprawdzony na Linuksie z rsync: testy 5/5, zero plików z `one`, strona zostaje cała |

## Proponowana kolejność

1. B12: poprawka jest gotowa i sprawdzona, a chroni przed wyciekiem przy każdym scaleniu.
2. B2 i B6: jedna decyzja Astry Cloud i cztery zmiany lokalnej Astry. Na kopii próbnej z tymi zmianami cały zestaw RC1 przechodzi.
3. B7 i B8: dotyczą tego, co zawodnik zobaczy pierwszego dnia.
4. B5 i B1: jeden kod na gałęziach właścicieli, potem niezależny audyt na jednym commicie.
5. B3, B4, B9 i B10: wymagają decyzji Filipa przed wpuszczeniem prawdziwych osób.
6. B11: na końcu, na wersji, która ma trafić do ludzi.
