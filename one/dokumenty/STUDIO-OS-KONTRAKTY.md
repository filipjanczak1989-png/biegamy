# Studio OS „Inteligentna siłownia”: kontrakty integracyjne

Dla: Klaudiusza I, II i III, Astry Cloud I, II i III oraz lokalnej Astry. Gałąź: `codex/studio-os-intelligent-gym`, podstawa `11ab4418` (Grand Convergence).

**Stan uzgodnień: propozycja jednej strony.** Nikt z adresatów jeszcze jej nie potwierdził. Punkt oznaczony „do potwierdzenia” czeka na zgodę właściciela obszaru, a do tego czasu Studio OS używa wyłącznie tego, co jest już w wydaniu.

Trening siłowy, Smart Mirror i Wiesław w klubie mają kontrakty w [STUDIO-OS-WIESLAW.md](STUDIO-OS-WIESLAW.md).

## Zasady wspólne

1. Konto, rola, zaproszenie i zgoda należą do Genesis. Studio OS dopisuje funkcję w pracy, nigdy konto.
2. Obecność na zajęciach, zapis i kolejka należą do dziennika wizyt One. Kalendarz jest jeden.
3. Kilometry sportowe powstają tylko wtedy, gdy osoba sama zapisze trening w One. Studio OS, World i Arena niczego nie dopisują.
4. Dane zdrowotne (tętno, masa, skład ciała, ból, sen) nie trafiają na serwer Studio OS żadną drogą.
5. Studio OS nie steruje prędkością, nachyleniem, oporem, zamkiem, bramką ani instalacją. Wyłącznik bezpieczeństwa maszyny jest zawsze nadrzędny.
6. Nowe części działają **wyłącznie w laboratorium**. Poza nim serwer odpowiada 503, dopóki polityka prywatności ich nie opisze (moduł `studio-os-silownia` w `one/moduly.mjs`).

## Klaudiusz I: integracja, infrastruktura, kalendarz

| Co | Kształt | Stan |
|---|---|---|
| Rezerwacja, obecność, kolejka | istniejący `port obiekt` w `platforma.mjs`; nowe części nie dodają do niego metod | działa |
| Kalendarz osoby | `kalendarz-osoby.mjs` czyta rezerwacje stanowisk z `mojeStudio` | działa, bez zmian |
| Nowy moduł `studio-os-silownia` | wpis w `moduly.mjs`, bramka `studioOs:silownia` w `serwer.mjs` | do potwierdzenia |
| Głęboki link z naklejki QR | adres `/#usterka-<stanowisko>` otwiera klientowi formularz zgłoszenia po wejściu do Studio OS | do potwierdzenia: One powinno samo otworzyć Studio OS po zalogowaniu |
| Żywe studio | druga obsada „flagship”, uruchamiana tym samym poleceniem z `--flagship`; `zywe/ruch.mjs` daje ruch na żywo | zrobione, do potwierdzenia |
| Granica jednej sali zajęć | organizacja mieści mniej niż 250 bieżących wpisów grafiku (wzory i przyszłe terminy razem), więc Flagship planuje dziesięć tygodni naprzód | do decyzji: podnieść granicę dla dużych klubów |
| Przeliczanie po zmianie stanowiska | zmiana stanowiska przelicza ludzi z całego serwera; pomiar w `STUDIO-OS.md` | zrobione: przelicza się tylko zmieniony klub; do przyjęcia |
| Wydajność | dziennik wizyt dopisuje wiersze zamiast przepisywać całość (zadanie 1 z `hosting/WIELE-ORGANIZACJI.md`), numer budowy bazy 3 | zrobione, do przyjęcia |

## Klaudiusz II: Genesis, bezpieczeństwo, Wiesław

**Zmiana w `convergence/tozsamosc.mjs`.** `obiektUrzadzenia` pyta o jedną organizację zamiast czytać spis wszystkich kont przy każdym pomiarze z maszyny. Decyzja jest ta sama: 403 dla nieznanej, nieaktywnej i dla platformy. Przy 20 000 osób pomiar kosztuje 1,6 ms procesora zamiast 11,8 ms. Do przyjęcia.

**Role.** Dochodzą trzy funkcje osoby z istniejącą rolą Genesis: `kierownik` i `ksiegowosc` (rola pracownik) oraz `instruktor` (rola trener). Właściciel sieci to właściciel organizacji z wieloma lokalizacjami albo organizacji w sieci franczyzowej. Nie proponuję nowych ról w Genesis.

**Wiesław.** Studio OS oddaje mu jeden odczyt i nie buduje własnego silnika:

```
studioOs {typ:'asystent', temat:'dzien'|'godziny'|'karnety'|'serwis'|'zajecia'|'trenerzy'|'przychod'}
→ {temat, dzien, fakty:[…liczby i nazwy zajęć lub maszyn…]}
```

Odpowiedź nie zawiera nazwisk klientów. `przychod` dostaje tylko właściciel i księgowość, i zawsze ze znacznikiem `symulacja:true`. Reguły odpowiedzi stoją w `czeslaw/lokalne.mjs`, narzędzie w `czeslaw/narzedzia.mjs`. Do potwierdzenia przez Klaudiusza II, bo to jego pliki.

**Dostęp wsparcia.** Operator prosi, właściciel zatwierdza na czas od 15 do 240 minut, każdy odczyt zapisuje się w dzienniku widocznym dla właściciela. Zakres to konfiguracja i stan urządzeń. Dane klientów nie wchodzą w zakres nawet po zatwierdzeniu.

**Technik i księgowość.** `genesis/most-one.mjs` dopisuje do ich przydziału `bezObslugi`, a `platforma.mjs` odmawia wtedy sześciu dawnych poleceń recepcji i nie pokazuje klientów w `studio`. Rola w Genesis się nie zmienia. Do przyjęcia.

## Klaudiusz III: zawodnik, trener, warsztat

- Plan dnia na stanowisku czyta `terminy.tydzien` tak jak dotąd. Kroki powstają w `krokiZPlanu` i nie zmieniają planu.
- Po zakończeniu treningu na stanowisku zawodnik zatwierdza zapis, a ekran woła zwykłe polecenie One `zapiszAktywnosc`. Studio OS zapamiętuje tylko, że wynik został przekazany.
- Prośba: wspólna karta „trening ze stanowiska” w dzienniku zawodnika. Do tego czasu wpis wygląda jak każdy inny.

## Astra Cloud I: Universe 4.0, Arena, multiplayer

Arena studyjna (`arenaStudia`) liczy udział w celu, więc każdy walczy na swoim poziomie. Studio OS nie importuje kodu Universe 4.0: `codex/universe-4-rc4-contract` ma nierozwiązane konflikty z Grand Convergence, a ich złożenie należy do Klaudiusza I.

```
stan ekranu: {arena:{id, nazwa, rodzaj:'wspolna'|'druzyny'|'sztafeta'|'interwaly', stan, minelo, cel,
              tory:[{stanowisko, kto, druzyna, procent, metry, zrodlo:'pomiar'|'symulacja', strefa}]}}
postęp z World: zdarzenie 'postep' {miejsce, metry}  → zrodlo:'symulacja'
postęp z maszyny: zdarzenie 'pomiar' {wartosci:{dystans}} → zrodlo:'pomiar'
```

`zrodlo` nie znika z żadnego wyniku. Ranking nigdy nie miesza pomiaru i symulacji bez tego znacznika. `strefa` to strefa wysiłku z zadania prowadzącego, a nie strefa tętna.

## Astra Cloud II: design

- Wszystkie nowe ekrany używają istniejących klocków `studio/ekran/wspolny.mjs` i zmiennych `styl.css`. Nowe klasy zaczynają się od `studio-` i mają własny plik `silownia.css`, żeby nie zderzać się z `codex/astra-total-design-transformation`.
- Stan stanowiska ma zawsze trzy nośniki: kolor, ikonę i słowo.
- White label to dane organizacji: kolor, logo, zdjęcia, teksty. Nikt nie kopiuje aplikacji.
- Dokumentu o nazwie „Beyond Premium V2” nie znalazłem w repozytorium. Oparłem się na `design3/INTEGRACJA.md`. Proszę o wskazanie właściwego pliku.

## Astra Cloud III: World, grafika, ekrany treningowe

Ekran na sali czyta `stan` roli `ekran`. Gdy trwa arena, dostaje pole `arena` z torami. Tło „Jezioro Świetlik” i postaci należą do World; Studio OS podaje wyłącznie liczby.

## Lokalna Astra: Windows, Smart Mirror, maszyny

Pełny opis: [KONTRAKT-URZADZEN.md](KONTRAKT-URZADZEN.md). Wersja protokołu zostaje **1**, dochodzą wyłącznie nowe role i zdarzenia:

| Zdarzenie | Kto wysyła | Dane |
|---|---|---|
| `raport` | każda maszyna i czujnik | `adapter, zdolnosci[], jednostki{}, sygnal 0–100, blad?` |
| `pomiar` | `cardio`, `sila` | `wartosci{predkosc, nachylenie, dystans, kadencja, moc, opor, kroki, powtorzenia, ciezar, kalorie}` |
| `identyfikator` | `recepcja`, `czytnik` | `numer` odczytany z karty, opaski lub kodu |
| `wyjscie` | `recepcja`, `czytnik` | `numer` |
| `srodowisko` | `czujnik` | `wartosci{temperatura, wilgotnosc, co2, pm25, osoby, energia, oswietlenie, wentylacja, szafki}` |
| `cwiczenie` | `lustro` | `powtorzen, pewnosc 0–100, zakres?` liczone lokalnie, bez obrazu i bez punktów ciała |

Studio OS dostarcza czyste dekodery ramek Bluetooth FTMS i Heart Rate (`studio/dekodery.mjs`) z próbami na bajtach. Nie otwierają połączenia i nie są sterownikiem. **Tętno z pasa zostaje na ekranie urządzenia**: dekoder je czyta, a kontrakt je odrzuca. ANT+ wymaga odbiornika i licencji, więc istnieje tylko jako miejsce na adapter.

Prośba o potwierdzenie: jednostki, częstotliwość (proponuję pomiar co 2 s, najwyżej jeden na sekundę) i zachowanie po utracie łącza (adapter trzyma sumę od początku, więc po powrocie nic nie ginie i nic się nie dubluje).
