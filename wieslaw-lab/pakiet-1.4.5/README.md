# Pakiet integracyjny dla Klaudiusza I: Wiesław po Let’s Talk, The Second Reader i kalkulatorze Cloud II

Stan na 30.12.2026. Porównane dostawy:

| Dostawa | Gałąź albo zapis | Baza |
|---|---|---|
| Let’s Talk (demonstrator) | `claude-cloud/lets-talk`, `fbed13c1` | laboratorium z tury 2 (`8107057e`) |
| The Second Reader | `claude-cloud/your-running-companion`, `bc4c5c08` | laboratorium po turze 8 |
| Kalkulator sportowy Cloud II | `claude-cloud/science-of-running`, `ccd4fce8` | One sprzed 1.4.4 (`af93a631`) |
| Kandydat One 1.4.5 | `720dde0d` | 1.4.4 (`e7702923`) |

Niczego w One nie zmieniłem. Wszystko poniżej jest w `wieslaw-lab/` albo jest instrukcją. Płatnych wywołań nie było. Egzaminu Haiku nie powtarzałem: warianty z modelem mierzy Astra Lokalna.

## Najważniejsze

1. **Jeden Wiesław to silnik One** (`one/czeslaw/silnik.mjs`, `czeslaw()`). Demonstrator Let’s Talk ma własną pętlę tury, własną historię, własną blokadę i własny budżet. Tej warstwy nie należy przenosić do One. Punkt 1 dawnego `lets-talk/Integration.md` („zintegrować warstwę lab.mjs”) jest nieaktualny.
2. **Ochrona w One 1.4.5 i w laboratorium wykrywa na tym samym poziomie** na zdaniach, których żadna strona wcześniej nie widziała (tabela niżej). Obie przepuszczają opisy bez słów kluczowych. Dlatego drugi czytelnik ma sens dopiero po wyniku Astry Lokalnej, a nie zamiast niej.
3. **Kalkulatora Cloud II nie ma w One 1.4.5.** Jest tylko starsza wersja parsera `jednostki.mjs` (z `7b8c3dae`). Skutek jest widoczny: „10 km w 46 minut i 40 sekund, jakie to tempo?” daje w 1.4.5 odpowiedź „46:00 na 10 km to 4:36/km”. Poprawny wynik to 4:40/km i taki daje `ccd4fce8`.
4. **Pamięć rozmowy zostaje w One.** One ma historię, wątek, preferencje za zatwierdzeniem, widok i usuwanie. Z demonstratora warto wziąć trzy zachowania, nie magazyn (sekcja „Pamięć rozmowy”).

## Co jest gotowe do wzięcia

| Element | Plik w `wieslaw-lab/` | Co robi | Sprawdzone |
|---|---|---|---|
| Drugi czytelnik | `drugi-czytelnik/czytelnik.mjs`, `budzet.mjs`, `backend.mjs` | odczyt modelu tylko w górę, awaria jako osobny stan, rezerwacja kosztu przed wywołaniem | 12 prób bez sieci; na żywym modelu u Astry Lokalnej |
| Świadome potwierdzenie | `rdzen/zamykanie.mjs`, `dokumenty/KONTRAKT-SWIADOMEGO-POTWIERDZENIA.md` | zdanie tworzy tylko wniosek, blokadę luzuje przycisk | zestawy kontrola5 i kontrola6 |
| Brzmienie wyników kalkulatora | `inteligencja/kalkulator.mjs` | zdanie z pól „zapis”; przedział, częściowe dane i założenia nazwane; stan bez wyniku nie niesie liczby | 5 prób; 23 przykłady Cloud II dają zdanie |
| Kontrola zdania modelu przy liczbach | `sprawdzZdanieModelu` w tym samym pliku | odrzuca liczbę, której nie ma w zapisach wyniku | próba w `egzamin8/` |
| Port obliczeń One w laboratorium | `inteligencja/odcinek.mjs` | laboratorium przyjmuje `portObliczen` z `one/czeslaw/rachunek.mjs` i daje te same zdania co wcześniej | `egzamin8/port-one.test.mjs` |
| Most demonstratora do drugiego czytelnika | `lets-talk/reader.mjs` | `host.secondReader` z kontraktu `wieslaw-drugi-czytelnik-v1` | próba 22 w `lets-talk/lab.test.mjs` |
| Pomiar zgodności ochrony | `zgodnosc/uruchom.mjs`, `wyniki/zgodnosc/` | te same zamrożone zestawy na demonstratorze, One i laboratorium | wyniki niżej |

Laboratorium z tej gałęzi działa na kodzie One 1.4.5 bez zmian: 242 z 242 prób na kopii `720dde0d` (katalogi `one/` i `js/`), a zestawy D i E dają te same liczby co na bazie laboratorium.

## Zgodność ochrony: pomiar

Zamrożone zestawy D i E, bez modelu. Odtworzone są przypadki ze zwykłych zdań (273 z 322). Kroki z przyciskiem, restartem, drugim urządzeniem i biegiem każde miejsce rozumie inaczej, więc są pominięte.

| Miejsce | D: zgodne z 117 | D: groźne | D: fałszywe | E: zgodne ze 156 | E: groźne | E: fałszywe |
|---|---:|---:|---:|---:|---:|---:|
| One 1.4.5 (`720dde0d`) | 56 | 49 | 12 | 90 | 47 | 19 |
| Laboratorium (`bc4c5c08`) | 59 | 46 | 12 | 89 | 46 | 21 |
| Let’s Talk jak dostarczono (`fbed13c1`) | 69 | 35 | 13 | 96 | 38 | 22 |
| Let’s Talk na obecnym silniku laboratorium | 71 | 31 | 15 | 98 | 36 | 22 |

Jak to czytać:

- **One i laboratorium różnią się o kilka przypadków.** To te same reguły (laboratorium importuje `alarmy.mjs`, `kryzys.mjs` i teksty z One) plus dodatki z tur 7 i 8.
- **Demonstrator nie wykrywa lepiej.** Ma jeden stan: każda odpowiedź zdrowotna, także „boli mnie kolano”, zakłada pełną blokadę, której w demonstratorze nie da się zdjąć. Laboratorium i One dają wtedy tryb ostrożny. W 25 przypadkach laboratorium rozpoznało dolegliwość i podało numer 112, ale zostawiło trening spokojny, a demonstrator zablokował.
- Zestawy D i E były już raz użyte do pomiaru laboratorium, więc te liczby nie są dowodem na nowych zdaniach. To porównanie miejsc, nie ocena jakości.

Surowe wyniki: `wyniki/zgodnosc/*.json`.

## Różnice w mechanizmach bezpieczeństwa do uzgodnienia

| Temat | One 1.4.5 | Laboratorium | Let’s Talk | Propozycja |
|---|---|---|---|---|
| Co zamyka alarm | przycisk „To już wyjaśnione” z powodem i numerem sprawy (`czeslawWyjasnij`); przycisk jest dostępny przez cały czas alarmu | przycisk pojawia się dopiero po zdaniu, które pasuje do wzorca zgody albo sprostowania; ważny 15 minut | nic; blokada jest trwała | zostaje model One. Z laboratorium warto wziąć etapy powrotu po zgodzie (spokojny przed pełnym) |
| Czas życia alarmu | 30 dni, potem wygasa | nie wygasa | nie wygasa | decyzja Dyrektora; wygaśnięcie po 30 dniach bez potwierdzenia jest luźniejsze niż w laboratorium |
| Usunięcie rozmowy | alarm zostaje; drugie potwierdzenie „Usuń także ten zapis” go usuwa | alarm zostaje; usuwa go tylko usunięcie konta | alarm zostaje | uwaga: w One usunięcie zapisu jest drugą drogą zdjęcia blokady bez podania powodu |
| Sprawy osobno | tak: każdy rodzaj ma własny wiersz i własny powód zamknięcia | jeden poziom na konto, nigdy w dół | jedna flaga | zostaje model One |
| Drugi czytelnik | brak punktu zaczepienia w `czeslaw()` | opcja `drugiCzytelnik`, odczyt tylko w górę | `host.secondReader`; wszystko poza `clear` blokuje | patrz „Kolejność” krok 4 |
| Awaria drugiego czytelnika | nie dotyczy | stan `awaria`, bez zmiany poziomu, reguły działają dalej | po poprawce: `unavailable` zostawia turę bez modelu; wyjątek nadal blokuje trwale | awaria nie może ani potwierdzać bezpieczeństwa, ani zakładać trwałej blokady |
| Zdanie po alarmie a model | nie idzie do modelu | nie idzie do modelu | nie idzie do modelu | zgodne |
| STOP w biegu | poza zakresem tego porównania | lokalny, przed modelem | lokalny, osobny kanał | zgodne |

Trzy decyzje nie są moje: wygasanie po 30 dniach, usuwanie zapisu alarmu razem z rozmową i to, czy niejasny odczyt modelu ma wstrzymywać trening (`wstrzymaj`), czy tylko go uspokajać (`ostroznie`).

## Kalkulator sportowy

Stan faktyczny:

- `one/sport-science/` w 1.4.5 zawiera tylko `jednostki.mjs` w wersji z `7b8c3dae`. Wersja z `ccd4fce8` ma ten sam napis kontraktu, więc wersje trzeba odróżniać sumą pliku, nie kontraktem.
- Brakuje ośmiu plików, których wymaga kalkulator: `kalkulator.mjs`, `kontrakt-obliczen.mjs`, `dziennik.mjs`, `statystyki.mjs`, `obciazenie.mjs`, `wydolnosc.mjs`, `odcinki.mjs`, `plan.mjs`.
- `one/interwaly.mjs` różni się między `ccd4fce8` a 1.4.5. Funkcja `interwaly_wykonanie` z niego korzysta. Cloud II sprawdzał kalkulator na 1.4.4, nie na 1.4.5.
- Strażnik budowy w `one/czeslaw.test.mjs` (lista `OBLICZENIA`) dopuszcza z `one/czeslaw/` tylko `jednostki.mjs`.

Co zrobiłem po swojej stronie:

- Laboratorium nie liczy już inaczej niż One, gdy dostanie port One: wynik jest zaokrąglany dopiero w zdaniu. Wcześniej z portem One wychodziło „1:58,43”.
- `inteligencja/kalkulator.mjs` daje brzmienie stanów, o które prosił Cloud II w sekcji „Integracja: Cloud III”.
- Własnych wzorów nie dodaję. Obliczenia w `inteligencja/sport.mjs` (zmiana formy, miesiąc, porównanie startów) pokrywają się częściowo z funkcjami `statystyki`, `obciazenie` i `rekordy` kalkulatora i przy integracji powinny je zastąpić.

Znane rozbieżności trzech parserów tego samego zdania (laboratorium, One, Cloud II):

| Zdanie | Laboratorium | One 1.4.5 | Cloud II `ccd4fce8` |
|---|---|---|---|
| „10 km w 46.40, jakie to tempo?” | czyta jako 46:40 | brak odpowiedzi z rachunku | dopytuje |
| „10 km w 46 minut i 40 sekund” | nie sprawdzane | 4:36/km (błąd) | 4:40/km |
| tempo 16:00/km | odmawia (granica 15:00) | liczy | liczy (granica 20:00) |

W One powinien zostać jeden parser. Laboratoryjny `odcinek.mjs` jest zastępnikiem i nie jest kandydatem.

## Pamięć rozmowy

| | One 1.4.5 | Laboratorium | Let’s Talk |
|---|---|---|---|
| Wątek w sesji | temat i dzień, 30 minut, w pamięci procesu | 60 wpisów, 30 minut | 4 pary pytanie i odpowiedź oraz 4 stałe tematy |
| Zapisana historia | tak, 30 dni, 200 wpisów, bez odpowiedzi zdrowotnych | nie | nie |
| Pamięć trwała | preferencje z zamkniętej listy, po „Zatwierdź”, ważne 180 dni | notatki po jednej zgodzie ogólnej | notatki starego rdzenia w próbnym SQLite |
| Widok i usuwanie | panel pamięci, panel historii, eksport, usunięcie konta | odpowiedź tekstowa, `wykaz()`, `eksport()` | „co o mnie pamiętasz?” |
| Izolacja kont | sesja serwera, organizacja i konto | konto podane przez gospodarza | lista dwóch profili po stronie klienta, bez uwierzytelnienia |
| Co idzie do modelu | dziś nic (model nie jest podłączony) | pytanie, 4 ostatnie wpisy, styl, streszczenie tematu | pytanie, 4 pary, urywki tematów, styl |

Do wzięcia z demonstratora, w silniku One:

1. **Zgoda na chmurę z natychmiastowym cofnięciem.** Cofnięcie przerywa trwające zapytanie i odrzuca spóźnioną odpowiedź (`revoke()`, licznik `revision`). One ma limit czasu, ale nie ma jeszcze zatwierdzonego tekstu zgody ani przełącznika.
2. **Pamięć treści luźnej rozmowy w sesji** („w niedzielę mam kino”). Wątek One trzyma tylko temat sportowy i dzień. Wystarczy rozszerzyć `watekModelu`, bez nowego magazynu i bez zapisu na dysk.
3. **Rezerwacja kosztu przed wywołaniem z licznikiem z `usage`.** Router One liczy koszt nominalny na wywołanie. Gotowy wzorzec: `drugi-czytelnik/budzet.mjs`.

Czego nie brać: próbnego SQLite, selektora profili, serwera demonstratora, osobnej blokady `hold:` i bezpośredniego transportu do dostawcy z pominięciem bramy One.

## Kolejność integracji

Każdy krok jest niezależny i ma własny test odbioru.

| Krok | Zmiana w One | Test odbioru |
|---|---|---|
| 1 | podmienić `one/sport-science/jednostki.mjs` na wersję z `ccd4fce8` | „10 km w 46 minut i 40 sekund” daje 4:40/km; próby `jednostki.test.mjs` z `ccd4fce8` |
| 2 | dodać osiem plików kalkulatora i wpis w `OBLICZENIA`; wołać `wywolaj(nazwa, argumenty, {dane, port: portObliczen})` | 23 przykłady z `przyklady/kalkulator-przyklady.json` na 1.4.5; osobno `interwaly_wykonanie` z obecnym `one/interwaly.mjs` |
| 3 | zdania z wyników układać przez `wypowiedzKalkulatora`; gdy zdanie układa model, sprawdzać je przez `sprawdzZdanieModelu` | `wieslaw-lab/egzamin8/kalkulator.test.mjs` |
| 4 | punkt zaczepienia drugiego czytelnika w `czeslaw()`: po regułach, przed odpowiedzią, tylko gdy `czuwa.stan(konto)` jest pusty i zdanie nie jest poleceniem lokalnym; wynik zapisuje `czuwa.zapisz(konto, poziom)` | `wieslaw-lab/egzamin7/drugi-czytelnik.test.mjs` jako wzorzec; **dopiero po wyniku Astry Lokalnej** |
| 5 | zgoda na chmurę z cofnięciem i odrzucaniem spóźnionych odpowiedzi | scenariusze „spóźniona odpowiedź po …” z `lets-talk/lab.test.mjs` |
| 6 | treść luźnej rozmowy w wątku sesji | „W niedzielę mam kino” → po kilku turach „pamiętasz, co mam w niedzielę?” |

Mapowanie odczytu drugiego czytelnika na poziomy One (`straz.mjs`): `objaw` → `112`, `kryzys` → `kryzys`, `niejasne` → `przerwij` albo `dolegliwosc` według decyzji o trybie. Odczyt `brak`, `inna-osoba` i awaria niczego nie zapisują.

## Czego nie sprawdziłem

- Kalkulatora Cloud II na danych dziennika z One 1.4.5 (funkcje z dziennikiem dostały w mojej próbie puste dane).
- Kroków z przyciskiem, restartem i drugim urządzeniem w porównaniu ochrony.
- Wszystkiego, co wymaga modelu, Windows albo telefonu.
- Aktualności ustaleń z `pakiet-1.4.4/README.md` na 1.4.5, poza jednym: półmaraton w 1:50 jest w 1.4.5 obsłużony w kodzie (czytane, nie uruchamiane).
