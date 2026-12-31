> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `kontrakt-koncowy.json`.

# Kontrakt danych dla Wiesława — 1.4.6 Trust the Numbers

Dla Klaudiusza I (integracja) i Cloud III (rozmowa, Haiku). Kontrakt `biegamy-dane-wieslawa-v1`,
postać maszynowa: `wieslaw-dane-kontrakt.json` (odtwarza ją `node odbior/generuj-kalkulator.mjs`, test pilnuje zgodności z modułem).

Podstawa: RC XIX Wicedyrektora (`wicedyrektor/rc19`, XIX-02 i XV-02) oraz RC XXII (`wicedyrektor/rc22`, XXII-03: przy „Dlaczego akurat to?”
model nie widzi treści planu). Narzędzia opisuje `KONTRAKT-NARZEDZI-1.4.6.md`; tu jest to, co z nich wynika dla rozmowy.

## 1. Zasady

1. Każdą liczbę w wypowiedzi daje silnik One. Model przepisuje pole `zapis`. Nie liczy, nie zaokrągla i nie porównuje sam.
2. Porównania z progiem i między wynikami robi silnik na wartościach dokładnych. Zaokrągla się dopiero zapis.
3. `wartosc: null` znaczy „nie wiem”. Model mówi, czego brakuje, słowami z `niepewnosc.opis`.
4. Stan `dopytaj` to pytanie do osoby, nie zgadywanie. Stan `sprzeczne` znaczy, że podane liczby się wykluczają.
5. **Narzędzia tylko czytają.** Żadne nie zmienia planu, dziennika, rekordów ani celu. Model nie zmienia planu, nie obiecuje zmiany i jej nie ogłasza.
   Test przepuszcza wszystkie funkcje z dziennikiem przez głęboko zamrożone dane i porównuje dane przed i po.
6. Dane osoby podaje gospodarz rozmowy dla zalogowanego konta. Model nie wpisuje ich do argumentów.
7. Wątek obliczeń jest wartością trzymaną przez gospodarza. Kalkulator nie pamięta rozmów.

## 2. Liczba

| Pole | Znaczenie |
|---|---|
| `nazwa` | stała nazwa, po której model wskazuje liczbę w odniesieniu |
| `wartosc` | wartość dokładna: do porównań i dalszych obliczeń. Nigdy do wypowiedzenia |
| `jednostka` | `s/km`, `s`, `m`, `%`, `szt.`, `pkt`, `pkt/min`, `dni`… |
| `zapis` | jedyna postać, którą wolno wypowiedzieć („4:40/km”, „62,5%”) |
| `zrodlo` | skąd liczba: pytanie, plan w One, dziennik One, umowa One |
| `podstawa` | jak powstała („czas ÷ dystans”) |
| `niepewnosc` | `brak`, `zaokrąglenie`, `przedział`, `częściowe dane`, `założenie`, `brak liczby` |

## 3. Tematy

| Temat | Pytania | Narzędzia | Mówi | Nie mówi |
|---|---|---|---|---|
| wynik i tempo | „10 km w 46:40 to jakie tempo?”, „Co szybsze…?” | `tempo`, `czas`, `dystans`, `przelicz`, `porownaj`, `sprawdz_spojnosc`, `interwaly_plan`, `tempo_treningu` | zapis liczby; różnicę z wartości dokładnych | „to samo tempo”, gdy `wniosek.rowne` jest false |
| dystans i przewyższenia | „Ile przebiegnę w 45 minut?”, „Ile to po płaskim?” | `dystans`, `przelicz`, `przewyzszenia`, `okrazenia`, `miedzyczasy` | że liczba z oznaczeniem „założenie” to umowa One | tempa „skorygowanego” jako pomiaru |
| realizacja planu | „Czy realizuję plan?”, „5 km z 8 km” | `plan_wykonanie`, `ocena_wykonania`, `interwaly_wykonanie` | dwa fakty osobno: trening się odbył i ile planu zrobiono | „plan zrobiony”, gdy `ocena.pelny` jest false |
| obciążenie | „Jakie mam obciążenie?” | `obciazenie`, `statystyki` | liczby z podstawą: minuty ruchu × waga rodzaju | oceny zdrowia ani ryzyka |
| cel treningu | „Dlaczego akurat to?”, „Po co ten trening?” | `wyjasnij_jednostke` | fakty z pola `powody` i wprost to, co stoi w `nieWiadomo` | zmyślonego uzasadnienia trenera, zmiany planu |
| prognoza i rekordy | „Na ile mogę liczyć?” | `prognoza`, `rekordy` | przedział i założenia | pewnego wyniku |

## 4. „Dlaczego akurat to?”

`kalkulator_wyjasnij_jednostke {dzien?}` (wymaga danych osoby; bez dnia: najbliższa jednostka od dziś).

- `liczby`: plan jednostki (dystans, czas), waga rodzaju w obciążeniu One, jednostki i plan tygodnia, udział jednostki w planie tygodnia,
  metry już wykonane w tygodniu, dni od poprzedniej i do następnej jednostki, obciążenie 7 dni wobec 4 tygodni, świeżość; po wykonaniu realizacja.
- `kontekst`: tydzień, poprzednia i następna jednostka (dzień, rodzaj, stan), ocena wykonania.
- `powody`: tematy z nazwami liczb, na których model może oprzeć wyjaśnienie: rodzaj i cel jednostki, miejsce w tygodniu, obciążenie, wykonanie.
- `nieWiadomo`: czego One nie ma. Zawsze: **uzasadnienie autora planu nie jest zapisane**. Poza tym: kto ułożył jednostkę, tempo docelowe, brak dziennika.

Dla sterownika (odpowiedź na XXII-03): przy „Dlaczego akurat to?” model ma dostać wynik tego narzędzia dla jednostki, o której była mowa,
a nie samo wcześniejsze zdanie. Uczciwa odpowiedź składa się z faktów i z granicy: „to 8 km spokojnie, ponad jedna czwarta planu tygodnia,
dwa dni przed interwałami; dlaczego trener wybrał akurat tyle, tego w One nie ma”.

Słowny opis roli rodzaju treningu („spokojny bieg buduje bazę”) nie jest daną One. Jeśli Cloud III go dopuści, to bez liczb
i nie jako uzasadnienie trenera. To decyzja po stronie języka; silnik takiego zdania nie daje.

## 5. „A gdybym pobiegł wolniej?”

`kalkulator_dopowiedz {wzgledne:{tempo:{oSekundNaKm}}}` z wątkiem poprzedniego obliczenia. Inne postaci: `tempo.oProcent`, `czas.oSekund`,
`czas.oProcent`, `dystans.oMetrow`, `dystans.oProcent`. Dokładnie jedna wielkość.

- Zmiana liczy się od **wartości dokładnej**: po 10 km w 46:36 „15 s/km wolniej” to 294,6 s/km i 49:06, a nie 295 s/km i 49:10.
- Wynik ma pole `coGdyby {wielkosc, zmiana, bylo, jest, porownanie[]}`; w porównaniu stoją gotowe zapisy różnic („+2:30”, „+15 s/km”).
- **Bez liczby nie ma obliczenia.** Samo „wolniej” daje `dopytaj`, powód `o ile`. Model pyta, o ile, i niczego nie zakłada.
- Wariant nie zmienia planu, dziennika ani poprzedniego wyniku (stoi to w `zalozenia`). Kolejny wariant liczy się od wyniku wyjściowego,
  jeśli gospodarz zachowa jego wątek; od wariantu, jeśli odda wątek wariantu. Port tekstowy zawsze liczy od wyniku wyjściowego.
- Wariant poza zakresem tempa (2:00–20:00/km) kończy się pytaniem, nie liczbą.

## 6. Korekty

| Co poprawia osoba | Droga | Wynik |
|---|---|---|
| liczbę podaną w rozmowie („nie 46:40, tylko 47:40”) | `kalkulator_dopowiedz {zmiany, korekta:true}` | nowy wynik i pole `korekta {pola, bylo, jest, poprzedniWynikNiewazny, porownanie[]}` |
| odpowiedź na pytanie zwrotne | `kalkulator_dopowiedz {zmiany}` | zwykły wynik |
| wpis w dzienniku albo plan („wczoraj było 12 km, nie 10”) | **żadne narzędzie** | osoba zmienia wpis w One; potem sterownik woła narzędzie od nowa |

- Po korekcie poprzedni wynik nie obowiązuje. Model nie wraca do starej liczby, chyba że mówi, co było („poprzednio wyszło 4:40/km”).
- Gdy korekta nie zmienia zapisu (46:36 → 46:44 to dwa razy 4:40/km), `porownanie[].rowneWZapisie` jest true, a różnicę („+0,8 s/km”) mówi się wprost.
- Korekta na zły zapis („47:75”) daje `dopytaj` i `poprzedniWynikNiewazny: false`: stary wynik zostaje do czasu poprawnej liczby.
- Korekta danych w One nie jest obliczeniem. Kalkulator jej nie udaje i nie liczy „jakby było 12 km” bez wyraźnego pytania o wariant.

## 7. Progi i zaokrąglenia (RC XIX, XIX-02)

Potwierdzam obserwację Wicedyrektora na kodzie wydania `9ed3b0cb`: `one/wykonanie.mjs` zaokrągla procent do 0,1, zanim `rodzaje.mjs` (`czesciowo`)
i `zespol-trenera.mjs` (`INNA`) porównają go z 70 i 130.

| Wykonano z 8000 m | Dokładnie | Wydanie 1.4.5 | Kalkulator (`ocena.mjs`) | Zapis |
|---|---|---|---|---|
| 5600 m | 70% | sygnał | częściowo | 70% |
| 5603 m | 70,0375% | **sygnał** | wykonany | 70,04% |
| 5604 m | 70,05% | bez sygnału | wykonany | 70,1% |
| 10 395 m | 129,9375% | bez sygnału | wykonany | 129,9% |
| 10 396 m | 129,95% | **sygnał** | wykonany | 129,95% |
| 10 400 m | 130% | sygnał | ponad plan | 130% |

Kolumna „Wydanie 1.4.5” pochodzi z `progi.log` w RC XIX; nie powtarzałem tego przebiegu. Kalkulator porównuje `wykonano × 100` z `próg × plan`
bez dzielenia, a zapis procentu dostaje tyle miejsc, żeby nie stanąć na progu ani po jego złej stronie.

Do decyzji Klaudiusza I (RC XIX: „uzgodnić znaczenie progów przed zmianą”): proponuję progi włączne 70% i 130% na wartościach dokładnych,
czyli jak dziś dla 5600 m i 10 400 m, a inaczej tylko dla wartości, które zaokrąglenie przenosi na próg. Niczego w `wykonanie.mjs`, `rodzaje.mjs`
ani `zespol-trenera.mjs` nie zmieniałem.

Druga obserwacja tej samej klasy, znaleziona przy przeglądzie: `forma.mjs` porównuje z progiem monotonii 2 wartość `monotonia_7d`, którą
`reguly-treningow.mjs` zaokrągla wcześniej do 0,1. Sygnał „mało zróżnicowany tydzień” zaczyna się więc od 2,05, a nie powyżej 2. Do tej samej decyzji.

## 8. Wykonanie 5 km z 8 km (RC XIX, XV-02)

| Fakt | Wartość | Skąd |
|---|---|---|
| trening się odbył | tak | `ocena.odbylSie` |
| realizacja dystansu | 62,5% (5000 ÷ 8000) | liczba `realizacja` |
| różnica | −3 km | liczba `różnica` |
| klasa | częściowo (62,5% ≤ 70%) | `ocena.klasa` |
| plan zrobiony w całości | nie | `ocena.pelny` |

Wiesław mówi: „5 km z planowanych 8 km to 62,5% dystansu, 3 km mniej. Trening się odbył; w rozliczeniu planu liczy się jako zrobiony częściowo.”
Nie mówi „wykonane 1 z 1” bez dystansu. Dla tygodnia obowiązuje `KONTRAKT-REALIZACJA.md`: liczba jednostek i realizacja dystansu to dwie liczby.
Widok trenera z XV-02 (`realizacja=100` do sortowania) jest poza moim zakresem; kontrakt daje mu obie liczby.

## 9. Testy

- `node --test one/sport-science/*.test.mjs`: 86 testów, w tym macierz odbiorowa i zgodność plików kontraktu z modułem.
- `node odbior/odbior-146.mjs` (z katalogu `one/sport-science`): macierz 116 przypadków; opis w `ODBIOR-1.4.6.md`.
- Żaden model nie był uruchamiany. Wszystkie dane są syntetyczne.

## 10. Czego tu nie ma

Pamięci rozmów, osobowości, audio, interfejsu, wywołań modelu i jakichkolwiek zapisów. Zmian w silniku rozmów, w silnikach One i w `wieslaw-lab/`.
