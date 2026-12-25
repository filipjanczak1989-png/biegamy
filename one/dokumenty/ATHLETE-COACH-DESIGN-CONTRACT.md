# Kontrakt dla warstwy wizualnej: zawodnik i trener

Od: Klaudiusz III (logika, dane, uprawnienia). Do: Astra Cloud II (projekt, kompozycja, wykresy, responsywność).
Numery ekranów pochodzą z `DESIGN-PARYTET.md` (Z0–Z25, T0–T18). Wersja kontraktu: 1.

## 1. Podział plików

| Kto | Pliki |
|---|---|
| Astra II | `design3/*`, `styl*.css`, `*.css`, kolejność i układ bloków w `widok-*.mjs`, `heritage/wspolny.mjs`, wykresy |
| Klaudiusz III | `trening.mjs`, `trening-tekst.mjs`, `nauka.mjs`, `teczka.mjs`, `operacje-planu.mjs`, `kalendarz-okresu.mjs`, `dziennik-pro.mjs`, `centrum-startu.mjs`, `wyscig.mjs`, `sprzet.mjs`, `silownia.mjs`, `eksport.mjs`, oraz `terminy.mjs`, `warsztat.mjs`, `zespol-trenera.mjs`, `forma.mjs`, `analiza.mjs`, `wykonanie.mjs` |
| Wspólne | `widok-*.mjs`, `widok.mjs`, `panel.mjs` |

Zasady dla plików wspólnych:

1. Moje nowe ekrany powstają w osobnych plikach `widok-…mjs`. Dostają zwykłe znaczniki (`section`, `h3`, `table`, `dl`, `form`) i istniejące klasy. Nie dodaję kolorów, typografii ani animacji.
2. Bloki, które Astra II może przebudować, mają stabilny atrybut `data-blok`. Zmieniaj w nich wygląd, kolejność i znacznik, ale zostaw atrybuty `data-*`, teksty przycisków i wywołania `api(...)`. Po nich próby poznają, że funkcja działa.
3. Obliczeń nie powtarzamy w warstwie wykresu. Jeśli wykres potrzebuje liczby, której nie ma w odpowiedzi, dopiszę ją w odpowiedzi.
4. Zmiana kształtu odpowiedzi podnosi numer wersji tego kontraktu i ma wpis w rozdziale 6.

## 2. Reguły wspólne

**Jednostki.** Dystans zawsze w metrach (liczba całkowita), czas w sekundach, tempo w s/km, prędkość w km/h, dzień jako `RRRR-MM-DD` w strefie Europe/Warsaw, chwila `utc` w milisekundach. Formatowanie po polsku: `10,5 km`, `4:35/km`, `1:02:30`.

**Brak danych.** `null` znaczy „nie wiadomo” i wyświetla się słowem albo kreską, nigdy zerem. `0` znaczy zmierzone zero. Pole pominięte znaczy „nie dotyczy tej osoby”.

**Zakres.** `{od,do}` pokazujemy jako „od–do”. Gdy `od===do`, jako jedną liczbę. Pole `pelne:false` znaczy, że suma jest dolną granicą: „co najmniej 11,6 km”.

**Błędy.**

| Kod | Znaczenie | Co widzi osoba |
|---|---|---|
| 400 | Zła treść | Przy polu, bez utraty tego, co wpisała |
| 401 | Sesja wygasła | Powrót do logowania |
| 403 | Brak roli albo zgody | Czego brakuje i kto może to zmienić |
| 404 | Wpis zniknął | Odśwież |
| 409 | Ktoś zapisał wcześniej albo dzień jest zajęty | „Zmieniło się na innym ekranie”, dane na nowo |
| 413 | Limit | Ile wolno |
| 428 | Funkcja czeka na zatwierdzoną zgodę | Informacja, bez pola formularza |
| 503 | Moduł wyłączony | Spróbuj później |

**Każdy ekran ma stany:** wczytywanie, pusto, dane, dane niepełne, brak uprawnienia, błąd, zapisywanie, zapisano. Zapis to `wersja` z odczytu plus treść, więc podwójne kliknięcie jest bezpieczne.

**Uprawnienia.** Trener widzi tylko podopiecznych i tylko zakresy, na które ma zgodę: `plan`, `treningi`, `odczucia`. Ponowna zgoda nie odsłania starszych wpisów. Ekran nie zgaduje uprawnień, pokazuje to, co przyszło.

## 3. Dane już dostępne

| Moduł | Ekran | Polecenie | Najważniejsze pola | Działania |
|---|---|---|---|---|
| Pulpit | Z0, Z1 | `tydzienPlanu`, `analiza`, `mojeStarty`, `treningi`, `mojKalendarz` | jednostki dnia, forma, najbliższy start, ostatni wpis | przejścia |
| Kalendarz, plan i wykonanie | Z5, Z6, T8, T9 | `tydzienPlanu {od?,cel?}` | `jednostki[]: id, data, typ, cel{metry,sekundy}, stan, wykonanie, historia, kandydaci` | `wlasnyTrening`, `przesunTrening`, `wykonanieTreningu`, `decyzjaWlasna`; trener `zlecBieg`, `decyzjaBiegu`, `kopiujBiegi` |
| Dziennik | Z7, T15 | `treningi {od?,cel?}` | `wpisy[]: dostawca, id, dzien, metry, czas, ruch, grupa, rodzaj, ocena, odpowiedzi` | `zapiszAktywnosc`, `ocenaTreningu`, `odpowiedzTreningu`, `rodzajBiegu` |
| Forma i analiza | Z11, T14 | `analiza {cel?}` | `forma{stan,dzis,seria[],braki}`, `tygodnie[]`, `profil`, `rekordy[]`, `prognozy[]`, `sygnaly[]` | `zapiszRekord` |
| Raport okresu | Z11, T16 | `raportOkresu {rodzaj,dzien,cel?}` | `okres`, `poprzedni`, te same pola po obu stronach | — |
| Generator | Z8 | `podgladPlanu`, `zapiszPlan` | podgląd przed zapisem | `cofnijPlan` |
| Starty i zawody | Z9, T7, T11 | `mojeStarty`, `kalendarzZawodow`, `statystykiStartow` | `starty[]`, `przygotowania[]`, `prognozy[]` | `zapiszStart`, `zapiszSie`, `zapiszWynik` |
| Profil sportowy | Z12, T13 | `profilSportowy` | wpisane przez osobę obok policzonych | `zapiszProfil…` |
| Żywienie | Z17, Z18 | `zywienie {data}`, `planPosilkow`, `listaZakupow` | porcje, sumy, cele | zapis, kopia, przepisy |
| Zespół | T2 | `panelTrenera {strona,grupa,od}` | `osoby[]: nazwa, zakresy, sygnaly[], tydzien`, `razem`, `grupy` | grupy, przejście do osoby |
| Poranny przegląd | T1 | `porannyBrief` | `planDzis`, `planWczoraj`, `uwaga`, `starty` | — |
| Warsztat | T4 | `warsztat`, `podgladWdrozenia`, `wdrozenia` | szkice, jednostki dni szkicu, kolizje | zatwierdzenie, cofnięcie |
| Notatki i bloki | T10 | `notatkiTrenera`, `blokiPlanu` | notatki widzi tylko trener | zapis, usunięcie |

Pełne kształty odpowiedzi stoją w próbach: `beta-plan-wykonanie.test.mjs`, `forma-analiza.test.mjs`, `panel-zespolu.test.mjs`, `coach-pro.test.mjs`, `samodzielny.test.mjs`, `zawody.test.mjs`.

## 4. Nowe dane

Kolumna „stan” mówi, czy pole już przychodzi z serwera. PLAN znaczy: nazwa i kształt ustalone, kod w drodze.

### 4.1 Trening ze strukturą (Z5, Z6, T4, T8) · DZIAŁA

Jednostka planu dostaje `budowa`. Podsumowanie i dane wykresu liczy `trening.mjs` (działa też w przeglądarce, bez zapytania).

```js
// 3 km spokojnie + 3 × (4 × 400 m po 78–80 s, 200 m truchtu), 3 min między seriami + 2 km schłodzenia
budowa: {kroki: [
  {rodzaj:'Spokojny', metry:3000},
  {powtorz:3, kroki:[{powtorz:4, kroki:[{rodzaj:'Interwał', metry:400, cel:{miara:'czas', od:78, do:80}}], przerwa:{rodzaj:'Trucht', metry:200}}], przerwa:{rodzaj:'Przerwa', sekundy:180}},
  {rodzaj:'Schłodzenie', metry:2000}]}

podsumuj(budowa, {prog, spokojne, waga}) → {
  dystans:  {od:11600, do:11600, pelne:true},
  czas:     {od:1296, do:1320, pelne:false, bez:['Spokojny 3 km','Trucht 200 m','Schłodzenie 2 km']},
  glowna:   {dystans:{od,do,pelne}, zPrzerwami:{od,do,pelne}, czas:{od,do,pelne}},
  powtorzen:12, odpoczynek:{od:360,do:360,pelne:false}, obciazenie:null, szacunek:null }

segmenty(budowa) → [{rodzaj, rola, metry, sekundy, szerokosc, umowna, poziom, poziomZRodzaju, miejsce:[[2,3],[1,4]], etykieta, …cel}]
```

`szerokosc` (0–1, suma 1) to udział do narysowania. Gdy brakuje czasu choć jednej części, wszystkie szerokości są umowne (`umowna:true`). `poziom` (0–5) to wysokość słupka. Gdy trener nie zadał intensywności, wysokość wynika z rodzaju kroku i jest oznaczona `poziomZRodzaju:true`. `null` znaczy „nie wiadomo”: rysuj fakturą, a nie zerową wysokością. `miejsce` to numer powtórzenia od zewnątrz: `[[2,3],[1,4]]` czytaj „seria 2 z 3, powtórzenie 1 z 4”.

Na ekranie: `[data-blok=budowa]` to edytor, `[data-blok=trening]` podgląd, a każda część w liście ma `data-rola`, `data-poziom`, `data-szerokosc`. Wykres możesz zbudować z tych atrybutów albo wprost z `segmenty()`.

### 4.2 Zespół trenera (T2) · PLAN

`panelTrenera {szukaj, sortuj, filtry, …}` → osoba ma dodatkowo `ulubiony`, `etykiety[]`, `kontakt:{dzien,skad}|null`, `start:{nazwa,dzien,metry}|null`, `realizacja:{wykonane,doDzis}|null`. Sortowanie: `uwaga`, `nazwa`, `kontakt`, `start`, `realizacja`. Filtry: `ulubieni`, `bezPlanu`, `czeka`, `start`, `cisza`, oraz etykieta.

### 4.3 Zmiana wielu treningów (Z5, T8) · PLAN

`podgladZmiany` → lista „przed / po” i konflikty. `zatwierdzZmiane` zapisuje, `cofnijZmiane` cofa całość. Ekran ma zawsze pokazać podgląd przed przyciskiem zatwierdzenia.

### 4.4 Kalendarz okresu (Z5, T8) · PLAN

`kalendarzOkresu {od,do}` → `dni[]: {dzien, jednostki, wykonane, metry, start, niedostepny}`, `tygodnie[]`, `miesiace[]`, `bloki[]`, `dostepnosc[]`. Te same dane dla miesiąca, roku, bloku i przygotowań do startu.

### 4.5 Szczegóły treningu i sprzęt (Z7, Z12) · PLAN

`szczegoly: {odmiana, nawierzchnia, pogoda{temperatura,opis}, zawody, sprzet[], technika}` przy wpisie dziennika. `sprzet[]: {id, rodzaj, nazwa, metry, limit, stan:'dobry'|'zbliża się'|'po limicie'}`.

### 4.6 Centrum startu (Z9, T11) · PLAN

`centrumStartu {id}` → `priorytet:'A'|'B'|'C'`, `miedzyczasy[]: {metry, sekundy, tempo}`, `punkty[]`, `zywienie[]`, `wyposazenie[]`, `raport:{zalozenie,wykonanie}`.

### 4.7 Siła (Z7) · PLAN

`silownia` → `cwiczenia[]`, `zestawy[]`, `sesje[]: {dzien, pozycje[]: {cwiczenie, serie[]: {powtorzenia, kg, rir}}}`, `rekordy[]`.

### 4.8 Wskaźniki sportowe (Z11, T14) · DZIAŁA

`analiza` → `wskazniki: {progowe, strefy, rozklad, regularnosc}`. Każdy ma `stan`. „policzone” niesie liczby, „za mało danych” ma `{jest, trzeba, czego}`, „za długie okrążenia” nie ma liczb. Zdania do każdego stanu są w `widok-nauki.mjs`, metody w `SPORT-SCIENCE.md`.

```js
progowe: {stan:'policzone', od:246, do:248, tempo:247, zrodlo:{dystans:'10 km', czas:2400, dzien, skad}}   // s/km
strefy:  [{strefa:1, szybciej:319, wolniej:null}, … {strefa:5, szybciej:null, wolniej:245}]                 // granice w s/km
rozklad: {stan, od, do, biegow, bezRodzaju, sekundy:{lekko,srednio,mocno}, procent:{lekko:86,srednio:7,mocno:7}}
regularnosc: {stan, tygodni, aktywnych, dniTygodnia, przerwa}
```

Bloki: `[data-blok=wskazniki]` w Formie i analizie, `[data-blok=przebieg]` pod pomiarami biegu ciągłego.

## 5. Dane syntetyczne do projektowania

Nie potrzeba kont ani serwera. Serwer próbny z odtwarzalnymi osobami: `node one/convergence/proba-serwer.mjs`. Budowę treningu można liczyć wprost w przeglądarce z `trening.mjs`. Wszystkie nazwiska w próbach są zmyślone.

## 6. Zmiany kontraktu

| Wersja | Co |
|---|---|
| 1 | Pierwsze wydanie. Rozdział 3 działa, rozdział 4 to ustalone kształty |
| 2 | Trening ze strukturą i wskaźniki działają. W celu kroku pole nazywa się `miara` (było `typ`). `glowna` niesie przedziały, a `miejsce` zastąpiło `seria` i `powt` |
