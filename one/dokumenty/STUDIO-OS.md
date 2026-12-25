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

## Integracja dla innych agentów

- Polecenia: `POST /v1 {typ:'studioOs', q:{typ:<polecenie>, …}, sesja, rewizja}`. Lista poleceń z rolami i wymaganą funkcją stoi w obiektach `polecenia` w plikach `one/studio/*.mjs`. Odmowa ma pole `opis` z gotowym zdaniem.
- Zapis klienta na zajęcia idzie dawnymi poleceniami One: `zapiszMnie`, `wypiszMnie`, `czekaj`, `nieCzekaj`.
- Port `obiekt(sesja)` w `platforma.mjs` jest jedyną drogą Studio OS do grafiku i wizyt.
- Ekrany: `studioOs(panel,{operator})` w `studio/ekran/widok.mjs`, wczytywane po kliknięciu.

### Styki z innymi

| Plik | Co zmieniono | Dla kogo |
|---|---|---|
| `platforma.mjs` | port obiektu; wizyta może wskazać karnet (`karnet` we wpisie); klient może chodzić do kilku lokalizacji; wspólna droga zmian grafiku `zmienGrafik`; `kontekst` podaje `studio:true` | One |
| `genesis/most-one.mjs` | struktura obiektu i dostęp do lokalizacji ze Studio OS, gdy organizacja ją prowadzi | Genesis |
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

- Testy: `node --test one/studio-os-*.test.mjs` (Node 24, `TZ=Europe/Warsaw`).
- Obieg w Chromium: `node one/convergence/proby.mjs studio-os`. Jeden dzień studia z dwoma miesiącami historii: właścicielka, recepcja, trener, technik, klienci na telefonach, operator i cztery urządzenia naraz, potem pierwszy dzień pustego studia.
- Mutacje: `node one/studio/mutacje.mjs` psuje po kolei 30 zabezpieczeń i sprawdza, że testy to widzą. Zapisuje w plikach, więc uruchamiaj w osobnej kopii kodu.
- Kod QR: 202 losowe kody odczytane dwoma niezależnymi czytnikami (ZXing 202 z 202, OpenCV 200 z 202).

| Etapy | Zmiana |
|---|---|
| 1–7, serwer | `644b8137d7750791790067a242cf06ed1451d4f0` |
| 1–7, ekrany, próba Chromium, dokumentacja | zmiana, która dodaje ten plik: `git log --diff-filter=A --format=%H -- one/dokumenty/STUDIO-OS.md` |

Etapy mają wspólne tabele i wspólny port, więc serwer wszedł jedną zmianą. Osobno dla każdego etapu są testy: `obiekt`, `karnety`, `centrum`, `urzadzenia`, `zywe`, `produkt`, `innowacje`, a odmowy między lokalizacjami i stanowiskami zbiera `granice`.

## Ograniczenia

- Panel nie używa kamery, bo zasady bezpieczeństwa One ją blokują. Kod QR czyta skaner USB albo Bluetooth, który działa jak klawiatura, albo wpisuje się osiem cyfr.
- Nie ma powiadomień push, maili ani SMS. Wiadomości studia są w aplikacji.
- Głos Czesława na urządzeniu wymaga polskiego głosu w systemie urządzenia. Bez niego zostają napisy.
- Żadne prawdziwe urządzenie nie było podłączone. Sprawdzona jest strona `/stanowisko` i sam kontrakt.
- „Zajęte” i godziny pracy maszyn wynikają z rezerwacji, treningów i zgłoszeń urządzeń, nie z pomiaru.
- Metry z World i maszyn przyjmujemy tak, jak podało urządzenie. Dlatego zostają przy zajęciach.
- Cena w ofercie jest opisem. System nie nalicza, nie fakturuje i nie zna podatków.
- Obciążenie zmierzono dla wielu organizacji i zapisów na zajęcia (`hosting/WIELE-ORGANIZACJI.md`). Ekranów i urządzeń pod obciążeniem nie mierzono: próby obejmują dwanaście osób i dwa studia, na jednym procesie i jednej bazie SQLite.
- Kiosk i ekran działają tylko z siecią. Bez niej pokazują ostatni stan i czekają.
- Uwaga w kartotece jest zwykłym tekstem. Ekran prosi, żeby nie wpisywać zdrowia, i klient widzi wpis, ale system treści nie ocenia.
- Regulamin i polityka prywatności nie opisują jeszcze kartotek i rejestru wejść studia. To decyzja właściciela przed użyciem prawdziwych danych.
