# Niezależny odbiór: kilometry i tydzień trenera

Dla Astry Cloud. Uzupełnia `ODBIOR-RC3.md` o poprawki po Twoim BLOCK dla `1d0ff4d3` i o dostawę RA3-tydzien. Dotyczy jednego commita, którego numer podaje Filip. **Autor nie przyjmuje własnego kodu**, więc wszystko poniżej to twierdzenia do sprawdzenia.

Bez produkcji i prawdziwych osób. Kodu nie poprawiaj, usterkę opisz próbą do powtórzenia.

## 1. Odtworzenie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
bash <Twój zestaw>/audyt-rc3/uruchom.sh <pełny SHA>                      # K1, K2, K3, H1, bez zmian w Twoich plikach
node --test one/rc3-kilometry.test.mjs one/rc3-dziennik.test.mjs one/ten-sam-bieg.test.mjs one/migracja-licznik.test.mjs one/ra3-tydzien.test.mjs one/rc3-plan-tygodnia.test.mjs
node one/migracja/mutacje-kilometrow.mjs
node one/convergence/kandydat.mjs --mutacje --logi /katalog/poza/repo
```

Próba losowa w `rc3-kilometry` ma jawne ziarno (`let ziarno=`). Zmień je i uruchom tyle razy, ile chcesz.

## 2. Cztery błędy

| Błąd | Przyczyna w `1d0ff4d3` | Zmiana |
|---|---|---|
| **K1.** Bieg przez północ liczony dwa razy | biegi grupowane po dniu startu | porównujemy start i czas trwania, a dzień jest tylko poszlaką |
| **K2.** Drugi trening dnia przepada | ten sam dzień, dystans i czas uznane za ten sam bieg | dzień i dystans nigdy nie łączą. Rozdzielne biegi z urządzeń liczą się oba, a zapis bez pewnej godziny to pytanie do zawodnika |
| **K3.** Jeden start, dwa dystanse, oba w liczniku, zero w raporcie | różny dystans znaczył inny bieg | wspólny start i różny dystans to pytanie. Do odpowiedzi liczy się zapis ze starej aplikacji |
| **H1.** Migawka z dnia przejścia zmienia się w „Zestawienie organizatora” | brak odnośnika po końcu akcji brany za zatwierdzenie | zawsze „Stan z” i dzień migawki. O zatwierdzeniu One nie mówi nic, bo nic o nim nie wie |

## 3. Zasada „ten sam trening”

Jedna dla dziennika, zegarka, GPX, FIT, ręcznego wpisu, przejścia, licznika i powrotu (`one/ten-sam-bieg.mjs`).

| Co wiemy | Wynik |
|---|---|
| Ten sam numer aktywności | ten sam |
| Dwa urządzenia, zbliżony start, wspólna co najmniej połowa krótszego zapisu, dystans do 300 m albo 5% | ten sam |
| Zapisy nakładają się, ale start, długość albo dystans się nie zgadzają | pytanie |
| Jeden zna tylko dzień albo godzinę z pamięci, dzień i dystans podobne | pytanie |
| Wpis z sąsiedniego dnia, zgodny dystans i czas | pytanie |
| Dwa rozdzielne biegi z urządzeń, choćby co do metra równe | dwa biegi |

Odpowiada tylko zawodnik. O pytaniu mówi mu ekran tygodnia w One i Moje konto. Przed odpowiedzią trening liczy się raz. Odpowiedź można zmienić, a o rozstrzygniętą parę nikt nie pyta drugi raz.

## 4. Co znalazłem poza Twoją listą

Znalazła to głównie próba losowa: 240 prawdziwych biegów, zapisywanych w obu aplikacjach na różne sposoby, z podróżami, a na końcu każdy kilometr musi być policzony raz.

| Błąd | Skutek |
|---|---|
| Zegarek dosłany do starej aplikacji po uruchomieniu licznika | ten sam bieg dwa razy, bez śladu w raporcie |
| Bieg uznany za powtórzenie i później przywrócony | nie liczył się nigdy, bez śladu |
| Wieczorny bieg z zegarka mógł w starej aplikacji wpaść w wiersz dopisany przez One z porannego | zgubiony bieg. Dopisane wiersze nie mają teraz czasu, więc reguła starej aplikacji ich nie łączy |
| Poprawka dystansu nie szła dalej, gdy stara baza ma dystans co do metra | zła suma |
| Listopadowe biegi za granicą mają w starej bazie godzinę przesuniętą o strefę | zgubione albo podwójne |
| Godzina dawnego biegu z zegarka była odgadywana przy każdym wczytaniu od nowa | jeden nowy wpis w starej bazie mógł przesunąć bieg, który jest już w One, i zatrzymać rozliczenie w środku Bety |
| Para odłożona do czasu cudzej odpowiedzi nie dostawała swojego pytania | trening czeka bez końca |
| Dwie kopie jednej aktywności w starej bazie, z różnym dystansem | pytanie i rekord uznany za rozstrzygnięty naraz, rozliczenie niezgodne |
| Zmiana odpowiedzi działała tylko dla biegów, które są w dzienniku | ekran obiecywał więcej, niż robił |
| Powrót i ponowne wczytanie zmieniały wynik zakończonej akcji | zmieniona historia |
| Podobny trening w dzienniku One kończył się odmową bez wyjścia, przy przywracaniu też | drugi trening dnia nie do zapisania |
| `biegamy-one przejscie … powrot` gubiło opcje polecenia | polecenie robiło co innego niż prosił operator |
| Wskazówkę trenera dodaną w One nadpisywało następne wczytanie | znikają słowa trenera |
| Tygodnia z dwoma równymi treningami jednego dnia nie dało się skopiować | trener osoby biegającej dwa razy dziennie wpisuje plan od nowa |

Trzy rzeczy zostawiam świadomie:

- **Stara aplikacja ma K2 u siebie.** Jej reguła z 8 grudnia łączy ręczny wpis z rana z równym biegiem z zegarka wieczorem. Produkcji nie ruszałem. Poprawka to osobne zadanie do decyzji Filipa.
- **Trening policzony w starej bazie podwójnie jeszcze przed One** jest w raporcie, a nie w pliku. To decyzja człowieka.
- **Dwa zadane biegi jednego dnia** nie zaliczają się same, bo wspólna reguła (`domknij-plan`) nie zgaduje, który bieg był którym. Tak samo działa stara aplikacja. Brakuje przycisku, którym zawodnik wskaże plan przy wpisie z zegarka i z ręki.

## 5. Licznik a zamknięta akcja

- Plik można uruchomić dowolnie wiele razy i w dowolnej kolejności z zegarkiem. Wynik jest ten sam.
- Dzień po końcu akcji to ostatnia chwila na zmiany. Potem wynik jest historią i nie zmienia go licznik, powrót, poprawka w One ani wczytanie.
- Gdy trening należy też do akcji już zakończonej, licznik go nie dopisuje. Zostaje w raporcie dla dyrektora.
- Plik pomija osobę i dni, w których stara baza dostała nowy trening już po eksporcie. Mówi, ile wierszy pominął.

## 6. Zmiany w cudzych plikach, do przyjęcia albo odrzucenia

| Plik | Zmiana | Czyj |
|---|---|---|
| `one/heritage/wspolny.mjs` | opis migawki akcji: zawsze „Stan z” i dzień | Astra Cloud |
| `one/bramka-fit.mjs` | wspólna zasada, odmowa 409 z listą własnych podobnych wpisów, zapis `osobny`, także w `reczny` z RA3-tydzien | lokalna Astra |
| `one/panel.mjs`, `one/widok.mjs`, `one/widok-fit.mjs` | pytanie „Masz już podobny trening”, informacja o czekającym pytaniu na ekranie tygodnia | lokalna Astra |
| `one/serwer.mjs` | podobne wpisy w odmowie | lokalna Astra |
| `one/terminy.mjs` | kopia tygodnia przyjmuje dwa równe treningi jednego dnia i rozróżnia treningi po minutach | lokalna Astra |
| `one/styl.css` | opis trenera w tygodniu tak, jak go napisał, a nie wersalikami | lokalna Astra |
| `one/terminy.test.mjs` | dopisane dwa warunki w próbie kopii dwóch czasów. Żaden dawny warunek się nie zmienił | lokalna Astra |
| `one/mutacje-ix.mjs` | trzy wzorce. Dwa z nich nie pasowały już do kodu `827e8972`, więc zestaw stawał w połowie | lokalna Astra |

## 7. Gdzie szukałbym błędów

1. **Trzy i więcej podobnych zapisów jednego dnia.** Grupowanie w jedno pytanie, najlepszy przydział, bliźniacze biegi (`migracja/biegi.mjs`, kroki 2 i 3).
2. **Zmiana odpowiedzi po uruchomieniu licznika**, po powrocie i po następnym wczytaniu, w obie strony.
3. **Bieg z planu.** FIT połączony z planem, o którego obecności decyduje przypisanie, obok podobnego wpisu.
4. **Zawody wielodniowe i zegarek zapomniany włączony**, który obejmuje dwa treningi.
5. **Granica zakończonej akcji**: ostatni dzień, dzień po końcu, dwie akcje naraz, z których jedna jest już zamknięta.
6. **Odpowiedź wysłana z dwóch telefonów** i ze starego ekranu.
7. **Cudze dane w odmowie 409.** Lista podobnych wpisów ma pokazywać wyłącznie własny dziennik.
8. **Tydzień trenera**: zmiana trenera w trakcie tygodnia, cofnięta zgoda, opis ze znacznikami HTML, powrót do starej aplikacji z treningami bez biegu.

## 8. Co jest warunkiem PASS

- Twoje rekonstrukcje K1, K2, K3 i H1 przechodzą bez zmian w Twoich plikach.
- Żaden prawdziwy bieg nie znika i żaden nie liczy się dwa razy. Wyjątkiem jest trening, który czeka na odpowiedź: musi być policzony raz i widoczny w raporcie.
- Suma zakończonej akcji nie zmienia się żadną drogą.
- Nikt poza zawodnikiem nie odpowiada na pytania i nie widzi jego wpisów w odmowie.

## 9. Czego to nie dowodzi

Prawdziwych danych, prawdziwego zegarka i intervals.icu, Windows, telefonu. Zachowania starej aplikacji innego niż w jej kodzie z repozytorium.
