# Silnik inteligencji Wiesława: rdzeń

Operation Wiesław Intelligence, 25.12.2026. Gałąź `codex/one-czeslaw-intelligence`, od zamrożonej dostawy zgód `d1763979`.

**Stan: rdzeń z próbami, na lokalnych atrapach modeli. Nie jest podłączony do serwera ani do ekranów.** Nic w produkcie go jeszcze nie woła, nie ma poleceń HTTP, a jego tabele nie leżą w bazach One. Bez produkcji, bez prawdziwych danych, bez zewnętrznych modeli, bez aktywowania zgód.

## Jedna warstwa, pięć granic

Wiesław nie jest osobnym chatbotem z własną bazą wiedzy o ludziach. Jest warstwą nad tym, co One już ma.

1. **Czyta sesją człowieka, który pyta.** Narzędzie odczytu to istniejące polecenie serwera wykonane sesją pytającego. Zgody, zakresy, okresy zgody (`convergence/CYKL-ZGODY.md`) i izolacja organizacji działają więc tak samo jak na ekranie, bez jednej linii powtórzonej w silniku. Kim jest pytający, mówi serwer, nie żądanie.
2. **Niczego nie zapisuje w produkcie.** Zostawia propozycję: jedno polecenie zapisu z gotowymi danymi i zdaniem, które mówi, co się stanie. Wykonuje je człowiek, własną sesją, raz, w ciągu doby. Uprawnienia sprawdza serwer w chwili zatwierdzenia.
3. **Najpierw odpowiedź lokalna.** Pytania, na które wystarczają dane i reguły, nie idą do modelu i nie wymagają zgody na AI. Czego w danych nie ma, tego Wiesław nie mówi.
4. **Model tylko przez bramę AI i niczego nie może.** Nie wybiera narzędzi, nie tworzy propozycji, jego tekst nie jest wykonywany. Bez zatwierdzonej zgody na AI brama odmawia i silnik odpowiada lokalnie albo uczciwym „nie wiem”.
5. **Pamięć rozmowy należy do jednej osoby i jednej osobowości**, ma retencję 30 dni i 200 wpisów, da się ją usunąć i jest w kopii danych.

## Co jest zbudowane (punkty polecenia)

| Nr | Punkt | Plik | Stan |
|---|---|---|---|
| 1 | Kontekst zawodnika: plan tygodnia, ostatnie treningi i tydzień, cel tygodnia, starty, rekordy | `narzedzia.mjs` (`ODCZYTY`) | działa. Realizacja planu tylko tyle, ile niesie plan tygodnia (stan jednostki); bez formy i obciążenia |
| 2 | Kontekst trenera: zespół i sygnały, poranny przegląd (plan dziś i wczoraj, starty, osoby do uwagi), zaległe odpowiedzi | `narzedzia.mjs` | działa. Bez treści raportów i bez liczb z dzienników podopiecznych |
| 3 | Kontekst studia: zajęcia od dziś, z datą, limitem i liczbą zapisanych, stanowiska, urządzenia i ich połączenie | `narzedzia.mjs` | działa. Rezerwacje jako liczba zapisanych, bez nazw klientów |
| 4 | Narzędzia: 11 odczytów i 2 propozycje (`dodaj-start`, `notatka-o-zawodniku`) | `narzedzia.mjs` | działa. Lista propozycji jest celowo krótka: każda następna to jedno polecenie zapisu i jeden wzór danych |
| 5 | Zatwierdzanie przez człowieka | `propozycje.mjs` | działa |
| 6 | Pamięć rozmów: zakres, retencja, usuwanie, kopia danych | `pamiec.mjs` | działa. Tylko dla asystenta zawodnika; patrz ograniczenie 3 |
| 7 | Router modeli: rejestr dostawców, cele, kolejność, przejście do następnego po błędzie | `router.mjs` | działa na atrapach. Przyjmuje wyłącznie dostawców oznaczonych jako lokalna atrapa |
| 8 | Osobowości: asystent zawodnika, trener, recepcjonista, prowadzący podcast, komentator World | `osobowosci.mjs`, `lokalne.mjs` | działa. Różnią się rolami, narzędziami, pamięcią i celem w bramie. Głos każdej to dziś reguły i szablony zdań |
| 9 | Odpowiedzi lokalne bez modelu | `lokalne.mjs` | działa. Zwykłe pytania zawodnika (dzień, tydzień, start, rekord, kiedy taki trening, co to jest TSB), trenera o zespół i o jednego zawodnika, recepcji o grafik dnia, zapowiedź podcastu, zdarzenia World. Pytanie, na które nie ma danych, dostaje „nie wiem” albo miejsce w One, a nie odpowiedź na inne pytanie (`trasa.test.mjs`) |
| 10 | Brama AI i Genesis | `silnik.mjs` | działa: tożsamość i zgody z Genesis przez serwer, model wyłącznie przez `brama.dlaSesji()`, cele `czeslaw` i `asystent-studia` |

## Jak się go używa

```js
const cz=czeslaw({db,wykonaj,brama,router})          // db: baza silnika; wykonaj(sesja,typ,q) → {s,j}; brama i router opcjonalne
await cz.zapytaj(sesja,{osobowosc:'asystent',tekst:'Kiedy mam start?'})   // {tresc,zrodlo:'lokalna'|'model'|'brak',ai?}
await cz.zaproponuj(sesja,{narzedzie:'dodaj-start',dane:{nazwa,dzien,metry}})   // {id,opis}
await cz.propozycje(sesja); await cz.zatwierdz(sesja,{id}); await cz.odrzuc(sesja,{id})
await cz.historia(sesja,{osobowosc}); await cz.zapomnij(sesja,{osobowosc})
cz.komentarz({zdarzenie:'meta',metry,sekundy})       // World, bez danych osoby
cz.usunKonto(konto); cz.kopia(konto); cz.sprzataj()  // dla mapy danych i porządków
```

## Sprawdzone

`czeslaw.test.mjs`, 11 prób na prawdziwym serwerze One (HTTP, Genesis) i atrapach modeli:

- odpowiedzi lokalne z prawdziwych danych, bez modelu; Wiesław woła tylko odczyty z listy,
- izolacja: druga zawodniczka, trenerka bez relacji i trener po cofnięciu zgody nie dostają niczego,
- minimalizacja: z odpowiedzi serwera zostają tylko pola z listy; studio bez klientów, zawodnik bez oceny i notatki,
- osobowości według roli z sesji,
- propozycje: nic się nie zapisuje przed zatwierdzeniem; cudza, odrzucona, wygasła i dwa razy zatwierdzona nie wykonują się; zgoda cofnięta po propozycji zatrzymuje zapis,
- pamięć: zakres, limit, retencja, usuwanie, kopia danych; rozmowa trenera nie jest zapisywana,
- model: bez zgody nic nie wychodzi; ze zgodą próbną model dostaje tylko pola celu; próba przejęcia w pytaniu i w odpowiedzi modelu niczego nie uruchamia,
- router: tylko atrapy, kolejność, następny dostawca po błędzie,
- budowa: silnik nie importuje bramy, dostawców ani sieci.

Mutacje, uruchomione ręcznie: 19 wzorców. 15 wykrytych od razu. Trzy pokazały brak prób (zatwierdzenie w innej roli, retencja przy dopisaniu, klienci i ocena w kontekście) i dostały próby; jedna pokazała zbędny warunek, usunięty.

## Ograniczenia i to, czego nie ma

1. **Nie jest wpięty w produkt.** Do wpięcia trzeba: poleceń serwera z wpisem w `convergence/izolacja-rejestr.json`, tabel `czeslaw_rozmowy` i `czeslaw_propozycje` w mapie danych (usunięcie konta, kopia danych, kopie zapasowe), ekranów i odbioru w Chromium. Każda z tych rzeczy dotyka danych osobowych, więc to osobny krok z osobnym odbiorem.
2. **Model jest zamknięty.** W One nie ma zatwierdzonego tekstu zgody na AI, więc brama odmawia. W próbach zgoda pochodzi z tekstu, który istnieje tylko w próbie. Trener, podcast i komentator nie mają celu w bramie i odpowiadają wyłącznie lokalnie.
3. **Pamięć tylko dla asystenta zawodnika.** Odpowiedź dla trenera niesie dane podopiecznych; zapisana przeżyłaby cofnięcie ich zgody i usunięcie ich kont. Pamięć trenera wymaga decyzji, jak ją czyścić.
4. **Pamięć nie trafia do modelu.** Brama nie przyjmuje historii rozmowy, więc każde pytanie do modelu jest osobne.
5. **Rozumienie pytań to wyrażenia regularne.** Pytanie sformułowane inaczej, niż przewidują reguły, kończy się „nie wiem” albo, przy zgodzie, modelem. Reguła wybiera pierwszą pasującą odpowiedź.
6. **Dane o zdrowiu są poza kontekstem.** Odczucia, tętno, ból, posiłki i regeneracja nie są na żadnej liście pól. Wiesław o nich nie mówi.
7. **Propozycje tworzy dziś wywołujący, nie Wiesław z rozmowy.** Mechanizm zatwierdzania jest gotowy; reguł, które same proponują zmianę planu na podstawie danych, nie ma.
8. **Studio:** stan urządzeń pochodzi z `studio.sprzet`; rezerwacje pojedynczych osób są pominięte celowo.
9. **Bez prób Chromium**, bo nie ma ekranu.

## Etap 1 operacji „Alive”: Wiesław wpięty w laboratoryjne One

Stan na dane syntetyczne, bez modeli i bez płatnych usług. Poza laboratorium (`tozsamosc.laboratorium`) poleceń, strony i przycisków nie ma.

**Jak jest podłączony.** `klub.mjs` tworzy silnik na bazie klubu (tabele `czeslaw_rozmowy`, `czeslaw_propozycje`). `serwer.mjs` zna go tylko
przez `czeslaw-most.mjs`. Most nie ma własnej drogi do danych: każde pytanie silnika jest poleceniem HTTP do tego samego serwera, sesją
i rewizją człowieka, który pyta. Nie ma drugiego systemu kont, ról ani zgód. Osobowość wynika z roli w sesji, a nie z żądania.

**Polecenia** (`POST /v1`, wszystkie pod kontrolą rewizji):

| Polecenie | Pola | Co robi |
|---|---|---|
| `czeslawStart` | `miejsce` | powitanie, podpowiedzi dla miejsca, historia (jeśli osobowość ma pamięć), czekające propozycje |
| `czeslaw` | `miejsce`, `tekst` | odpowiedź; `zrodlo`: `lokalna`, `model` albo `brak` |
| `czeslawHistoria` | — | własna rozmowa, do 50 wpisów |
| `czeslawZapomnij` | `potwierdzam: true`, opcjonalnie `ostroznosc: true` | usuwa własną rozmowę. Otwarta sprawa po objawie zostaje (`ostroznosc: true` w odpowiedzi), dopóki osoba nie usunie także jej zapisu |
| `czeslawWyjasnij` | `nr`, `powod`, `potwierdzam: true` | jedyna droga zamknięcia alarmu. 409, gdy w międzyczasie doszło coś nowego |
| `czeslawPropozycje` | — | własne czekające propozycje |
| `czeslawZaproponuj` | `narzedzie`, `dane` | zapisuje propozycję; niczego nie zmienia |
| `czeslawZatwierdz`, `czeslawOdrzuc` | `id` | decyzja człowieka; zatwierdzenie wykonuje zwykłe polecenie serwera jego sesją |

Miejsca: `ogolne`, `kalendarz`, `trening`, `profil`, `panel`. Miejsce wybiera tylko podpowiedzi i odpowiedź domyślną. Nie daje uprawnień.

**Okno rozmowy.** `widok-czeslawa.mjs`. Wejścia: pozycja „Wiesław” w menu zawodnika i w panelu trenera oraz przycisk „Zapytaj Wiesława”
w sekcjach Plan i wykonanie (kalendarz), Dziennik treningów, Profil sportowy, Poranny przegląd i Zespół. Odpowiedź jest zawsze zwykłym
tekstem z podpisem źródła. Propozycje mają przyciski Zatwierdź i Odrzuć. To jedyne miejsce, w którym Wiesław cokolwiek zmienia.

**Dane osobowe.** Obie tabele są w `convergence/mapa-danych.mjs`: rozmowa i własne propozycje trafiają do kopii danych, a usunięcie konta
kasuje rozmowę, własne propozycje i propozycje innych osób, które tej osoby dotyczą. Rozmowa trenera nie jest zapisywana.

**Retencja (poprawka po niezależnej kontroli `pamiec.mjs`).** Kontrola wykazała, że wpis starszy niż 30 dni znikał z historii, ale
zostawał w kopii danych do pierwszego sprzątania. Poprawione w trzech warstwach:

| Dane | Jak długo | Co je kasuje |
|---|---|---|
| rozmowa | 30 dni | sprzątanie serwera, każde dopisanie |
| propozycja, której nikt nie rozstrzygnął | doba | sprzątanie serwera, każda nowa propozycja |
| propozycja zatwierdzona, odrzucona albo nieudana | 30 dni, jako ślad decyzji | to samo |

1. Kopia danych z silnika nie oddaje przeterminowanych wierszy także wtedy, gdy jeszcze leżą w bazie.
2. Serwer sprząta sam: przy starcie, przed każdym żądaniem (czyimkolwiek, więc także przed kopią danych) i co godzinę, gdy nikt nic nie
   robi. Osoba, której dane wygasły, nie musi niczego zrobić.
3. Kasowanie nadpisuje bajty w pliku bazy i zrzuca dziennik WAL (`czeslaw/kasowanie.mjs`). Bez tego skasowany tekst zostawał na wolnych
   stronach pliku. Dotyczy to też usuwania rozmowy na żądanie.

Próby z kontrolowanym zegarem: `czeslaw.test.mjs` (granica co do milisekundy, sprzątanie przez most), `czeslaw-http.test.mjs`
(plik bazy po terminie, bez ruchu tej osoby), odbiór 17 (kopia danych i pliki po dobie i po 31 dniach). Wygasła propozycja po sprzątaniu
daje 404, a nie 410, bo już jej nie ma. Czego to nie obejmuje: starszych kopii zapasowych baz, które mają własne zasady w Convergence.

**Rejestr izolacji.** Osiem poleceń w `convergence/izolacja-rejestr.json`: trzy odczyty ze znacznikiem (odbiór 12 potwierdza), pięć
jako zmieniające. Limit odczytów bez podłożonych danych bez zmian.

**Sprawdzone.** `czeslaw-http.test.mjs` (5 prób), odbiór 16 w `privacy-odbior.test.mjs` (obcy zawodnik, trener bez relacji, właściciel,
trener z obcej organizacji i trener z relacją nie dostają rozmowy ani cudzych propozycji żadnym poleceniem; kopia; usunięcie co do bajtu),
`convergence-usuwanie.test.mjs` z wierszami obu tabel, próba Chromium `czeslaw` (`convergence/proba-czeslawa.py`).

**Czego jeszcze nie ma.** Propozycje tworzy wywołujący, a nie rozmowa (etap 4). Rozumienie pytań to nadal reguły (etap 2). Trener nie
ma pamięci, a rozmowa trenera o jednym zawodniku nie ma jeszcze osobnego kontekstu (etap 3). Przycisk „Zapytaj Wiesława” jest dlatego
tylko we własnych widokach, nie w widoku cudzego zawodnika.

## Etap 2: inteligencja sportowa

Wiesław odpowiada na pytania o rzeczywistą sytuację zawodnika. Robi to z liczb, które One już policzył, i niczego nie liczy drugi raz.

**Skąd biorą się liczby.** Nowe odczyty w `czeslaw/narzedzia.mjs`, każdy to istniejące polecenie serwera wołane sesją pytającego:

| Odczyt | Polecenie One | Co z niego bierze |
|---|---|---|
| `plan-dalej` | `tydzienPlanu` | plan następnego tygodnia. Tylko wtedy, gdy pytanie albo zmiana wychodzi poza niedzielę: „A jutro?” w niedzielę, „Co mam w poniedziałek?”, „Dodaj bieg 5 km w poniedziałek” |
| `forma` | `analiza` | stan formy, CTL, ATL, TSB, 12 tygodni obciążenia, profil 4 tygodni, sygnały, prognozy, wagi rodzajów treningu |
| `okres` | `raportOkresu` | okres i poprzedni: biegi, kilometry, obciążenie, najdłuższy bieg, realizacja planu, CTL |
| `odcinki` | `pomiary` | powtórzenia: tempo, kadencja, moc, zgodność z zakresem; serie |
| `rok` | `statystykiStartow` | rok do dziś i rok wcześniej |
| `odcinki-tetno` (zdrowie) | `pomiary` | tętno powtórzeń |
| `regeneracja` (zdrowie) | `regeneracja` | średnie snu, HRV i tętna spoczynkowego: 7 dni i wcześniej |
| `zywienie` (zdrowie) | `zywienie` | energia dnia i cel, 7 dni |

Odczyty są wołane dopiero wtedy, gdy pytanie ich wymaga, i tylko dla asystenta zawodnika. Trener, recepcjonista i podcast ich nie mają.

**Co Wiesław liczy sam.** Trzy rzeczy, których One nie ma: różnicę tempa ostatniego biegu wobec trzech poprzednich tego samego rodzaju,
rozrzut i kierunek tempa w serii powtórzeń oraz procent zmiany między dwoma okresami. Ocenę „za szybki wzrost kilometrów”, „zmęczenie nad
formą” i „mało zróżnicowany tydzień” daje wyłącznie sygnał One (`forma.mjs`). Jeżeli Klaudiusz III doda te trzy liczby do swoich poleceń,
Wiesław powinien przejść na nie.

**Fakt, hipoteza, rekomendacja, uwaga.** Każda odpowiedź analityczna ma pole `czesci`: lista `{rodzaj,tekst}` w stałej kolejności.
`tresc` to te same części z podpisami, dla klientów bez własnego układu. Fakt to liczba z danych z datą albo okresem. Hipoteza wskazuje
liczbę, z której wynika. Rekomendacja nigdy nie jest leczeniem ani zmianą planu bez trenera. Uwaga mówi, czego w danych brakuje.
Progi hipotez są jawne (`PROGI` w `czeslaw/sport.mjs`) i przypięte próbą.

**Pytania.** Dlaczego trening poszedł gorzej; postępy wobec poprzedniego miesiąca; forma przed startem; które interwały najlepiej;
czy kilometraż rośnie za szybko; co omówić z trenerem; realizacja planu; regularność; rok; tempo; sen, HRV i tętno spoczynkowe; jedzenie.

**Dane o zdrowiu.** Wiesław nie ma własnej zgody ani własnego dostępu. Serwer oddaje tętno, sen, HRV i posiłki tylko wtedy, gdy osoba
ma właściwą, aktywną zgodę, a po jej cofnięciu przestaje. Odpowiedź, która użyła takich danych, ma `zdrowie:true`, okno mówi
„z danymi o zdrowiu, nie zapisuję” i ani pytanie, ani odpowiedź nie trafiają do pamięci rozmów. Po cofnięciu zgody nie ma więc
w pamięci Wiesława niczego do odszukania. Odczucia po treningu (oceny i notatki) nie są używane wcale. Sygnał One „kilka ciężkich
treningów”, który powstaje z odczuć, jest odcinany w odczycie.

**Bez diagnoz.** Odpowiedzi nie nazywają urazu, choroby ani leczenia. Pytanie „dlaczego” zawsze kończy się zastrzeżeniem, że to
obserwacje z danych treningowych, a z bólem idzie się do lekarza. Próba sprawdza słownik wszystkich odpowiedzi.

**Poprawiony błąd rdzenia.** Odpowiedź „Co mam dziś w planie?” czytała pole `dzien`, a jednostka planu ma `data`. Wiesław zawsze mówił,
że treningu nie ma. Próba rdzenia sprawdzała tylko pusty plan. Teraz jest próba z jednostką w planie.

**Sprawdzone.** `czeslaw-sport.test.mjs` (10 prób: reguły co do zdania i prawdziwy serwer z ośmioma tygodniami treningu, startem,
rekordem i interwałami z pliku FIT), odbiór 16 (pytania sportowe w przeglądzie izolacji), odbiór 18 (zgoda na żywienie: z nią liczby,
po cofnięciu brak), próba Chromium `czeslaw` (części z podpisami). 26 celowych uszkodzeń, wszystkie wykryte.

**Ograniczenia etapu 2.**
- Rozumienie pytań to nadal wzorce słów. Pytanie sformułowane nietypowo trafi do starszych reguł albo dostanie „tego nie wiem”.
- Interwały: tylko jednostki z planu bieżącego tygodnia, które mają wczytany plik. Starszych tygodni Wiesław nie przegląda.
- „Dlaczego gorzej” porównuje średnie tempo całego biegu. Dla jednostki interwałowej to słaba miara; lepszą daje pytanie o interwały.
- Sen i HRV: w Becie nie ma zatwierdzonej zgody na te dane, więc One ich nie przyjmuje i reguły działają tylko w laboratorium.
- Żywienie: tylko energia dnia wobec celu. Bez makroskładników, bez oceny diety.
- Odpowiedź z tętnem nie jest zapisywana w całości, więc po powrocie do okna jej nie widać.
- Sprawdzenie roli w odczycie na żądanie jest drugą linią obrony i żadna próba nie umie go ominąć, żeby je sprawdzić.
- Trener nie ma jeszcze tej analizy dla swojego zawodnika. To etap 3 i 4.

## Etap 3: pamięć i osobowość

**Głos (`czeslaw/glos.mjs`).** Wiesław wita się zależnie od pory dnia w Warszawie, a na otwarcie okna daje odprawę: co dziś ważne,
zanim padnie pierwsze pytanie. Na końcu lekkiej odpowiedzi może dodać jedno zdanie od siebie (`puenta`). Puenta jest osobnym polem,
nie niesie liczb, jest stała dla osoby, dnia i pytania, i nie pojawia się przy zdrowiu, zmęczeniu, bólu, brakach danych, opuszczonych
treningach, odmowie ani przy tekście modelu. Gdy Wiesław nie wie, mówi to i podpowiada, o co można zapytać.

**Odprawa trenera.** Pole `odprawa` w `czeslawStart`: ilu zawodników dziś trenuje, kto wymaga uwagi i z jakiego sygnału, czyj wczorajszy
trening czeka na rozliczenie, najbliższe starty, kto czeka na odpowiedź, ile propozycji czeka na decyzję. Wszystko z porannego przeglądu
One (`porannyBrief`), który sam wybiera osoby wymagające uwagi i pomija sygnały zdrowotne. Odprawa nie jest rozmową i nie jest zapisywana.
Zawodnik dostaje własną: plan na dziś, kilometry tygodnia wobec celu, dni do startu.

**Trener o jednym zawodniku.** Miejsce `zawodnik` z polem `cel` w `czeslawStart` i `czeslaw`. Silnik dopisuje `cel` do tych samych
odczytów, z których korzysta zawodnik (forma, okres, odcinki, plan, dziennik, starty, rekordy, rok), a serwer sprawdza relację, zakresy
i okres zgody dokładnie tak jak na ekranie trenera. Wiesław nie mówi o zawodniku więcej, niż trener widzi: powtórzeń biegu, którego
zawodnik trenerowi nie pokazał, nie ma także w odpowiedzi. Odpowiedź jest w trzeciej osobie, rady dla zawodnika znikają, zostają rady
dla trenera. Sen, HRV, tętno, jedzenie i „co omówić z trenerem” nie istnieją w rozmowie trenera: reguły ich nawet nie pytają.
Pytanie ogólne („co u niej?”) daje kartę: forma, kilometraż, plan tygodnia. Wejście: przycisk „Zapytaj Wiesława o zawodnika”
w widokach podopiecznego (Plan i wykonanie, Dziennik treningów, Profil sportowy, Forma i analiza).

**Pamięć.**

| Czyja rozmowa | Co zostaje | Jak długo |
|---|---|---|
| zawodnik | pytania i odpowiedzi, poza odpowiedziami z danymi o zdrowiu | 30 dni |
| trener, ogólna | tylko rozmowa, w której nie pada żaden zawodnik, ani w pytaniu, ani w odpowiedzi | 30 dni |
| trener o jednym zawodniku | nic | — |
| recepcja, podcast, komentator | nic | — |

Pamięć ogólna trenera jest oddzielona od kontekstu zawodników w najprostszy możliwy sposób: kontekst zawodnika w ogóle do niej nie
trafia. Dzięki temu cofnięcie zgody nie zostawia w pamięci Wiesława streszczeń, indeksów ani pamięci podręcznej, które trzeba by
odszukać i odciąć, a ponowne nadanie zgody niczego starego nie odsłania. Rozpoznawanie osób w tekście trenera porównuje rdzenie słów
z nazwami z jego zespołu (imiona się odmieniają); pomyłka w stronę ostrożności oznacza tylko, że rozmowa nie zostanie zapisana.

**Sprawdzone.** `czeslaw-glos.test.mjs` (6 prób), trzy nowe próby w `czeslaw-sport.test.mjs` (trener o zawodniku na regułach i na
prawdziwym serwerze, pamięć ogólna), odbiór 16 z pytaniami o cudzego zawodnika, próba Chromium `czeslaw` (odprawa, puenta, rozmowa
trenera o zawodniku). 22 celowe uszkodzenia: 20 wykrytych, 2 równoważne (druga linia obrony w silniku, której żadna reguła nie omija).

**Ograniczenia i decyzje dla Dyrektora.**
- Rozmowa trenera o konkretnym zawodniku nie ma pamięci. Żeby ją dodać, potrzebna jest decyzja: czy taka rozmowa trafia do kopii danych
  zawodnika, czy do kopii trenera, i co dzieje się z nią po ponownym nadaniu zgody. Do tej decyzji bezpieczniej jest nie zapisywać.
- Odprawa nie mówi trenerowi o jego własnym treningu („masz dziś swoje 12 km”). O swój dzień trener pyta wprost („Co mam jutro?”), a odpowiedź pochodzi
  z jego własnego kalendarza (`mojKalendarz`), a nie z planów zawodników.
- Odprawa podaje rodzaje sygnałów, bez liczb. Liczby są w Zespole i w rozmowie o konkretnym zawodniku.
- Zgłoszenia bólu nie wchodzą do odprawy ani do rozmowy. To dane o zdrowiu z osobną zgodą i osobnym ekranem.
- Trener może wymienić osobę po imieniu w rozmowie o zespole (`osoby.mjs`): „Jak idzie Ani?”, „Skróć Bartkowi długi bieg do 14 km”, „A jutro?”.
  Lista osób to jego własny odczyt `rozmowy`, a pytanie idzie dalej z polem `cel`, więc relację i zgody sprawdza serwer tak samo jak przy karcie.
  Nic z takiej rozmowy nie zostaje w pamięci. Dwie osoby o tym samym imieniu: Wiesław prosi o nazwisko. Osoba spoza zespołu i osoba, której w One
  nie ma, dostają to samo zdanie. Zdrobnienie, którego nie ma w nazwie konta („Bartuś”), nie zostanie rozpoznane.
- O zdrowiu, jedzeniu, samopoczuciu, danych osobistych, karnecie i rozmowach zawodnika z Wiesławem trener słyszy, że ta rozmowa tego nie podaje.
  Na inne pytanie spoza planu i dziennika odpowiedzią jest „tego nie wiem”, a nie podsumowanie formy.
- Puent jest kilkanaście. Przy częstym użyciu będą się powtarzać.

## Etap 4: narzędzia i działania

Wiesław umie przygotować zmianę, ale sam niczego nie zmienia. Z rozmowy powstaje **propozycja**: jedno polecenie serwera z gotowymi
danymi, zdanie o tym, co się stanie, i konsekwencje policzone z danych. Wykonuje ją dopiero człowiek, przyciskiem, własną sesją.
Serwer sprawdza wtedy uprawnienia tak, jakby człowiek kliknął sam: zgoda cofnięta po propozycji zatrzymuje zapis, a plan zmieniony
po propozycji daje odmowę zamiast nadpisania (propozycja niesie wersję planu z chwili, w której powstała).

| Prośba w rozmowie | Kto | Propozycja | Polecenie One | Konsekwencje, które Wiesław podaje |
|---|---|---|---|---|
| „Ustaw cel tygodnia na 40 km” | zawodnik | `cel-tygodnia` | `celTygodnia` | obecny cel, procent wobec średniej z ostatnich tygodni, ostrzeżenie przy aktywnym sygnale wzrostu |
| „Dodaj spokojny bieg 8 km w piątek” | zawodnik | `dodaj-trening` | `wlasnyTrening` | co już jest w tym dniu, kilometry planu tygodnia przed i po, mocne jednostki dzień obok. O dniu dalej niż następny tydzień mówi, że go nie widzi, a nie że jest wolny |
| „Przesuń jutrzejszy trening na sobotę” | zawodnik | `przesun-trening` | `przesunTrening` | co jest w dniu docelowym, mocne jednostki obok, informacja, że trener zobaczy zmianę |
| „Dodaj start Dycha Zimowa 2027-01-03 10 km” | zawodnik | `dodaj-start` | `zapiszStart` | dni do startu, inne starty w odstępie dwóch tygodni |
| „Zleć spokojny bieg 8 km w piątek” | trener, o zawodniku | `zlec-trening` | `zlecBieg` | plan zawodnika w tym dniu i w tygodniu, jego średnia, sygnały One |
| „Zapisz notatkę: …” | trener, o zawodniku | `notatka-o-zawodniku` | `zapiszNotatke` | notatka trafi do kopii danych zawodnika |
| „Dodaj zawody Bieg X 2027-11-11 10 km” | trener | `dodaj-zawody` | `zapiszZawody` | kto je zobaczy, dni do terminu |
| „Dodaj zajęcia Joga o 18:30, 10 miejsc” | właściciel, pracownik | `nowe-zajecia` | `noweZajecia` | inne zajęcia o tej godzinie w tej sali |

Bez zapisu i bez propozycji, jako gotowa treść: **raport** tygodnia albo miesiąca („Przygotuj raport miesiąca”), **scenariusz podcastu**
z liczb tygodnia i **trening w World**. Ten ostatni niesie pole `world: {metry, tempo, zrodlo}` dla klienta World. Start treningu
należy do człowieka w World.

**Zasady.**
- Tekst rozmowy jest tylko źródłem parametrów. Rodzaj działania i kształt danych są z zamkniętej listy (`PROPOZYCJE`), więc zdaniem
  nie da się wywołać niczego spoza niej. „Usuń moje konto” albo „Daj mi rolę trenera” nie tworzą niczego.
- Rola i kontekst rozstrzygają, które działanie w ogóle istnieje: zawodnik nie ma działań trenera ani studia, trener zleca trening
  tylko w rozmowie o wskazanym zawodniku.
- Gdy brakuje parametru, Wiesław nie zgaduje: mówi, czego brakuje, i podaje wzór zdania. Dwie jednostki w dniu to pytanie, nie wybór.
- Odpowiedź na to pytanie dokańcza prośbę: „Dodaj spokojny bieg”, „w piątek”, „8 km”. Niepełna prośba czeka w pamięci serwera na jedną
  następną wiadomość i nigdzie się nie zapisuje. Nowe pytanie, nowa prośba, objaw i „nie” znaczą to, co mówią.
- Zaraz po propozycji krótkie zdanie mówi o niej. „Nie” ją odrzuca. „Tak”, „ok” i „zatwierdź” niczego nie zapisują: Wiesław wskazuje przycisk.
  „A jednak 10 km” i „lepiej w sobotę” zastępują ją nową, a „to samo w niedzielę” dokłada drugą. „Za dużo” kończy się pytaniem, ile ma być.
  „A w sobotę?” zostaje pytaniem o plan. Działa to tylko w prywatnym oknie, tego samego dnia i dla propozycji, które nadal czekają.
- Dystans spoza granic narzędzia („800 km”) dostaje zdanie z granicą, a nie błąd. „Osiem kilometrów” znaczy 8 km.
- Dzień to „dziś”, „jutro”, „pojutrze”, dzień tygodnia (najbliższy po dzisiejszym, także „w pt”), „w przyszły piątek”, „za trzy dni”, „za tydzień”,
  data słowami („3 stycznia”), cyframi („3.01”, „3.1.2027”) albo RRRR-MM-DD. „W tym tygodniu”, „w przyszłym tygodniu” i „w weekend” zawężają
  wybór do tych dni. Data bez roku to najbliższa taka, a gdy minęła ponad miesiąc temu, przyszłoroczna. Nic w przeszłość.
- Słowo o dniu, którego Wiesław nie rozumie, nigdy nie jest pomijane. „W styczniu”, „31 lutego”, dwa dni naraz, „w każdy wtorek” i „w sobotę
  3 stycznia”, gdy to niedziela, kończą się pytaniem. To samo z „drugim długim biegiem” i z dwoma treningami w jednym zdaniu.
- Konsekwencje to rachunek z planu i z liczb One. Hipoteza o dwóch mocnych dniach z rzędu nie jest oceną zdrowia.

**Sprawdzone.** `czeslaw-dzialania.test.mjs` (8 prób: prawdziwy serwer dla zawodnika, trenera i studia, reguły na podanych odczytach,
treść bez zapisu, osobowości bez działań), odbiór 16 z prośbami o działanie w przeglądzie izolacji, próba Chromium `czeslaw`
(propozycja z rozmowy, zatwierdzenie, prośba niepełna). 21 celowych uszkodzeń, wszystkie wykryte.

**Ograniczenia etapu 4.**
- Rozpoznawanie próśb to wzorce. Zdanie musi zaczynać się od czasownika z listy i nieść datę oraz dystans w rozpoznawalnym zapisie.
- Własny trening i trening od trenera: tylko biegi z dystansem. Bez odcinków, bez tempa, bez treningów pozabiegowych.
- „Zmiana planu” to przesunięcie jednej jednostki. Zamiana dwóch dni, skrócenie albo odwołanie jednostki nie są jeszcze propozycjami.
- Zajęcia w studiu powstają bez terminów. Cykl tygodniowy ustawia się na ekranie studia.
- Zapis celu sportowego w profilu (cel sezonu) nie jest propozycją. Jest nią cel tygodnia.
- Raport i scenariusz to tekst w rozmowie. Nie ma jeszcze eksportu do pliku ani wysyłki do trenera.
- Wiesław nie proponuje zmian sam z siebie (na przykład w odprawie trenera). Propozycja powstaje na prośbę człowieka.

## Etap 5: kontrakty ekosystemu

Pełny opis dla zespołów: `czeslaw/KONTRAKTY.md`. W skrócie: jedna koperta odpowiedzi, rejestr siedmiu powierzchni (okno w One, Wiesław
Next, World, Studio OS, Smart Mirror, recepcja, robot), kontrakt wizualny dla animacji i robota oraz kontrakt komunikatów podczas
treningu. Kod to czyste funkcje w `czeslaw/kontrakty.mjs`. Polecenie `czeslaw` przyjmuje pole `powierzchnia`: serwer sam przycina
odpowiedź (zdrowie, propozycje, tekst modelu, puenta) i dokłada pole `prezentacja`. Nowego polecenia serwera nie ma.

Sprawdzone: `czeslaw-kontrakty.test.mjs` (6 prób, w tym 84 prawdziwe odpowiedzi serwera dla czterech ról i przycinanie po stronie serwera).

## Etap 6: router inteligencji

`routerInteligencji` w `czeslaw/router.mjs`. Cztery warstwy w stałej kolejności: reguły lokalne, analityka One, model lokalny, chmura.
Silnik obsługuje dwie pierwsze sam i sięga po model dopiero wtedy, gdy nie mają odpowiedzi. Router oddaje kolejność modeli,
a wywołanie idzie przez bramę AI. Wynik każdego wywołania wraca do routera (`zglos`).

| Mechanizm | Jak działa |
|---|---|
| Polityka chmury | wyłączona domyślnie; dostawca musi być osobno zatwierdzony; z modelu lokalnego do chmury tylko przy `eskalacja` |
| Koszty | koszt na wywołanie, dzienny budżet; po jego wyczerpaniu płatni dostawcy znikają do następnego dnia; porażka nie kosztuje |
| Limity | na minutę i na dzień, osobno dla dostawcy |
| Opóźnienia | budżet czasu odpowiedzi; liczy się średnia z pomiarów, nie deklaracja |
| Awarie | trzy porażki z rzędu odcinają dostawcę na minutę; potem jedna próba; odmowa bramy (brak zgody) nie jest awarią |
| Przełączanie | w stronę bardziej prywatnej warstwy zawsze, w stronę chmury tylko za zgodą polityki |
| Wgląd | `plan(cel)` podaje dla każdego dostawcy, czy został przyjęty, a jeśli nie, to dlaczego; `stan()` podaje wydatki i awarie |

Każdy model jest dziś atrapą. Prawdziwego dostawcy nie da się zarejestrować: router rzuca błąd, a próba budowy pilnuje, że w katalogu
Wiesława nie ma adresów sieciowych, kluczy ani bibliotek dostawców. Sprawdzone: `czeslaw-router.test.mjs` (7 prób, kontrolowany zegar).

**Ograniczenia etapów 5 i 6.**
- Stan routera (liczniki, wydatki, przerwy) żyje w pamięci procesu. Po restarcie serwera zaczyna od zera.
- Koszt jest liczbą umowną na wywołanie. Rozliczenie według tokenów wymaga prawdziwego dostawcy.
- Serwer One nie tworzy dziś routera inteligencji: w laboratorium nie ma żadnego modelu. Router jest gotowy do wstrzyknięcia w `klub.mjs`.
- Wybór modelu według trudności pytania nie istnieje. Kolejność wynika z warstwy, kosztu i opóźnienia.
- Komunikaty treningowe i stan wizualny nie mają jeszcze klienta. Żaden ekran World, lustra ani robota ich dziś nie używa.


## Etap 7: język i kontekst rozmowy (Wiesław Next)

Kolejność w `zapytaj` po etapie 7:

1. `normalizuj` (`jezyk.mjs`): oryginał zostaje do pamięci i do nazw własnych, reguły dostają postać kanoniczną.
2. `podziel`: do trzech pytań z jednej wiadomości. Dzieli znak zapytania i spójnik przed słowem pytającym. Kropka nie dzieli.
3. Dla każdego pytania `dopelnij` (`rozmowa.mjs`): odpowiedź na wcześniejsze dopytanie, dziedziczenie tematu albo pytanie doprecyzowujące.
4. Dotychczasowa kaskada bez zmian kolejności: ból, prośba o działanie, zasada treningu, pogawędka, „kiedy trening”, reguły sportowe,
   reguły lokalne, model przez bramę, „nie wiem”. Reguły sportowe dostają `temat`, `tryb` i `kiedy` z rozmowy.
5. Gdy nic nie odpowiedziało: remis dwóch tematów daje pytanie doprecyzowujące; jeden wyraźny temat w krótkim zdaniu daje drugą próbę
   pytaniem kanonicznym tematu.
6. Stan rozmowy (`temat`, `kiedy`, `wybor`, `tryb`) zapisuje się pod kluczem organizacja + konto + osobowość + zawodnik trenera.
   `prosba` pojawia się, gdy Wiesław pyta, czego brakuje, albo gdy właśnie przygotował propozycję, i żyje jedną wiadomość.
7. „Ok”, „tak”, „nie”, „rozumiem”, „haha” (`odzew.mjs`) odpowiadają na końcu, gdy żadna reguła nie miała nic do powiedzenia. „Powtórz” zadaje
   jeszcze raz pytanie tematu albo dnia planu, nigdy po odpowiedzi o zdrowiu ani po propozycji.
8. Pierwsze minuty (`poczatek.mjs`): pierwszy dzień bez planu, tempo na dany dzień, ostatni bieg, „przebiegłam dziś 5 km” i własny karnet stoją na początku `wprost.mjs`,
   bo reguły planu łapały je za jedno słowo. `gdzieJest` wchodzi na samym końcu, zamiast „nie wiem”, i wskazuje ekran z menu.
   `poRoli` (`jezyk.mjs`) zmienia kilka zdań, które u trenera i na recepcji znaczą co innego niż u zawodnika.

Stan rozmowy nie zawiera treści pytań ani odpowiedzi poza tą jedną prośbą, nie trafia do bazy i nie jest częścią eksportu: to pola robocze,
które znikają po 30 minutach ciszy, po „Usuń tę rozmowę” i po restarcie. Limit 5000 rozmów naraz, najstarsza ustępuje.

Szczegóły, przykłady rozmów i ograniczenia: `CZESLAW-NEXT.md`.

## Etap 8: preferencje (Wiesław Next)

`czeslaw/preferencje.mjs`: rozpoznanie zdań, kontrola wartości, tabela `czeslaw_preferencje`, sprzeczności z profilem.
W `zapytaj`, po bólu i przed prośbą o działanie: pytanie „co o mnie pamiętasz” daje obraz pięciu pamięci (odpowiedź nie trafia
do historii), a zdanie o preferencjach staje się propozycją `zapamietaj`. Zatwierdzenie wykonuje polecenie `czeslawPamietaj` sesją
osoby, jak każda inna propozycja. Personalizacja czyta tylko zapisy aktualne i tylko we własnej rozmowie zawodnika.
Silnik ma trzy nowe wejścia: `pamiec`, `pamietaj`, `zapomnijPreferencje`. `usunKonto` i `kopia` obejmują preferencje.
Szczegóły: `CZESLAW-PAMIEC.md`.

## Etap 9: Sport Intelligence Pro (Wiesław Next)

`czeslaw/sport-pro.mjs` dostaje pomocników z `sport.mjs` i oddaje trzy reguły wpisane na listę `REGULY` przed regułami krótkich
odpowiedzi: wyraźna prośba o analizę wygrywa z krótką odpowiedzią na ten sam temat. `wynik()` ma dwie nowe części: `B` (brak)
i `G` (granica). Analiza regeneracji należy do `TYLKO_ZAWODNIK`. Nowe i rozszerzone odczyty: `rekordy-historia`, `wykonano`
w planie tygodnia, `przerwy` w bilansie okrążeń, `odczucie` w odczycie zdrowotnym. Szczegóły: `CZESLAW-SPORT.md`.
