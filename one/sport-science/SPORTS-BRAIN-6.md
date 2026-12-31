# Sports Brain VI: zdobyte zostaje zdobyte

Dostawa dla 1.4.7, sprawdzona na kopii gałęzi Klaudiusza I (`39789098`). Wspólny produkt nie został zmieniony. Wszystkie dane są zmyślone. Bez modelu językowego.

## Wynik

1. **Dziewięć odznak: gotowa łatka.** Warunki są bez zmian. One dostaje tylko brakujące liczby. Odznaka urodzinowa i klikanie logo pominięte.
2. **26 odznak tygodniowych i miesięcznych: gotowy silnik i osobna łatka.** Czeka na decyzję, bo zmienia chwilę sprawdzania.
3. **Cztery odznaki z biegów: policzone, wyłączone.** Każda ma dwa warianty.
4. **Zdobyte odznaki zostają.** Klaudiusz I ma to już na gałęzi 1.4.7, więc nie dublowałem jego pracy.

## Dlaczego 26 odznak dziś przepada

Aplikacja sprawdza bieżący tydzień i miesiąc tylko przy otwarciu. Kto przebiegnie 60 km i otworzy ją dopiero w poniedziałek, nie dostanie odznaki. Późny import z zegarka działa tak samo. Pełna tabela: `ODZNAKI-OKRESOWE.md`.

Nowy silnik sprawdza te same warunki po każdej aktywności, według jej daty.

| Sytuacja | Co się dzieje |
|---|---|
| Późny import, praca offline | odznaka z datą treningu |
| Otwarcie po końcu miesiąca | nic nie przepada |
| Zmiana roku | tydzień od 28 grudnia do 3 stycznia liczy się w całości, miesiące osobno |
| Zmiana telefonu, ponowny import | bez drugiej odznaki |
| Korekta treningu | kilometry się zmieniają, odznaka zostaje |
| Przejście z BiegaMy.run | stare odznaki zostają z dawną datą, brakujące dochodzą |

## Symulacja: 500 osób, pięć lat

| Co sprawdzono | Wynik |
|---|---:|
| Pomiary z urządzeń | 722 433 |
| Pytania do oryginalnej funkcji starej aplikacji | 440 865 |
| Różnice między silnikiem a oryginałem | 0 |
| Zgubione, podwójne lub zmienione wpisy | 0 |
| Odznaki zdobyte dziś, tylko przy otwarciu | 9 743 |
| Odznaki według daty aktywności | 11 082 |
| Odznaki, które dziś przepadają | 1 335, u 345 osób |
| Najwięcej brakujących odznak u jednej osoby | 14 |
| Przeliczenie pięciu lat jednej osoby, najwolniejsze | 17 ms |

Druga próba (100 innych osób) też nie dała różnic ani błędów.

**Duplikaty.** Bieg z zegarka, telefonu i czujnika liczony trzy razy dałby 1 242 niezasłużone odznaki. Po scaleniu w jeden wysiłek zostają 32, a 23 zasłużone nie są przyznane. Powód: urządzenia mierzą dystans trochę inaczej niż prawdziwa trasa, więc wynik tuż przy progu może wypaść po złej stronie. To dotyczy zasad Fair Play, które One dopiero wdraża. Łatka 02 liczy to, co One ma w dzienniku.

Liczba przepadających odznak zależy od założeń, jak często ludzie otwierają aplikację. To nie jest prognoza dla prawdziwych osób.

## Cztery propozycje, wyłączone

| Odznaka | Wariant A, zalecany | Wariant B | Osoby w symulacji A / B |
|---|---|---|---:|
| Maratończyk | bieg od 42 km, jak w opisie | od 42,195 km | 457 / 450 |
| Poranek (opis: przed 7:00) | 5 biegów między 4:00 a 6:59 | między 0:00 a 6:59 | 500 / 500 |
| Nocny maratończyk (opis: po 22:00) | 10 biegów między 22:00 a 1:59 | między 22:00 a 23:59 | 466 / 0 |
| Ultra mindset | bieg od 6 godzin | od 6 godzin albo od 50 km | 21 / 21 |

Liczby pokazują tylko, że liczenie działa. Godziny i dystanse w symulacji są sztuczne, więc nie mówią, jak rzadkie byłyby te odznaki. Godzina liczy się tylko z zegarka lub telefonu, a nie z wpisu ręcznego.

## Do uwagi przy odbiorze

- **Prywatność.** Trzy z dziewięciu odznak korzystają z ocen treningu, a te są w One danymi o zdrowiu z osobną zgodą. Klaudiusz I powinien sprawdzić zakres zgody i to, kto widzi gablotę.
- **Skrzynka.** Pierwsze przeliczenie może dać wiele odznak naraz. Instrukcja podaje, jak wyciszyć powiadomienia; tego kroku nie próbowałem.
- Nie sprawdzałem telefonu ani prawdziwych kont.

## Testy

- Mój moduł: 202 z 202.
- Testy One dotyczące odznak, importu, korekty i migracji: łatka 01 218 z 218, obie łatki 219 z 219.
- Wszystkie testy One na kopii `39789098`: bez łatek 28 błędów, z łatkami te same 28 i jeden nowy. Nowy był mój: strażnik celowych usterek nie znalazł swojego wzorca w `serwer.mjs`. Przesunąłem dodatek na koniec linii i grupa z poprzedniego punktu, razem ze strażnikiem, jest zielona. Całego zestawu po tym przesunięciu nie powtarzałem.
- Przynajmniej część z 28 wspólnych błędów wynika z braku plików Three w tym kontenerze. Wszystkich nie wyjaśniałem.
- `convergence-beta23` i `hosting-diagnostyka` wiszą tu tak samo z łatkami i bez nich, więc ich wyniku nie znam. Klaudiusz I powinien je uruchomić u siebie.
- Pierwszy pełny przebieg był nieważny, bo puściłem go bez warszawskiej strefy czasowej. Powtórzyłem go poprawnie.

## Pliki

| Plik | Do czego |
|---|---|
| `dostawa-odznaki/INSTRUKCJA.md` | kroki dla Klaudiusza I |
| `dostawa-odznaki/01-…`, `02-…` | dwie osobne łatki z testami |
| `odznaki-okresy.mjs`, `odznaki-z-biegow.mjs` | silnik 26 odznak; cztery wyłączone propozycje |
| `kontrakt-odznaki.json`, `ODZNAKI-OKRESOWE.md` | kontrakt i tabela, generowane z kodu |
| `odbior/piec-lat.mjs` | symulacja: `TZ=Europe/Warsaw node odbior/piec-lat.mjs 500` |
