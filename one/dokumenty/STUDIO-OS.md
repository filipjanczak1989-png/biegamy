# BiegaMy Studio OS

System do prowadzenia obiektu sportowego. Rozszerza istniejące studio w One, nie zastępuje go. Dokument jest dla właściciela projektu i dla agentów pracujących równolegle.

Stan: **kod do niezależnego odbioru**. To nie jest deklaracja gotowości komercyjnej. Dane w próbach są zmyślone, nie ma płatności, sprzedaży ani subskrypcji.

## Kto za co odpowiada

| Warstwa | Prowadzi | Studio OS z tego korzysta |
|---|---|---|
| Genesis | konta, organizacje, role, zaproszenia, zgody | nikogo nie dodaje i nie usuwa, tylko nadaje funkcję osobie, która ma już rolę |
| One | dziennik wizyt: zapisy, kolejki, obecności, wejścia pojedyncze | jedyne miejsce, w którym powstaje obecność na zajęciach |
| Heritage | społeczność, odznaki, pojedynki, wyzwania sportowe | nic nie dopisuje; wyzwania studia liczą wyłącznie wejścia |
| World | świat wirtualny i jego wyniki | przyjmuje metry zajęć przez kontrakt, bez kilometrów sportowych |
| Astra lokalna | sterowniki sprzętu | rozmawia ze studiem przez [kontrakt urządzeń](KONTRAKT-URZADZEN.md) |

Kod jest w `one/studio/`, ekrany w `one/studio/ekran/`, tabele `studio_*` w bazie klubu.

## Role

| Rola w Genesis | Funkcja w studiu | Co widzi |
|---|---|---|
| właściciel | właściciel | wszystko w swojej organizacji, bez danych sportowych klientów |
| pracownik | menedżer, recepcja, technik | tylko przypisane lokalizacje; technik nie widzi klientów |
| trener | trener | kalendarz i uczestnicy zajęć, które prowadzi |
| administrator | administrator | stanowiska, wyposażenie, zespół i marka |
| zawodnik | klient | swoje zapisy, karnety, kod wejścia i całą swoją kartotekę |
| operator | operator platformy | organizacje, zużycie i pakiety, bez nazwisk |

O dostępie rozstrzyga serwer przy każdym poleceniu. Menu tylko ukrywa to, czego i tak nie wolno.

## Etapy

### 1. Obiekt
Lokalizacje z godzinami otwarcia, sale, stanowiska, funkcje personelu, grafik zmian, kartoteki klientów, spis wyposażenia, zgłoszenia awarii i przeglądy. Klient widzi wszystko, co obsługa o nim wpisze. Awaria, która wyłącza stanowisko, powiadamia osoby z rezerwacją.

### 2. Rezerwacje i karnety
Kalendarz zajęć grupowych i indywidualnych, rezerwacje stanowisk co kwadrans, limity, kolejka z automatycznym awansem, odwołanie z powodem. Karnety na czas, na wejścia i pakiety treningów, z zawieszeniem. Wejście kodem QR: jednorazowym, ważnym 90 sekund. Karnet zużywa się przez obecność, nie przez zapis.

### 3. Centrum właściciela
Pulpit, raport miesięczny, wypełnienie zajęć, wykorzystanie stanowisk, retencja z miesiąca na miesiąc, kończące się karnety, eksport CSV. Miesiąc, który trwa, nie dostaje wyniku retencji, a przyszłe terminy nie zaniżają wypełnienia. Przychody, koszty i prognozy istnieją **tylko** w ekranie „Modele abonamentów”, który porównuje cztery modele i jest zawsze podpisany jako dane syntetyczne.

### 4. Inteligentne studio
Dziewięć ról urządzeń w jednym kontrakcie, stan wszystkich stanowisk na jednym ekranie, przypisanie treningu i „stop”. Pod adresem `/stanowisko` działa gotowa strona urządzenia: ekran na ścianę, tablet przy maszynie, kiosk i głos prowadzącego. To także wzór dla adapterów.

### 5. Zajęcia na żywo
Biblioteka dziesięciu scenariuszy i własne scenariusze, odliczanie w sali, zdalnie albo w obu miejscach, prowadzi trener albo Wiesław słowami ze scenariusza. Uczestnik na ekranie jest numerem albo pseudonimem, który sam wybrał. Podsumowanie powstaje z potwierdzonych kroków i czasu z zegara. Wyzwania studia i liga między studiami; w lidze wynik poniżej pięciu osób się nie pokazuje.

### 6. Produkt dla innych firm
Marka, logo, własna oferta, zasady obiektu, lista pierwszego uruchomienia z gotowymi zestawami, pakiety funkcji przydzielane przez operatora. Logo jest składane od nowa z samych pikseli, bez metadanych.

**White label.** Jedna instalacja obsługuje wiele organizacji. Każda tabela ma kolumnę `org`, a polecenie dostaje organizację z sesji, nigdy z treści żądania. Funkcje są dwiema bramkami: pakiet One (limity, moduł „marka”) i pakiet Studio OS (funkcje). Zawężenie pakietu ukrywa funkcje od razu i niczego nie kasuje. Własna domena, własny nadawca wiadomości i osobna baza na klienta nie są zrobione.

### 7. Innowacje
Każda odpowiada na jedno pytanie z pracy studia. Reguły są jawne, żadna nie używa modelu AI.

| Funkcja | Pytanie | Granica |
|---|---|---|
| Plan na stanowisku | „Mam dziś interwały. Gdzie je zrobię?” | zawodnik sam ustawia swój plan na maszynie; studio widzi tylko, że trenuje |
| Spokojna pora | „Kiedy nie będzie tłoku?” | dopiero po dziesięciu dniach z wizytami, bez liczby osób |
| Plan B | „Odwołali zajęcia. Co zamiast?” | tylko terminy z wolnym miejscem |
| Opiekun powrotu | „Kogo dawno nie było?” | liczy przerwę do zwykłego rytmu tej osoby; klient może to wyłączyć; system nic nie wysyła |
| Serwis z użycia | „Która bieżnia potrzebuje przeglądu?” | godziny z rezerwacji i treningów, nie z czujników |
| Powtórka zajęć | „Czy zrobię to samo później?” | cień grupy od pięciu osób, inaczej same kroki |
| Ktoś na start | „Idę pierwszy raz i nikogo nie znam” | wita tylko osoba, która sama się zgłosiła |

## Inteligentna siłownia (druga część)

Moduł `studio-os-silownia`. **Działa wyłącznie w laboratorium**: poza nim serwer odpowiada 503, dopóki polityka prywatności nie opisze nowych danych. Pieniądze są symulacją i ekran mówi to przy każdej kwocie. System niczym nie steruje: ani maszyną, ani drzwiami, ani wentylacją.

| Część | Plik | Co robi |
|---|---|---|
| Oferta i rozrachunki | `kasa.mjs` | karnety na czas, godziny, wejścia, rodzinne, firmowe, odnawialne; bony, kody, wypowiedzenie, zmiana, rozliczenie; należność, wpłata, zwrot i korekta w dopisywanej księdze |
| Recepcja | `bramka.mjs` | karta, opaska, NFC i kod kreskowy przez czytnik piszący jak klawiatura; limit osób, wyjścia, goście, lista awaryjna i dopisanie wejść po awarii |
| Rezerwacje | `terminarz.mjs` | przeniesienie, zastępstwo, blokady serwisowe, czekanie na stanowisko, zwolnienie po spóźnieniu |
| Mapa i stanowisko | `hala.mjs` | plan sali z siatką co pół metra, sześć stanów (kolor, ikona, słowo), przeniesienie treningu, wynik do dziennika po decyzji klienta |
| Urządzenia | `kontrakt.mjs`, `dekodery.mjs`, `symulator.mjs` | raport adaptera, pomiary, czujniki; ramki Bluetooth FTMS i Heart Rate |
| Serwis | `utrzymanie.mjs` | karta maszyny, przebieg, koszty, prognoza przeglądu, przydział technika, dopuszczenie przez drugą osobę, naklejka QR |
| Relacje | `relacje.mjs` | zapytania, próby, lejek, pierwsze 30 dni, ankiety, polecenia, opiekun, podpowiedzi kontaktu. Nic nie wysyła samo |
| Arena | `arena.mjs` | wspólny cel, drużyny, sztafeta, interwały; liczy się udział we własnym celu; symulacja i pomiar mają znacznik |
| Analizy | `analiza.mjs` | finanse, klienci, obiekt, zespół; każda miara ma opis liczenia, prognoza stoi osobno od wpłat |
| Witryna i dokumenty | `witryna.mjs` | dane kontaktowe, zdjęcia, regulaminy z wersjami, wydarzenia; własna domena tylko jako zapis |
| Business Cloud | `chmura.mjs`, `siec.mjs` | pakiety, zużycie, zgłoszenia, dostęp wsparcia za zgodą, sieci klubów |
| Wdrożenie | `wdrozenie.mjs` | kreator, import osób z adresem `@example.test`, próba wejścia, rezerwacji i stanowiska, lista gotowości |
| Wiesław | `asystent.mjs`, `wieslaw.mjs` | fakty dla jednego silnika Wiesława, bez nazwisk klientów; miejsca, godziny pracy i słowa na ekranach |
| Trening siłowy | `sila.mjs`, `ruch.mjs` | serie, RPE i RIR, progresja, rekordy, zamienniki, obwody, superserie, plany osób i grup |
| Smart Mirror | `lustro.mjs`, `ekran/lustro.mjs` | przebieg sesji od wyboru do podsumowania, ten sam na lustrze, tablecie i telefonie |
| Kreator klubu | `kreator.mjs` | nowy klub w jednym kroku z podglądem, cztery warianty, raport wykorzystania |

**Metry z symulatora** nigdy nie trafiają do dziennika sportowego. Liczą się tylko do przebiegu maszyny, żeby było widać działanie serwisu.

**Role.** Dochodzą `kierownik` i `ksiegowosc` (pracownik w Genesis) oraz `instruktor` (trener w Genesis). Kierownik działa w swoich lokalizacjach. Księgowość widzi kwoty bez kartotek.

Wiesław, siła i lustro mają osobny opis: [STUDIO-OS-WIESLAW.md](STUDIO-OS-WIESLAW.md).

**Zobacz całość:** `node one/zywe/start.mjs --flagship`, opis w `zywe/ZYWE-STUDIO.md`.

### Skala

Prawdziwy serwer, polecenia przez HTTP, 4 rdzenie, ten sam komputer przed i po. „Przed” to wydanie `81eba4d8`. Każdy klient ma karnet, 40 wejść i 8 zajęć w historii. Wszystkie liczby: `hosting/POMIAR-STUDIA.json`.

| Klubów × klientów | 5 × 1000 przed | 5 × 1000 po | 20 × 1000 przed | 20 × 1000 po | 100 × 1000 po |
|---|---|---|---|---|---|
| **60 osób zapisuje się naraz na 20 miejsc** | 1,9 s | **113 ms** | 8,2 s | **153 ms** | 146 ms |
| – mediana / 95% / 99% | 1820 / 1873 / 1895 ms | 80 / 141 / 145 ms | 7705 / 8579 / 8587 ms | 124 / 195 / 199 ms | 113 / 170 / 189 ms |
| – zapisów na sekundę | 32 | 531 | 7 | 393 | 411 |
| – procesor na jeden zapis | 30,4 ms | 1,9 ms | 137,4 ms | 3,7 ms | 2,4 ms |
| Sąsiedni klub w tym szczycie, mediana / 95% | 31 / 1764 ms | 25 / 62 ms | 375 / 7560 ms | 21 / 65 ms | 19 / 61 ms |
| Wieczór: 5 klubów, 60 zapisów naraz | 5,1 s | 75 ms | 27,5 s | 85 ms | 99 ms |
| Zmiana stanowiska, mediana | 827 ms | 58 ms | 3677 ms | 89 ms | 569 ms |
| Zmiana roli, mediana | 891 ms | 77 ms | 2728 ms | 103 ms | 277 ms |
| Pulpit / raport / analiza klientów, mediana | 218 / 201 / 296 ms | 196 / 173 / 164 ms | 387 / 278 / 369 ms | 234 / 176 / 170 ms | 237 / 183 / 143 ms |
| Start / start po zerwaniu | 1,8 / 1,6 s | 2,0 / 1,5 s | 5,7 / 9,4 s | 6,5 / 5,1 s | 31,6 / 25,2 s |
| Pamięć | 552 MB | 478 MB | 814 MB | 699 MB | 3 435 MB |
| Bazy na dysku | 72 MB | 66 MB | 285 MB | 261 MB | 1 317 MB |

Dla 100 klubów przed zmianą szczyt trwał 47 s, a zmiana stanowiska 40 s (wcześniejszy pomiar tego samego skryptu). Jeden klub ze 100 klientami: 147 ms, 409 zapisów na sekundę, start 0,45 s, 208 MB.

Na każdym poziomie zapisało się dokładnie 20 osób z 60, błędów serwera było 0, obcy klub nie dostał żadnej danej (5 prób), a po zabiciu procesu wejścia i zapisy były te same.

**Co było wąskim gardłem.** Trzy czwarte czasu zajmowało zapisywanie od nowa całego dziennika wizyt wszystkich klubów przy każdym kliknięciu. Teraz dziennik dopisuje wiersz w tej samej transakcji. Drugie gardło: każda zmiana roli albo stanowiska przeliczała ludzi z całego serwera. Teraz przelicza tylko klub, którego dotyczy.

**Wniosek.**
- **20 klubów po 1000 klientów działa płynnie** na komputerze pomiarowym. Szczyt zapisów trwa 0,15 s, a sąsiednie kluby prawie go nie czują.
- **100 tysięcy klientów: codzienna praca jest szybka, ale produkt nie jest na to gotowy.** Serwer potrzebuje 3,4 GB pamięci (wcześniej 1,8 GB) i wstaje pół minuty.
- Start 5 i 20 klubów jest o ułamek sekundy dłuższy niż wcześniej, bo dziennik czyta się wierszami.

**Powrót do starszego wydania.** Baza ma nowy numer budowy (3). Wydanie `81eba4d8` jej nie otworzy i powie to wprost, więc powrót wymaga kopii sprzed aktualizacji.

Czego pomiar nie obejmuje: Internetu, telefonów, zdjęć, lat historii ani serwera za 20 zł. Historia trafiła do bazy z zewnątrz, a mierzone polecenia szły zwykłą drogą.

## Integracja dla innych agentów

- Polecenia: `POST /v1 {typ:'studioOs', q:{typ:<polecenie>, …}, sesja, rewizja}`. Lista poleceń z rolami i wymaganą funkcją stoi w obiektach `polecenia` w plikach `one/studio/*.mjs`. Odmowa ma pole `opis` z gotowym zdaniem.
- Zapis klienta na zajęcia idzie dawnymi poleceniami One: `zapiszMnie`, `wypiszMnie`, `czekaj`, `nieCzekaj`.
- Port `obiekt(sesja)` w `platforma.mjs` jest jedyną drogą Studio OS do grafiku i wizyt.
- Ekrany: `studioOs(panel,{operator})` w `studio/ekran/widok.mjs`, wczytywane po kliknięciu.

### Styki z innymi

| Plik | Co zmieniono | Dla kogo |
|---|---|---|
| `platforma.mjs` | przydział z `bezObslugi` nie prowadzi recepcji; port obiektu; wizyta może wskazać karnet (`karnet` we wpisie); klient może chodzić do kilku lokalizacji; wspólna droga zmian grafiku `zmienGrafik`; `kontekst` podaje `studio:true` | One |
| `genesis/most-one.mjs` | struktura obiektu i dostęp do lokalizacji ze Studio OS, gdy organizacja ją prowadzi; technik i księgowość dostają `bezObslugi`, a rola w Genesis się nie zmienia | Genesis |
| `convergence/tozsamosc.mjs` | pomiar z urządzenia sprawdza jedną organizację zamiast spisu wszystkich kont | Genesis |
| `dane.mjs` | największy pakiet mieści 5000 klientów i 500 urządzeń | One |
| `convergence/tozsamosc.mjs`, `convergence/pakiety.mjs` | podłączenie portu; pakiet zmieniony przez operatora przeżywa restart. Wcześniej wracał do startowego | Genesis |
| `klub.mjs`, `serwer.mjs` | jedna usługa, jedno polecenie, wejście dla urządzeń, pliki ekranów | One |
| `panel.mjs` | przyciski wejścia: „Studio OS”, „Moje studio”, „Zajęcia w studiu”, „Studio OS · pakiety funkcji” | One |
| `widok.mjs` | „Moje wizyty” uznają karnet studia obok pojedynczych wejść | One |
| `convergence/mapa-danych.mjs`, `convergence/izolacja-rejestr.json` | tabele `studio_*` w kopii danych, usuwaniu konta i próbie izolacji | odbiór |
| `convergence-zdrowie.test.mjs` | decyzja: `studioOs` i `urzadzenie` nie niosą danych o zdrowiu, bo nie mają pola na tętno, odczucia, żywienie ani ból | odbiór |
| `mutacje.mjs`, `mutacje-ix.mjs`, `convergence/mutacje.mjs` | dziewięć wzorców dopasowanych do nowej treści `platforma.mjs`, sens bez zmian | odbiór |
| `convergence/proby.mjs`, `convergence/kandydat.mjs` | nowa próba Chromium `studio-os`, więc prób jest 32 | odbiór |

Istniejące zapisy dziennika wizyt czytają się bez zmian. Wpis z polem `karnet` rozumie dopiero ten kod, więc powrót do starszej wersji po użyciu karnetów wymaga kopii bazy sprzed ich wydania.

## Sprawdzenie

Odbiór końcowy: pełny zestaw testów One, wszystkie próby Chromium i 60 zabezpieczeń. Nie przechodzą trzy testy drugiej lokalizacji kopii. Tak samo nie przechodziły na `11ab4418`, przed zmianami Studio OS.

- Testy: `node --test one/studio-os-*.test.mjs` (Node 24, `TZ=Europe/Warsaw`).
- Obieg w Chromium: `node one/convergence/proby.mjs studio-os`. Jeden dzień studia z dwoma miesiącami historii: właścicielka, recepcja, trener, technik, klienci na telefonach, operator i cztery urządzenia naraz, potem pierwszy dzień pustego studia.
- Siłownia w Chromium: `node one/convergence/proby.mjs silownia lustro flagship`.
- Skala: `node one/hosting/pomiar-studia.mjs 1x100 1x2000 5x1000 20x1000`.
- Mutacje: `node one/studio/mutacje.mjs` psuje po kolei 60 zabezpieczeń i sprawdza, że testy to widzą. Zapisuje w plikach, więc uruchamiaj w osobnej kopii kodu.
- Kod QR: 202 losowe kody odczytane dwoma niezależnymi czytnikami (ZXing 202 z 202, OpenCV 200 z 202).

| Etapy | Zmiana |
|---|---|
| 1–7, serwer | `644b8137d7750791790067a242cf06ed1451d4f0` |
| siłownia, kontrakty i audyt | `a94b8dab6fb6305d43f2b1456cae0a871fdce6b1` |
| siłownia, serwer | `e40e3e792993c68ad610279e9f64387a275b294b` |
| siłownia, ekrany, symulator, QR, Wiesław | `1b82ca32dade6026e51e5960fe605ba1c1481253` |
| siłownia, Flagship, pomiar skali, gotowość handlowa | `a8168a7fdc483100a48bd680a901c6a3989f3b99` |
| siłownia, technik i księgowość poza dawną recepcją, odbiór końcowy | ostatnia zmiana na `codex/studio-os-intelligent-gym` |
| 1–7, ekrany, próba Chromium, dokumentacja | zmiana, która dodaje ten plik: `git log --diff-filter=A --format=%H -- one/dokumenty/STUDIO-OS.md` |

Etapy mają wspólne tabele i wspólny port, więc serwer wszedł jedną zmianą. Osobno dla każdego etapu są testy: `obiekt`, `karnety`, `centrum`, `urzadzenia`, `zywe`, `produkt`, `innowacje`, a odmowy między lokalizacjami i stanowiskami zbiera `granice`.

## Ograniczenia

- Panel nie używa kamery, bo zasady bezpieczeństwa One ją blokują. Kod QR czyta skaner USB albo Bluetooth, który działa jak klawiatura, albo wpisuje się osiem cyfr.
- Nie ma powiadomień push, maili ani SMS. Wiadomości studia są w aplikacji.
- Głos Wiesława na urządzeniu wymaga polskiego głosu w systemie urządzenia. Bez niego zostają napisy.
- Żadne prawdziwe urządzenie nie było podłączone. Sprawdzona jest strona `/stanowisko` i sam kontrakt.
- „Zajęte” i godziny pracy maszyn wynikają z rezerwacji, treningów i zgłoszeń urządzeń, nie z pomiaru.
- Metry z World i maszyn przyjmujemy tak, jak podało urządzenie. Dlatego zostają przy zajęciach.
- Pierwsza część nie zna pieniędzy. Druga prowadzi rozrachunki próbne, nie wystawia faktur i nie łączy się z KSeF.
- Skalę zmierzono na jednym komputerze, bez Internetu i telefonów. Wyniki i granice są w „Skala”.
- Organizacja mieści mniej niż 250 bieżących wpisów grafiku. Flagship z 22 cyklami planuje dziesięć tygodni.
- Kiosk i ekran działają tylko z siecią. Bez niej pokazują ostatni stan i czekają.
- Uwaga w kartotece jest zwykłym tekstem. Ekran prosi, żeby nie wpisywać zdrowia, i klient widzi wpis, ale system treści nie ocenia.
- Regulamin i polityka prywatności nie opisują jeszcze kartotek i rejestru wejść studia. To decyzja właściciela przed użyciem prawdziwych danych.
