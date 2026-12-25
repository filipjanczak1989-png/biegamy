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
Biblioteka dziesięciu scenariuszy i własne scenariusze, odliczanie w sali, zdalnie albo w obu miejscach, prowadzi trener albo Czesław słowami ze scenariusza. Uczestnik na ekranie jest numerem albo pseudonimem, który sam wybrał. Podsumowanie powstaje z potwierdzonych kroków i czasu z zegara. Wyzwania studia i liga między studiami; w lidze wynik poniżej pięciu osób się nie pokazuje.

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
| Czesław | `asystent.mjs` | fakty dla jednego silnika Czesława, bez nazwisk klientów |

**Metry z symulatora** nigdy nie trafiają do dziennika sportowego. Liczą się tylko do przebiegu maszyny, żeby było widać działanie serwisu.

**Role.** Dochodzą `kierownik` i `ksiegowosc` (pracownik w Genesis) oraz `instruktor` (trener w Genesis). Kierownik działa w swoich lokalizacjach. Księgowość widzi kwoty bez kartotek.

**Zobacz całość:** `node one/zywe/start.mjs --flagship`, opis w `zywe/ZYWE-STUDIO.md`.

### Skala

Prawdziwy serwer, polecenia przez HTTP, 4 rdzenie. Każdy klient ma karnet, 40 wejść i 8 zajęć w historii. Wyniki: `hosting/POMIAR-STUDIA.json`.

| Klubów × klientów | 1 × 100 | 1 × 2 000 | 5 × 1 000 | 20 × 1 000 | 100 × 1 000 |
|---|---|---|---|---|---|
| Wejście jednej osoby | 4 ms | 14 ms | 8 ms | 9 ms | 14 ms |
| 40 osób wchodzi naraz, wszystkie obsłużone | 20 osób, 54 ms | 475 ms | 243 ms | 295 ms | 390 ms |
| Karta klienta | 3 ms | 16 ms | 9 ms | 17 ms | 98 ms |
| Lista klientów | 11 ms | 192 ms | 107 ms | 111 ms | 241 ms |
| Pulpit właściciela | 22 ms | 561 ms | 261 ms | 298 ms | 363 ms |
| Analiza klientów | 31 ms | 657 ms | 302 ms | 338 ms | 481 ms |
| Pomiar z maszyny, 60 maszyn naraz, 95% | 46 ms | 43 ms | 45 ms | 49 ms | 55 ms |
| **60 osób zapisuje się naraz na 20 miejsc** | **164 ms** | **920 ms** | **2,0 s** | **8,7 s** | **47 s** |
| **Zmiana stanowiska, czekają wszyscy** | **29 ms** | **616 ms** | **655 ms** | **3,2 s** | **40 s** |
| Start serwera | 407 ms | 1,1 s | 1,5 s | 6,2 s | 102 s |
| Pamięć | 211 MB | 591 MB | 468 MB | 709 MB | 1 758 MB |
| Bazy na dysku | 3 MB | 30 MB | 72 MB | 285 MB | 1 438 MB |

Na każdym poziomie zapisało się dokładnie 20 osób z 60, obcy klub nie dostał żadnej danej (5 prób), a po zabiciu procesu wejścia i zapisy były te same.

**Wniosek.**
- Do **5 klubów po 1000 klientów** na jednym serwerze praca jest płynna, a najgorszy szczyt zapisów trwa 2 sekundy.
- Przy **20 klubach** recepcja, raporty i maszyny działają bez zmian, ale szczyt zapisów trwa 9 sekund. Nie dopuszczać bez zadania 1 z `hosting/WIELE-ORGANIZACJI.md`.
- **100 tysięcy klientów: dane się mieszczą, produkt nie jest gotowy.** Szczyt zapisów trwa 47 sekund, zmiana stanowiska zatrzymuje wszystkich na 40, a start serwera trwa prawie dwie minuty.
- Obie granice leżą w części wspólnej One i Genesis (dziennik wizyt pisany w całości, przeliczanie ludzi z całego serwera), nie w tabelach Studio OS.

Czego pomiar nie obejmuje: Internetu, telefonów, zdjęć, lat historii, wielu klubów w szczycie naraz ani serwera za 20 zł. Historia trafiła do bazy z zewnątrz, a mierzone polecenia szły zwykłą drogą.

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
- Siłownia w Chromium: `node one/convergence/proby.mjs silownia flagship`.
- Skala: `node one/hosting/pomiar-studia.mjs 1x100 1x2000 5x1000 20x1000`.
- Mutacje: `node one/studio/mutacje.mjs` psuje po kolei 60 zabezpieczeń i sprawdza, że testy to widzą. Zapisuje w plikach, więc uruchamiaj w osobnej kopii kodu.
- Kod QR: 202 losowe kody odczytane dwoma niezależnymi czytnikami (ZXing 202 z 202, OpenCV 200 z 202).

| Etapy | Zmiana |
|---|---|
| 1–7, serwer | `644b8137d7750791790067a242cf06ed1451d4f0` |
| siłownia, kontrakty i audyt | `a94b8dab6fb6305d43f2b1456cae0a871fdce6b1` |
| siłownia, serwer | `e40e3e792993c68ad610279e9f64387a275b294b` |
| siłownia, ekrany, symulator, QR, Czesław | `1b82ca32dade6026e51e5960fe605ba1c1481253` |
| siłownia, Flagship, pomiar skali, gotowość handlowa | `a8168a7fdc483100a48bd680a901c6a3989f3b99` |
| siłownia, technik i księgowość poza dawną recepcją, odbiór końcowy | ostatnia zmiana na `codex/studio-os-intelligent-gym` |
| 1–7, ekrany, próba Chromium, dokumentacja | zmiana, która dodaje ten plik: `git log --diff-filter=A --format=%H -- one/dokumenty/STUDIO-OS.md` |

Etapy mają wspólne tabele i wspólny port, więc serwer wszedł jedną zmianą. Osobno dla każdego etapu są testy: `obiekt`, `karnety`, `centrum`, `urzadzenia`, `zywe`, `produkt`, `innowacje`, a odmowy między lokalizacjami i stanowiskami zbiera `granice`.

## Ograniczenia

- Panel nie używa kamery, bo zasady bezpieczeństwa One ją blokują. Kod QR czyta skaner USB albo Bluetooth, który działa jak klawiatura, albo wpisuje się osiem cyfr.
- Nie ma powiadomień push, maili ani SMS. Wiadomości studia są w aplikacji.
- Głos Czesława na urządzeniu wymaga polskiego głosu w systemie urządzenia. Bez niego zostają napisy.
- Żadne prawdziwe urządzenie nie było podłączone. Sprawdzona jest strona `/stanowisko` i sam kontrakt.
- „Zajęte” i godziny pracy maszyn wynikają z rezerwacji, treningów i zgłoszeń urządzeń, nie z pomiaru.
- Metry z World i maszyn przyjmujemy tak, jak podało urządzenie. Dlatego zostają przy zajęciach.
- Pierwsza część nie zna pieniędzy. Druga prowadzi rozrachunki próbne, nie wystawia faktur i nie łączy się z KSeF.
- Skalę zmierzono na jednym komputerze, bez Internetu i telefonów. Wyniki i granice są w „Skala”.
- Organizacja mieści mniej niż 250 bieżących wpisów grafiku. Flagship z 22 cyklami planuje dziesięć tygodni.
- Kiosk i ekran działają tylko z siecią. Bez niej pokazują ostatni stan i czekają.
- Uwaga w kartotece jest zwykłym tekstem. Ekran prosi, żeby nie wpisywać zdrowia, i klient widzi wpis, ale system treści nie ocenia.
- Regulamin i polityka prywatności nie opisują jeszcze kartotek i rejestru wejść studia. To decyzja właściciela przed użyciem prawdziwych danych.
