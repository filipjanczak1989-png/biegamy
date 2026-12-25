# Kontrakt urządzeń Studio OS, wersja 1

Dla Astry lokalnej, World i każdego, kto podłącza sprzęt do studia. Jeden kształt dla Czesława, Smart Mirror, bieżni, rowerów, tabletów, kamer, World, ekranów i robotów. Źródłem prawdy jest `one/studio/kontrakt.mjs`, działającym wzorem `one/studio/ekran/stanowisko.mjs`.

Studio OS nie zawiera sterowników. Adapter zna swój sprzęt, a z One rozmawia tylko tak, jak niżej.

## Bezpieczeństwo ruchu

**`stop` z panelu nie jest wyłącznikiem awaryjnym.** Idzie przez sieć i może nie dojść. Maszyna i robot muszą mieć własny, fizyczny stop, a po utracie łączności same przejść w stan bezpieczny. Kontrakt celowo nie ma poleceń prędkości, nachylenia, oporu ani ruchu.

## Połączenie

1. Właściciel, menedżer albo administrator dodaje urządzenie w „Stanowiska” i klika „Sparuj”. Kod ma dziesięć cyfr, działa 5 minut i tylko raz.
2. Urządzenie wymienia kod na żeton. Żeton trzyma u siebie, serwer zna tylko jego skrót.
3. Urządzenie wysyła zdarzenia. Żądanie bez zdarzenia nie istnieje: stan odświeża `obecnosc`, najlepiej co 2–5 sekund.

```text
POST /v1  {"typ":"urzadzenie","q":{"wersja":1,"paruj":"0123456789"}}
       →  {"wersja":1,"zeton":"…64 znaki…","rola":"tablet","nazwa":"Tablet bieżni"}

POST /v1  {"typ":"urzadzenie","q":{"wersja":1,"zeton":"…","nr":1772380800000,"zdarzenie":"obecnosc","dane":{"stan":"gotowe"}}}
       →  {"wersja":1,"przyjeto":true,"stan":{…},"polecenia":[{"nr":7,"typ":"stop","dane":{},"wazneMs":9800}]}
```

- `nr` rośnie z każdym zdarzeniem, także po restarcie urządzenia (najprościej: czas w milisekundach, zawsze większy od poprzedniego). Zdarzenie z numerem, który już był, nie działa drugi raz (`przyjeto:false`), ale odpowiedź niesie aktualny stan.
- Cisza dłuższa niż 15 sekund oznacza w panelu „nie odpowiada”.
- Polecenie żyje 10 sekund. Po `wazneMs` nie wolno go wykonać. `stop` jest zawsze pierwszy.

| Odpowiedź | Znaczenie | Co robi urządzenie |
|---|---|---|
| 400 | nieznane pole albo zły typ | błąd adaptera, nie powtarza |
| 401 | żeton odwołany albo kod parowania wygasł | kasuje żeton, prosi o nowy kod |
| 403 | funkcja poza pakietem studia albo zdarzenie nie dla tej roli | pokazuje `opis`, pyta dalej |
| 404, 409 | trening, kod albo miejsce już nieaktualne | pokazuje `opis`, bierze nowy stan |
| 429 | za dużo prób parowania | czeka minutę |

## Role

| Rola | Urządzenie | Zdarzenia | Polecenia | Przy stanowisku |
|---|---|---|---|---|
| `recepcja` | Czesław w recepcji, kiosk | obecnosc, kod, wejscie, usterka | stop, powitaj | nie |
| `trener` | Czesław prowadzący | obecnosc | stop | nie |
| `lustro` | Smart Mirror | obecnosc, start, wykonanie, usterka | stop | tak |
| `cardio` | bieżnia albo rower | jak lustro | stop | tak |
| `tablet` | tablet przy maszynie | jak lustro | stop | tak |
| `kamera` | kamera albo Kinect | obecnosc, zajetosc | stop | tak |
| `world` | BiegaMy World | obecnosc, postep | stop | nie |
| `ekran` | ekran informacyjny | obecnosc | stop | nie |
| `robot` | robot | obecnosc | stop, gest | nie |
| `sila` | maszyna siłowa | jak cardio | stop | tak |
| `czytnik` | czytnik przy wejściu | obecnosc, raport, kod, identyfikator, wejscie, wyjscie, usterka | stop | nie |
| `czujnik` | czujnik w sali | obecnosc, raport, srodowisko | stop | nie |

„Inteligentna siłownia” (moduł `studio-os-silownia`, na razie tylko laboratorium) dodaje rolom przy stanowisku zdarzenie `raport`, maszynom także `pomiar`, lustru `cwiczenie`, a lustru, tabletowi i maszynie siłowej `sesja`, a recepcji `identyfikator` i `wyjscie`. Dawne adaptery działają bez zmian, wersja zostaje 1.

## Zdarzenia

| Zdarzenie | `dane` |
|---|---|
| `obecnosc` | `stan`: gotowe, zajete, blad, serwis; opcjonalnie `program` (wersja), `logo` (numer wersji logo, które urządzenie już ma) |
| `kod` | `kod`: `BMS1-########` ze skanera albo osiem cyfr. Odpowiedź ma `wynik` |
| `wejscie` | `odprawa` z wyniku kodu i jedno z: `zajecia`, `rezerwacja` albo nic (wejście na salę) |
| `start` | `trening` |
| `wykonanie` | `trening`, `krokow`, `sekundy`, opcjonalnie `metry`, `powtorzen` |
| `usterka` | `opis` |
| `zajetosc` | `zajete`: true albo false. Tylko tyle, bez obrazu i liczby osób |
| `postep` | `miejsce` uczestnika i `metry` od początku zajęć |
| `raport` | `adapter` (nazwa i wersja), `zdolnosci` (lista wielkości), `sygnal` 0–100, opcjonalnie `jednostki` i `blad` |
| `pomiar` | `wartosci`: suma i stan od początku treningu, najczęściej co sekundę |
| `srodowisko` | `wartosci` czujnika sali |
| `identyfikator`, `wyjscie` | `numer` z karty, opaski albo kodu, 6–64 znaki |
| `cwiczenie` | `powtorzen`, `pewnosc` 0–100, opcjonalnie `zakres`: pelny, niepelny, niepewny. Liczone na urządzeniu |
| `sesja` | `co` i pola kroku treningu siłowego: `gosc`, `wybierz` (`plan`), `gotowe`, `stoj`, `koniecSerii`, `zapisz` (`powt` albo `sekundy`, `kg`, `rir` albo `rpe`), `dalej`, `dluzej`, `pomin`, `pominCwiczenie`, `zamien` (`nazwa`), `pauza`, `wznow`, `zakoncz`, `potwierdz`. Wysyła je dotknięcie ekranu, nigdy samo urządzenie |

Jednostki pomiarów: `predkosc` km/h, `nachylenie` %, `dystans` m, `kadencja` 1/min, `moc` W, `ciezar` kg, `kalorie` kcal; bez jednostki `opor`, `kroki`, `powtorzenia`. Czujnik: `temperatura` °C, `wilgotnosc` %, `co2` ppm, `pm25` µg/m³, `energia` kWh, `oswietlenie` i `wentylacja` %, `osoby`, `szafki`. Inna jednostka w `raport` kończy się odmową, więc mile przelicza adapter.

**Suma, nie przyrost.** `dystans` rośnie od początku treningu. Po utracie sieci adapter wysyła ostatnią sumę i nic nie ginie ani nie liczy się dwa razy.

`wynik` kodu: `{odprawa, imie, zajecia:[{id,nazwa,godzina}], rezerwacje:[{id,stanowisko,od}], wolne, bylJuz}`. Kod jest jednorazowy i ważny 90 sekund.

## Stan

| Rola | `stan` |
|---|---|
| `ekran` | `marka`, `czas`, `zajecia` na dziś, `zywa` albo null |
| `trener` | `zywa`: `{id, stan, krok, nastepny, kwestia, osob}` albo null. Tylko gdy zajęcia prowadzi Wiesław |
| `world` | `zywa` z listą `uczestnicy:[{miejsce, kto, metry}]` albo null |
| `recepcja` | `marka` |
| `lustro`, `cardio`, `tablet` | `stanowisko`, `niedostepne`, `marka`, `trening` albo null |
| te same i `sila`, gdy trwa trening siłowy | dodatkowo `sila`: `etap`, `seria`, `serii`, `cwiczenie`, `cel`, `zostaloMs`, `licznik`; `silaMozliwa`, gdy stanowisko przyjmie gościa; `wieslaw`: `{jest, tekst, stan}`. Bez historii i rekordów |
| `kamera` | `stanowisko`, `niedostepne` |
| `robot` | pusty |

- `marka.logo` przychodzi tylko wtedy, gdy numer z `obecnosc.logo` jest inny. Bez pola urządzenie zachowuje to, co ma.
- `trening` ma `id`, `imie`, `nazwa`, `kroki:[{nazwa, sekundy, wysilek, wskazowka}]`, `stan` (czeka, trwa), `start` i `teraz`. Czas kroku liczy się z `teraz - start`, więc zegar urządzenia nie musi być dokładny.
- `kwestia` to gotowe zdanie ze scenariusza. Wiesław czyta je albo pokazuje jako napis. Niczego nie dodaje od siebie.

## Czego kontrakt nigdy nie przenosi

Obrazu, dźwięku, punktów ciała, tętna, numeru konta, nazwiska klienta. Nieznane pole odrzuca całe zdarzenie. Metry z maszyn i World zostają przy zajęciach: nie są kilometrami sportowymi, nie dają odznak i nie liczą się w akcji charytatywnej.

## Zmiany kontraktu

Zmiana, której stary adapter by nie zrozumiał, dostaje nowy numer `wersja`. Nieznana wersja kończy się odmową 409 z opisem. Nowe opcjonalne pole w `stan` nie zmienia wersji, więc adapter pomija pola, których nie zna.

## Do zrobienia po stronie Astry lokalnej

1. Adapter bieżni i roweru: `obecnosc`, `start`, `wykonanie` z metrami. Bez wysyłania ustawień do maszyny.
2. Smart Mirror: `trening.kroki` jako przewodnik, `wykonanie` z `powtorzen`.
3. Kinect i kamera: wyłącznie `zajetosc`, policzona na miejscu.
4. Czesław: `kod`, `powitaj` i `kwestia` własnym polskim głosem.
5. Bluetooth: ramki FTMS i Heart Rate czyta gotowy `studio/dekodery.mjs`. Połączenie, ponowienie i zgoda systemu są po stronie adaptera. Tętno zostaje na ekranie urządzenia.
6. Zgodność z konsolą maszyny: pięć minut biegu, różnica dystansu i prędkości zapisana w tym pliku. Dziś nie zrobiona dla żadnej maszyny.
