# Silnik inteligencji Czesława: rdzeń

Operation Czesław Intelligence, 25.12.2026. Gałąź `codex/one-czeslaw-intelligence`, od zamrożonej dostawy zgód `d1763979`.

**Stan: rdzeń z próbami, na lokalnych atrapach modeli. Nie jest podłączony do serwera ani do ekranów.** Nic w produkcie go jeszcze nie woła, nie ma poleceń HTTP, a jego tabele nie leżą w bazach One. Bez produkcji, bez prawdziwych danych, bez zewnętrznych modeli, bez aktywowania zgód.

## Jedna warstwa, pięć granic

Czesław nie jest osobnym chatbotem z własną bazą wiedzy o ludziach. Jest warstwą nad tym, co One już ma.

1. **Czyta sesją człowieka, który pyta.** Narzędzie odczytu to istniejące polecenie serwera wykonane sesją pytającego. Zgody, zakresy, okresy zgody (`convergence/CYKL-ZGODY.md`) i izolacja organizacji działają więc tak samo jak na ekranie, bez jednej linii powtórzonej w silniku. Kim jest pytający, mówi serwer, nie żądanie.
2. **Niczego nie zapisuje w produkcie.** Zostawia propozycję: jedno polecenie zapisu z gotowymi danymi i zdaniem, które mówi, co się stanie. Wykonuje je człowiek, własną sesją, raz, w ciągu doby. Uprawnienia sprawdza serwer w chwili zatwierdzenia.
3. **Najpierw odpowiedź lokalna.** Pytania, na które wystarczają dane i reguły, nie idą do modelu i nie wymagają zgody na AI. Czego w danych nie ma, tego Czesław nie mówi.
4. **Model tylko przez bramę AI i niczego nie może.** Nie wybiera narzędzi, nie tworzy propozycji, jego tekst nie jest wykonywany. Bez zatwierdzonej zgody na AI brama odmawia i silnik odpowiada lokalnie albo uczciwym „nie wiem”.
5. **Pamięć rozmowy należy do jednej osoby i jednej osobowości**, ma retencję 30 dni i 200 wpisów, da się ją usunąć i jest w kopii danych.

## Co jest zbudowane (punkty polecenia)

| Nr | Punkt | Plik | Stan |
|---|---|---|---|
| 1 | Kontekst zawodnika: plan tygodnia, ostatnie treningi i tydzień, cel tygodnia, starty, rekordy | `narzedzia.mjs` (`ODCZYTY`) | działa. Realizacja planu tylko tyle, ile niesie plan tygodnia (stan jednostki); bez formy i obciążenia |
| 2 | Kontekst trenera: zespół i sygnały, poranny przegląd (plan dziś i wczoraj, starty, osoby do uwagi), zaległe odpowiedzi | `narzedzia.mjs` | działa. Bez treści raportów i bez liczb z dzienników podopiecznych |
| 3 | Kontekst studia: zajęcia z limitem i liczbą zapisanych, stanowiska, urządzenia i ich połączenie | `narzedzia.mjs` | działa. Rezerwacje jako liczba zapisanych, bez nazw klientów |
| 4 | Narzędzia: 11 odczytów i 2 propozycje (`dodaj-start`, `notatka-o-zawodniku`) | `narzedzia.mjs` | działa. Lista propozycji jest celowo krótka: każda następna to jedno polecenie zapisu i jeden wzór danych |
| 5 | Zatwierdzanie przez człowieka | `propozycje.mjs` | działa |
| 6 | Pamięć rozmów: zakres, retencja, usuwanie, kopia danych | `pamiec.mjs` | działa. Tylko dla asystenta zawodnika; patrz ograniczenie 3 |
| 7 | Router modeli: rejestr dostawców, cele, kolejność, przejście do następnego po błędzie | `router.mjs` | działa na atrapach. Przyjmuje wyłącznie dostawców oznaczonych jako lokalna atrapa |
| 8 | Osobowości: asystent zawodnika, trener, recepcjonista, prowadzący podcast, komentator World | `osobowosci.mjs`, `lokalne.mjs` | działa. Różnią się rolami, narzędziami, pamięcią i celem w bramie. Głos każdej to dziś reguły i szablony zdań |
| 9 | Odpowiedzi lokalne bez modelu | `lokalne.mjs` | działa: 5 reguł zawodnika, 5 trenera, 3 recepcji, zapowiedź podcastu, 4 zdarzenia World |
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

- odpowiedzi lokalne z prawdziwych danych, bez modelu; Czesław woła tylko odczyty z listy,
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
6. **Dane o zdrowiu są poza kontekstem.** Odczucia, tętno, ból, posiłki i regeneracja nie są na żadnej liście pól. Czesław o nich nie mówi.
7. **Propozycje tworzy dziś wywołujący, nie Czesław z rozmowy.** Mechanizm zatwierdzania jest gotowy; reguł, które same proponują zmianę planu na podstawie danych, nie ma.
8. **Studio:** stan urządzeń pochodzi z `studio.sprzet`; rezerwacje pojedynczych osób są pominięte celowo.
9. **Bez prób Chromium**, bo nie ma ekranu.

## Etap 1 operacji „Alive”: Czesław wpięty w laboratoryjne One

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
| `czeslawZapomnij` | `potwierdzam: true` | usuwa własną rozmowę |
| `czeslawPropozycje` | — | własne czekające propozycje |
| `czeslawZaproponuj` | `narzedzie`, `dane` | zapisuje propozycję; niczego nie zmienia |
| `czeslawZatwierdz`, `czeslawOdrzuc` | `id` | decyzja człowieka; zatwierdzenie wykonuje zwykłe polecenie serwera jego sesją |

Miejsca: `ogolne`, `kalendarz`, `trening`, `profil`, `panel`. Miejsce wybiera tylko podpowiedzi i odpowiedź domyślną. Nie daje uprawnień.

**Okno rozmowy.** `widok-czeslawa.mjs`. Wejścia: pozycja „Czesław” w menu zawodnika i w panelu trenera oraz przycisk „Zapytaj Czesława”
w sekcjach Plan i wykonanie (kalendarz), Dziennik treningów, Profil sportowy, Poranny przegląd i Zespół. Odpowiedź jest zawsze zwykłym
tekstem z podpisem źródła. Propozycje mają przyciski Zatwierdź i Odrzuć. To jedyne miejsce, w którym Czesław cokolwiek zmienia.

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
ma pamięci, a rozmowa trenera o jednym zawodniku nie ma jeszcze osobnego kontekstu (etap 3). Przycisk „Zapytaj Czesława” jest dlatego
tylko we własnych widokach, nie w widoku cudzego zawodnika.

