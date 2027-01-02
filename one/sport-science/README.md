# The Science of Running (`one/sport-science/`)

Zaplecze analityczne BiegaMy dla zawodnika, trenera i Wiesława. One używa z tego katalogu pięciu plików; reszta to laboratorium, testy i odbiór. Dane w demonstratorze i testach są wyłącznie zmyślone.

**Zacznij tutaj:** `MAPA-SILNIKA-SPORTOWEGO.md` (co jest w One), `kontrakt-koncowy.json` (jedyny obowiązujący kontrakt), `dostawa-odznaki/INSTRUKCJA.md` (łatki), `SPORTS-BRAIN-8.md` (raport). Plik z napisem „Zastąpiony” albo „Zapis historyczny” na górze nie jest instrukcją.

**Zasada:** wzory sportowe zostają tam, gdzie już są w One. Ten moduł je zestawia, dopisuje do każdej liczby źródło, jednostkę, zakres dat i kompletność, i dokłada tylko to, czego One nie miał. Lista „skąd co pochodzi” jest w `METODY.md`.

| Plik | Co robi |
|---|---|
| `dziennik.mjs` | Dziennik, z którego wolno liczyć: poprawki (wersje), usunięcia, duplikaty, ten sam bieg z dwóch źródeł, dzień miejscowy. Kształt liczby (`fakt`). Rozróżnienie: bieg, zawody, bieżnia, stadion, spacer, World, inne. |
| `statystyki.mjs` | Dowolny okres: dzień, tydzień, miesiąc, sezon (od 1 listopada), rok, własny zakres. Porównania okresów i sezonów. Plan kontra wykonanie. Strefy. Wiarygodność. |
| `obciazenie.mjs` | Obciążenie krótko- i długoterminowe, świeżość, monotonia, zmiany objętości, regularność, bloki, przerwy, regeneracja wpisana przez zawodnika, sygnały. |
| `wydolnosc.mjs` | Trend wydolności, tempo wobec tętna, dryf, ekonomia, długość kroku, tempo progowe, prognozy na 1, 3, 5, 10 km, półmaraton i maraton z przedziałem i odmową. |
| `odcinki.mjs` | Interwały: każde powtórzenie i przerwa, cel, stabilność, pierwsze kontra ostatnie, tętno w przerwie, podobne jednostki, trening niedokończony. |
| `plan.mjs` | Rozliczenie planu (RC XV): realizacja jednostek i realizacja dystansu osobno; czas odcinków, przerw i całego treningu osobno. |
| `kontrakt-obliczen.mjs` | Kontrakt obliczeń dla Wiesława: wzór, jednostka, zaokrąglenie i odmowa każdej liczby. |
| `trener.mjs` | Warsztat trenera (RC XIV): jeden trening dla wielu osób, ocena odcinków wobec planu, porównanie 2–4 osób, zestawienie grupy, progi indywidualne, stan danych. |
| `intervals.mjs` | Adapter pól Intervals.icu (bez sieci, bez synchronizacji) i rekomendacje. |
| `wieslaw.mjs` | Kontrakt dla Wiesława: siedem pytań, porty Cloud III, prezentacja sezonu. |
| `most.mjs`, `centrum.mjs` | Most do kart i prezentacji My Running Story; zestaw danych demonstratora. |
| `dane-probne.mjs` | Czterech syntetycznych zawodników (188–413 dni historii) i grupa dowolnej wielkości. |
| `egzamin/` | Niezależny kalkulator referencyjny w Pythonie (`wzorzec.py`), jego wynik (`wzorzec.json`) i odpowiedzi modułu w tym samym kształcie. |
| `przyklady/` | Syntetyczne przykłady kontraktów dla Astry II i Cloud III (JSON). |
| `demo/`, `sport-science.css` | Demonstrator centrum analiz. |
| `odbior/`, `galeria/` | Odbiór w Chromium i zrzuty. |

## Sports Brain VII i VIII

| Plik | Co robi |
|---|---|
| `odbior/generuj-sb8.mjs` | Mapa silnika, macierz metod i kontrakt końcowy, z dowodem w kodzie One. |
| `przypadki-pomiaru.mjs`, `odbior/droga-pomiaru.mjs` | 31 przypadków „jeden wysiłek, jeden wynik” na prawdziwej bramce One. |
| `zgodnosc-ekranow.test.mjs` | Te same liczby w dzienniku, u trenera, w odznakach i u Wiesława, także po cofnięciu zgód. |
| `odbior/dziesiec-lat*.mjs`, `.py` | 500 osób przez dziesięć lat i niezależny rachunek w Pythonie. |
| `odbior/audyt-korekt.mjs` | Co się zmienia po poprawce jednego treningu. |
| `pochodzenie-kilometra.mjs` | Skąd jest każdy metr roku. |
| `wyjasnienie-zmiany.mjs`, `demo/wyjasnienie.html` | Propozycja ekranu „Dlaczego mój wynik się zmienił”. |

## Sports Brain V (Fair Play)

Jeden wysiłek, wiele pomiarów; zapis oddzielony od dopuszczenia do rekordów i klasyfikacji; źródło liczby w rozmowie. Raport: `SPORTS-BRAIN-5.md`; specyfikacja: `ZASADY-FAIR-PLAY.md`; kontrakt 1.4.7: `kontrakt-fair-play.json`.

Audyt 144 odznak starego BiegaMy: `ODZNAKI-AUDYT.md`, dane `audyt-odznak.json`.

Odznaki według daty aktywności i dostawa dla dziewięciu odznak: `SPORTS-BRAIN-6.md`, łatki i instrukcja `dostawa-odznaki/`, silnik `odznaki-okresy.mjs`, wyłączone propozycje `odznaki-z-biegow.mjs`, tabela 26 odznak `ODZNAKI-OKRESOWE.md`, kontrakt `kontrakt-odznaki.json`.

## Sports Brain IV

| Plik | Co robi |
|---|---|
| `dobor-model.mjs`, `cechy-doboru.mjs`, `wagi-doboru.json` | Dobór narzędzi do pytania z nauczonych wag, bez modelu językowego. Zastępuje pierwszy wybór ze słownika `dobor.mjs`. |
| `zdarzenia-danych.mjs` | Co przestaje być prawdą po późnym imporcie, korekcie, zmianie zgody albo klubu. |
| `pomiary.mjs`, `ZASADY-POMIARU.md` | Zasady dla kilku pomiarów jednego biegu, przyjęte przez Dyrektora, i opis wdrożenia. |
| `kontrakt-sports-brain-4.json` | Kontrakt dla Cloud III, generowany z kodu (`odbior/generuj-sb4.mjs`). |
| `odbior/bank-sb4/` | Bank pytań: zbiory robocze i dwa zamrożone, skróty plików, pomiary. |
| `SPORTS-BRAIN-4.md`, `ODBIOR-1.4.6-NOMINACJA.md` | Raport etapów i odbiór nominacji. |

## Uruchomienie

```bash
node one/sport-science/demo/serwer.mjs
```

Adres: `http://127.0.0.1:8791/sport-science/demo/index.html`. Parametry: `z` (ola, marek, ewa, piotr), `karta`, `widok` (prosty, pelny), `skala`, `miara`, `sesja`, `prez`, `od`, `do`.

```bash
node --test one/sport-science/sport-science.test.mjs one/sport-science/trener.test.mjs one/sport-science/plan.test.mjs
```

```bash
node one/sport-science/odbior/przegladarka.mjs
```

```bash
python3 -I one/sport-science/egzamin/wzorzec.py dane.json > wzorzec.json
```

## Stan

- Testy: 37 (19 nauka, 11 trener, 7 plan i kontrakt obliczeń). Egzamin własny: ponad 600 liczb zgodnych z kalkulatorem referencyjnym.
- Odbiór w przeglądarce: 193 sprawdzenia w emulacji (1366 × 584, 360 × 800, CPU ×6). To nie jest odbiór telefonu.
- Ograniczenia i otwarte sprawy: `METODY.md` (ostatni rozdział) i `INTEGRACJA.md`.

## Jednostki odcinka (RC XVII-03–05)

`jednostki.mjs`: mile, prędkości, bieżnia, tempo na 100 m i okrążenie, okrążenia, złe jednostki i dokładna prezentacja dystansu, liczone przez port obliczeń One. Kontrakt, propozycja łatki i wyniki prób: `KONTRAKT-JEDNOSTKI.md`.

## 1.4.5 Every Number Matters

- `jednostki.mjs`: doszły `przeliczenie` (tempo z czasu, mile, kilometry, prędkości; bez danych osoby) i `tempoTreningu` (trening z niepełnym pomiarem).
- `odbior/macierz-rc17.mjs`: niezależna macierz 68 przypadków granicznych; `odbior/przebieg-rc17.mjs` puszcza ją przez rozmowę na wskazanej kopii wydania.
- `odbior/niepelne-rc17.mjs`, `odbior/brak-lap.mjs`: próby niepełnych pomiarów i pliku FIT bez LAP.
- `RAPORT-1.4.5-EVERY-NUMBER-MATTERS.md`: BEFORE/AFTER. `REKOMENDACJA-BRAK-LAP.md`: rekomendacja dla integratora.

## Kalkulator sportowy Wiesława

- `kalkulator.mjs`: funkcje dla modelu językowego (tempo, czas, dystans, przeliczenia, międzyczasy, okrążenia, interwały, prognoza, plan kontra wykonanie, statystyki, rekordy, obciążenie, niepełne i sprzeczne pomiary). Model wybiera funkcję, liczby liczy silnik.
- `kalkulator-kontrakt.json`, `przyklady/kalkulator-przyklady.json`: kontrakt i przykłady; odtwarza je `node odbior/generuj-kalkulator.mjs`.
- `KALKULATOR-WIESLAWA.md`: dokument integracyjny i wyjaśnienie rozbieżności 10 km w 46 minut i 40 sekund.

## Odbiór FINAL 1.4.5 i podłączenie do One Button

- `ODBIOR-1.4.5-FINAL.md`: niezależny odbiór sportowy `9ed3b0cb…` (macierz, przerwy w staniu, czas słowami, niepełna realizacja).
- `odbior/postoje-145.mjs`, `odbior/realizacja-145.mjs`: próby przerw w staniu i niepełnej realizacji; macierz ma grupę K.
- `KONTRAKT-REALIZACJA.md`, `przyklady/realizacja-5-z-8.json`: wykonanie jednostki a realizacja dystansu.
- `one-button.mjs`, `PODLACZENIE-ONE-BUTTON.md`: kalkulator w rozmowie jednym przyciskiem, z kontrolą argumentów i wypowiedzi.

## 1.4.6 The Sports Brain

- `ocena.mjs`: ocena wykonania jednostki (częściowo, wykonany, ponad plan) i porównanie wartości dokładnych; bez zależności.
- `kalkulator.mjs` (kontrakt v2): `porownaj`, `przewyzszenia`, `ocena_wykonania`, wątek obliczeń i `dopowiedz`.
- `one-button.mjs` (kontrakt v2): port tekstowy `odpowiedz(tekst,{watek})` z dopowiedzeniami i odpowiedziami na pytania zwrotne.
- `jednostki.mjs`: sekundy bez minut, liczebniki słowami, dwa odcinki w jednym pytaniu, dystans z czasu i tempa.
- `KONTRAKT-NARZEDZI-1.4.6.md`: kontrakt dla Cloud III. `ODBIOR-1.4.6.md`, `odbior/macierz-146.mjs`: niezależna macierz odbiorowa.

## 1.4.6 Trust the Numbers

- `dane-wieslawa.mjs`, `wieslaw-dane-kontrakt.json`, `KONTRAKT-DANYCH-WIESLAWA.md`: kontrakt danych dla Wiesława (tematy, dopytania, zasady, progi).
- `kalkulator.mjs`: `wyjasnij_jednostke` („dlaczego akurat to?”), `dopowiedz` z `wzgledne` („a gdybym pobiegł wolniej?”) i `korekta`.
- `one-button.mjs`: te same dopytania i korekty w porcie tekstowym.
- Macierz odbiorowa ma 116 przypadków, w tym wartości progowe z RC XIX i 5 km z 8 km.


## Sports Brain II (Know Your Athlete)

Raport integracyjny: [`SPORTS-BRAIN-2.md`](SPORTS-BRAIN-2.md). Wzory i źródła: [`WIARYGODNOSC.md`](WIARYGODNOSC.md). Kontrakty: `kontrakt-sports-brain-2.json`.

| Plik | Rola |
|---|---|
| `rozmowa.mjs` | rejestr obliczeń i narzędzia rozmowy wieloturowej |
| `profile.mjs`, `stan-wiedzy.mjs` | profile syntetyczne i stan wiedzy o zawodniku |
| `poziomy.mjs` | odpowiedź krótka, normalna i szczegółowa ze śladem liczb |
| `metody.mjs` | rejestr wzorów, źródeł i ograniczeń |
| `pakiet.mjs` | minimalny pakiet dla modelu, zgody, filtr historii |
| `odbior/wzorzec-sb2*.py` | niezależne oczekiwania (Python) |

## Sports Brain III (The Coach Who Knows Why)

Analiza całego sezonu: `sezon.mjs` (siedem narzędzi `sezon_*`), 24 profile z pełnym sezonem (`profile-sezon.mjs`), ograniczenie pakietu narzędzi (`dobor.mjs`).
Raport, zgłoszenia i kontrakty: `SPORTS-BRAIN-3.md`, `kontrakt-sports-brain-3.json`.

```bash
node --test one/sport-science/sports-brain-3.test.mjs
node one/sport-science/odbior/odbior-sb3.mjs
node --expose-gc one/sport-science/odbior/obciazenie-500.mjs
node one/sport-science/odbior/generuj-sb3.mjs
```

## Sports Brain III (A Year With Your Coach)

Analiza wielomiesięczna i wieloletnia. Raport: `SPORTS-BRAIN-3-ROK.md`; kontrakt dla Cloud III: `kontrakt-sports-brain-3-lata.json`.

- `okresy.mjs` — rok, sezon od 1 listopada, tydzień ISO, ostatnie N dni, zamknięcie okresu, najlepsze wyniki okresu.
- `lata.mjs` — `okres_podsumowanie`, `lata_porownanie`, `lata_regularnosc`, `lata_strata`, `lata_wolniej`, `lata_rekord`, `lata_postep`; cztery rodzaje twierdzeń.
- `pamiec-wynikow.mjs` — ponowne użycie wyników z unieważnianiem po korekcie i zmianie zgody.
- `profile-lata.mjs`, `przypadki-czasu.mjs` — 27 dwuletnich historii i 21 ręcznych dzienników (dane zmyślone).
- `odbior/wzorzec-sb3-czas.py`, `odbior/wzorzec-sb3-lata.py` — niezależne wzorce; `odbior/zgodnosc-sb3.mjs` — zgodność podsumowań z One.

## Analiza jednego biegu

Najnowsza dostawa: `RUNNING-SCIENTIST.md` i `dostawa-scientist/`.

Od czego zacząć: `SPORTS-BRAIN-ANALIZA-BIEGU.md`. Do obejrzenia: `DEMONSTRATOR.html`. Do wgrania: `INTEGRACJA-ANALIZA-BIEGU.md` i `dostawa-x/17-analiza-biegu.patch`.

Kontrakty: `KONTRAKT-ANALIZA-TRENINGU.json`, `KONTRAKT-WIESLAW.md`, `KONTRAKT-MAPA-REPLAY.md`. Dowody: `RAPORT-BEFORE-AFTER.md`, `PRZYKLADY-ANALIZ.md`, `PYTANIA-PO-POLSKU.md`, `WIARYGODNOSC-POMIAROW.md`, `WERYFIKACJA-NAUKOWA.md`, `WYDAJNOSC-I-KOSZTY.md`.

```bash
node --test one/sport-science/sports-brain-10.test.mjs one/sport-science/panel-biegu.test.mjs
python3 one/sport-science/egzamin/biegi-wzorzec.py <plik z egzamin/biegi-dane.mjs>
node one/sport-science/egzamin/demonstrator.mjs <katalog one z łatką 17>
```
