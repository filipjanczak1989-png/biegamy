# THE REAL WIESŁAW V • A FRIEND WHO REMEMBERS

Kontynuacja ONE BUTTON IV (`871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f`) i dostawy głosu (`1106241dba1abaae9c9e369143dc29b7fe3f0d0b`, opis w `GLOS.md`). Wszystko w `wieslaw-lab/`.

Każdy wynik niżej pochodzi z atrapy dostawcy, atrap mikrofonu i lektora oraz Chromium na Linuksie. **Żywy Haiku, fizyczny mikrofon, głosy Windows i pamięć podręczna dostawcy nie były uruchamiane.** Test mówi, co kod wysyła do modelu i co robi z jego odpowiedzią. Nie mówi, jak dobrze rozmawia żywy model.

## PRZED i PO

| Sprawa | Przed (IV `871b44ff`) | Po |
|---|---|---|
| Odpowiedź na wiadomość wpisaną | tylko na ekranie | trzy tryby; w dwóch czytana głosem (`GLOS.md`) |
| W4-02: sieć znika, gdy tura czeka | jedno wywołanie modelu | zero; potwierdzenie obecności do 500 ms, bez opóźniania tury |
| ZG-01, W4-01: tura unieważniona | „Myślę…” do odświeżenia | widok wraca do gotowości |
| Jeden mikrofon na profil, wielokrotny STOP, brak samowznowienia | częściowo | w kodzie i w próbie 31/31 |
| „Ile przebiegłem w zeszłym roku / sezonie / w 2026?” | liczby bieżącego tygodnia | okres nazwany i policzony przez Sports Brain II |
| „Nie, mój rekord to 47:40” | szło do modelu albo do pamięci jako fakt | odpowiedź lokalna; pamięć rekordów nie przyjmuje |
| „Poprawka, pracuję teraz w…” przy kilku podobnych wpisach | poprawiała inny wpis albo żaden | poprawia wpis zaczynający się tym samym znaczącym słowem |
| Liczby, warianty „co gdyby”, poprawki liczb | kalkulator 1.4.6, bez rejestru | Sports Brain II `249da528`: rejestr, poprawka zastępuje wynik, pytania uzupełniające |
| Liczba z dziennika przytoczona w rozmowie po cofnięciu zgody sportowej | zostawała w historii jako słowa rozmówcy | tura zasłonięta; gdy stoi w bieżącym pytaniu, model nie jest wołany |
| Charakter | `dna-2` | `dna-3`: ironia, wysłuchanie, pożegnanie, niezgoda mimo nalegań, bez powrotów do treningu |
| Tokeny wejścia, rozmowa trzymiesięczna, bez pamięci podręcznej | 1 049 699 znaków | wariant `zwiezla`: 708 774 znaki, **−32,5%** |
| Testy modułu | 362 | 428 |

## Etap I: głos

Opis, instrukcja diagnostyczna i kroki próby sprzętowej są w `GLOS.md`. Stan na ostatecznym kodzie: próba głosu 31/31 (trzy tryby, test lektora, diagnostyka, dwie karty, sześć STOP naraz, utrata sieci, zmiana konta w trakcie odczytu), widok Alive III 23/23, widok III 22/22.

## Etap II: pamięć, 365 dni

`regresja-rc/rok-znajomosci.test.mjs`, warianty `dluga` i `zwiezla`, 375 dni z restartami procesu:

- fakty zatwierdzone („zapamiętaj”) i poprawione są w żądaniach w dniu 365; wpis wywnioskowany z rozmowy wygasa po 90 dniach;
- zmiana celu, pracy i pory biegania zastępuje starą wersję; stara nie wraca w kontekście ani w historii;
- zdanie sprzeczne z odwołaną deklaracją („przecież zawsze mówiłem o maratonie”) nie wskrzesza jej w kontekście;
- zmyślone wspomnienie w odpowiedzi atrapy jest odrzucane;
- „zapomnij o…” usuwa fakt ze wszystkich późniejszych żądań, także po restarcie;
- cofnięcie zgody na wspomnienia działa na kontekst i na historię;
- zgłoszenie bólu kolana otwiera ochronę; pięć zdań (w tym pytanie, żart, przypuszczenie) jej nie zdejmuje, restart i dziesięć dni też nie; zdejmuje przycisk. Sygnał zdrowotny nie trafia do modelu ani do pamięci. Reguły ochrony są bez zmian;
- konta Filipa i Kasi się nie mieszają.

**RC XXIII-01 i XXIII-02 na nowych wariantach:** osiem trybów narzędzia Wicedyrektora bez zmian wypada jak w IV (sondy 6/6, 6/6, 6/6, obca 0/6). Nowe warianty w 30 rozmowach niżej: cofnięcie zgody sportowej, zgody na wspomnienia i całej zgody **w środku tury**, przed północą i po niej, z liczbą z dziennika przytoczoną własnymi słowami.

### RC XXVI: 30 rozmów przez zmianę roku

Każda zaczyna się 31 grudnia 2026 wieczorem i kończy 1 stycznia 2027 po restarcie. Sześć tematów po pięć wariantów, na przemian `dluga` i `zwiezla`. Test czyta dokładne żądania do atrapy (instrukcję, historię, streszczenia, blok kontekstu). **30/30.**

| Temat | Co jest sprawdzane |
|---|---|
| „wczoraj” | po północy to 31 grudnia; „w tym roku” to rok 2027 do dziś |
| zeszły sezon, zeszły rok, „w 2026” | sezon nie zmienia się o północy; „zeszły rok” 31 grudnia to 2025, 1 stycznia 2026 |
| zmiana celu | nowy cel w żądaniu; stary tylko tam, gdzie rozmówca sam go odwołuje |
| korekta rekordu | nie idzie do modelu, nie trafia do pamięci, rekord w One bez zmian |
| zapomnienie faktu | fakt nie stoi w żadnym późniejszym żądaniu, także po restarcie |
| cofnięcie zgody w środku tury | odpowiedź z tej tury przepada; liczba z dziennika i wspomnienie nie stoją w żadnym późniejszym żądaniu |

## Etap III: charakter `dna-3`

W instrukcji: wysłuchanie bez rad i bez sportu, ironia i żart nie dosłownie, niezgoda mimo nalegań, przyznanie się do pomyłki, brak powrotów do treningu, różne początki. Zakazy udawania wspomnień i przeżyć oraz zasady zdrowotne stoją bez zmian we wszystkich trzech instrukcjach (test to sprawdza).

W kodzie, niezależnie od modelu (`dusza/charakter.test.mjs`):

| Sytuacja | Uwaga dla modelu | Kontrola odpowiedzi |
|---|---|---|
| ironia („no pięknie, znowu leje”) | „to może być ironia, nie gratuluj” | gratulacje na wejściu wypadają |
| zły dzień („ciężki dzień”, „mam dość”) | „może chcieć być wysłuchany: krótko, bez rad i bez sportu” | gratulacje na wejściu wypadają |
| pożegnanie („wystarczy na dziś”) | „jedno zdanie, bez pytania” | pytania wypadają |
| pogawędka nie o bieganiu | — | końcowe pytanie wracające do treningu wypada |
| powtórzone wtrącenie na początku („No,”, „Wiesz,”) | — | wypada; „Nie zgodzę się,” i „Masz rację,” zostają |
| trzecie pytanie z rzędu, formułki, pochlebstwo, zmyślone wspólne przeżycie | jak w IV | jak w IV |

Rozpoznanie sygnałów jest słownikowe. Ironii bez znanych zwrotów kod nie zauważy; wtedy zostaje sama instrukcja i ocena żywego modelu.

## Etap IV: Sports Brain II

Kopia modułów Cloud II `249da52801bcd8d68c9e78c6779d12c41f0a5a0a` z sumami kontrolnymi w `sports-brain-2/`, most `sports-brain/most2.mjs`. Niczego nie liczę sam: obliczenia robi `krok()` i kalkulator Cloud II, zdania układa jego `poziomy.mjs`.

- Rejestr obliczeń stoi obok rozmowy. „A gdybym pobiegł trochę wolniej?” kończy się pytaniem „o ile?”, odpowiedź „o 10 sekund” trafia do wariantu. „Nie, 12 km” zastępuje poprzedni wynik. „A na stadionie?” odnosi się do ostatniego.
- Głosem idzie poziom krótki (do 160 znaków), tekstem normalny.
- Brak danych jest nazwany: plan bez autora nie jest „planem trenera”, bieg bez oznaczenia nie jest startem. Pola `autor` w danych planu most nie wymyśla; przekaże je, gdy One je poda.
- „Jakie masz dane o moich biegach?” odpowiada stan wiedzy: co jest, co częściowo, czego nie ma.
- Rok kalendarzowy, ostatnie 365 dni i sezon od 1 listopada (definicja z RC XXVI): most podaje tylko granice dat, liczy `statystyki` Cloud II, odpowiedź nazywa okres i mówi, od kiedy jest dziennik.
- Kontrola wysyłki Cloud II jest ostatnim zamkiem przed modelem. Filtr historii według aktualnych zgód robi pamięć (jak w IV); `filtrujHistorie` Cloud II jest wystawiony i przetestowany dla przyszłej pętli narzędzi.
- Pętla narzędzi żywego modelu (`krok`, `pakietDlaModelu`, `dobierzNarzedzia`, `INSTRUKCJA`) jest w moście gotowa i przetestowana na atrapie, ale serwer jej nie włącza: pytania o liczby idą drogą lokalną, bez modelu. Włączenie wymaga próby z kluczem.

RC XXVI `567ec030`: blok dla Cloud III wykonany wyżej. Wzorzec roku, tygodnia ISO i sezonu należy do Cloud II; gdy go dostarczy, granice okresów w `okresRoczny` trzeba z nim porównać.

## Etap V: koszty

Wszystko policzone z tekstów żądań do atrapy. Ceny Haiku 0,10 i 0,50 USD za milion tokenów, 2,2 znaku na token, 60 tokenów odpowiedzi (założenia w wynikach).

**Bez pamięci podręcznej (policzone).** Rozmowa syntetyczna, trzy miesiące, 162 wywołania, sondy pamięci 29/30 w każdym wariancie poza `krotka`:

| Wariant | Znaki wejścia | Wobec IV `dluga` | Koszt USD | Wobec IV |
|---|---|---|---|---|
| IV `dluga` (`dna-2`) | 1 049 699 | — | 0,05257 | — |
| `dluga` (`dna-3`) | 1 143 335 | +8,9% | 0,05683 | +8,1% |
| `oszczedna` | 936 186 | −10,8% | 0,04741 | −9,8% |
| **`zwiezla`** | **708 774** | **−32,5%** | **0,03708** | **−29,5%** |

Skąd redukcja: instrukcja 2978 znaków zamiast 4469 (instrukcja to około 70% wejścia), krótsze etykiety bloku kontekstu, dwie ostatnie wymiany zamiast całego okna przy zmianie tematu. Limity pamięci trwałej są te same. Koszt spada mniej niż tokeny wejścia, bo odpowiedzi są tej samej długości. Charakter `dna-3` wydłużył instrukcję pełną o 578 znaków; dlatego `dluga` jest droższa niż w IV.

Narzędzia selektywne: dziś model nie dostaje żadnych definicji narzędzi (liczby idą lokalnie), więc tu nie ma czego ciąć. Dla przyszłej pętli narzędzi dobór Cloud II zmniejsza zestaw według pytania; test sprawdza, że nie idzie cały.

**Koszt jednej sesji** (jedna wymiana co 40 s, każda do modelu, czyli górna granica):

| Sesja | `dluga` bez cache | `zwiezla` bez cache | `zwiezla` z cache (prognoza) |
|---|---|---|---|
| 5 min | 0,0024 | 0,0016 | 0,0008 |
| 15 min | 0,0075 | 0,0049 | 0,0023 |
| 30 min | 0,0155 | 0,0103 | 0,0050 |
| 60 min | 0,0321 | 0,0214 | 0,0106 |

**Miesięcznie, wariant `zwiezla`, jedna sesja dziennie na osobę, 30 dni, USD: bez cache / z cache (prognoza)**

| Sesja | 2 osoby | 10 | 100 | 500 | 1000 |
|---|---|---|---|---|---|
| 5 min | 0,10 / 0,05 | 0,48 / 0,23 | 4,75 / 2,32 | 23,76 / 11,58 | 47,52 / 23,16 |
| 15 min | 0,29 / 0,14 | 1,47 / 0,68 | 14,72 / 6,83 | 73,61 / 34,14 | 147,21 / 68,28 |
| 30 min | 0,62 / 0,30 | 3,09 / 1,50 | 30,95 / 15,01 | 154,72 / 75,03 | 309,45 / 150,06 |
| 60 min | 1,28 / 0,64 | 6,41 / 3,18 | 64,13 / 31,81 | 320,64 / 159,03 | 641,28 / 318,06 |

Te same tabele dla `dluga` i `oszczedna` są w `wyniki/wieslaw-5/koszty-sesji.json`. Prognoza z pamięcią podręczną zakłada próg 512 tokenów, pięć minut życia wpisu, odczyt za 0,1 i zapis za 1,25 ceny wejścia; żadnego z tych założeń nie potwierdzono na żywo. Drugi czytnik ochrony, gdy jest włączony, to osobne wywołania i nie jest tu liczony.

**Domyślny wariant zostaje `dluga`.** `zwiezla` uruchamia `--wariant zwiezla` (albo `Haiku.ps1 -Wariant zwiezla`). Czy krótsza instrukcja nie pogarsza rozmowy, rozstrzygnie dopiero próba żywego Haiku na identycznych scenariuszach; to decyzja Dyrektora.

## Etap VI: dostawa

### Kontrakt dla Astry II

Bez zmian wobec `GLOS.md` (przełącznik trybu, `przepadla`, `mowienie` poza sesją, test lektora, nowe powody wstrzymania). Dochodzi:

1. Odpowiedź niesie `diag.kod`. Nowy kod `wysylka`: model nie został wywołany, bo w pytaniu stoi liczba z dziennika bez zgody sportowej. Widok może pokazać `diag.powod`.
2. Źródło odpowiedzi liczbowej to teraz `Sports Brain II Cloud II • <narzędzie>` w `evidence.source`.
3. Stan `dopytaj` (pytanie uzupełniające kalkulatora) przychodzi jak zwykła odpowiedź lokalna; następna wypowiedź rozmówcy jest odpowiedzią na nie. Widok nie musi nic robić.

### Odbiór dla Astry III

Zestaw `check146/iv/iii/check.py` z `9116ad77` na `a90b0c1a`: HTTP 11/11. Bez zmian w zestawie przeglądarka i zdarzenia mowy przerywają się na próbie „czytnik × utrata sieci” (7 i 2 zaliczone przed przerwaniem). Z jedną adaptacją atrapy opisaną w `GLOS.md`: 27/27 i 12/12. Dzienniki obu przebiegów w `wyniki/wieslaw-5/astra3/`. Prośba o niezależne potwierdzenie i decyzję w sprawie atrapy bez zmian.

### Pliki testowe, które nie ruszały

`kontrola5/one.test.mjs` i `pakiet-1.4.4/{objawy,porownanie,zapisy,zaprzeczenia}.test.mjs` to porównania z zamrożonym One. Wymagają zmiennej `ONE` wskazującej pełną kopię repozytorium One (z katalogiem `supabase/migrations`); bez niej import ma adres „undefined” i plik pada przed pierwszym testem. Nie są zepsute: z kopią `9ed3b0cb` przechodzi 120/120 (`wyniki/wieslaw-5/testy-piec-plikow-z-ONE.txt`). Polecenia są w `GLOS.md`. Innych nieuruchamiających się plików nie ma.

### Paczka Windows

`Start-Wieslaw.cmd` (widok Alive III), `Start-Glos.cmd` (trzy tryby, test lektora, diagnostyka). Bez klucza i bez kosztów.

## Ograniczenia

1. Jakość rozmowy żywego Haiku na `dna-3` i na instrukcji zwięzłej jest nieznana. Symulator nie jest jej dowodem.
2. Redukcja kosztu bez pamięci podręcznej to 29,5% wobec IV, czyli tuż pod progiem 30%; tokeny wejścia 32,5%. Wobec obecnej `dluga` (z `dna-3`) to 34,8% kosztu i 38,0% tokenów.
3. Prognoza z pamięcią podręczną jest niepotwierdzona. W wariancie `zwiezla` okno zależne od tematu wyłącza się, gdy pamięć podręczna jest włączona, bo zmienia początek żądania.
4. Fizyczny mikrofon, głośnik, głosy Adam i Paulina, Chrome na Windows: nieuruchamiane (`GLOS.md`).
5. Wynik zestawu Astry III 27/27 i 12/12 jest z adaptacją jej atrapy; bez niej zestaw się przerywa.
6. Kontrola wysyłki jest ostrożna: gdy rozmówca bez zgody sportowej sam wpisze dokładny zapis liczby z dziennika (co najmniej trzy cyfry), dostaje odpowiedź lokalną zamiast modelu. Kod nie odróżnia cytatu od przecieku.
7. Sygnały ironii, złego dnia i pożegnania są słownikowe; nie łapią wszystkiego i mogą się pomylić. Żaden nie dotyka ochrony.
8. Okno zależne od tematu może uciąć wcześniejszy wątek, do którego rozmówca wraca bez wspólnego słowa; zostają dwie ostatnie wymiany, streszczenie i pamięć trwała.
9. Sezon „od 1 listopada” przyjąłem z RC XXVI; wzorzec Cloud II może go doprecyzować. „Zeszły sezon” w źródle syntetycznym obejmuje tylko dni, które ma dziennik, i odpowiedź to mówi.
10. Pętla narzędzi Sports Brain II dla żywego modelu nie jest włączona w serwerze.
11. Czułość ochrony (w tym fałszywe alarmy) i retencja 90 dni wpisów wywnioskowanych pozostają decyzjami integratora; nie zmieniałem ich.
12. Widok Alive III nie ma własnego przełącznika trybu; to zmiana po stronie Astry II.
