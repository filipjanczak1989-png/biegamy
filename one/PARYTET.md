# Operation Feature Parity: BiegaMy One a BiegaMy.run

Stan na 24.12.2026. One: `30755e3e` (złożenie RC3, nienominowane). BiegaMy.run: `main` `81b6d790`.
Raport powstał na `30755e3e`. Po decyzji Filipa („odczucia i odpowiedź pod każdym biegiem są warunkiem Bety”) wykonano fazę II na gałęzi `claude/sweet-hamilton-fh9lie`, a macierz pokazuje stan **po niej**. `main` i produkcja bez zmian. Wszystkie dane w próbach były syntetyczne.

**To wspólna lista braków dla całej ekipy.** Kto zamyka wiersz, zmienia jego stan w tym samym commicie i podaje dowód. Faza II nie przeszła jeszcze niezależnego audytu.

## 0. Co zmieniła faza II

| Blokada Bety | Przed | Teraz | Dowód |
|---|---|---|---|
| B-1 Odczucia i odpowiedź trenera pod każdym biegiem | REGRESJA | DZIAŁA. Także pod rowerem, siłą i pozostałymi | `beta-odczucia.test.mjs`, `beta-dziennik.test.mjs` |
| B-2 Jeden plan | REGRESJA | DZIAŁA. Tydzień trenera i zawodnika liczy się z kalendarza | `beta-jeden-plan.test.mjs` |
| B-3 Czesław Next i World | REGRESJA | Oznaczone jako Laboratorium. Kod bez zmian | `beta-prawda.test.mjs` |
| B-4 Przycisk GPX | REGRESJA | Widoczny tylko, gdy serwer przyjmie zapis | `beta-prawda.test.mjs` |
| B-5 Lista ograniczeń dla testera | BRAK | Strona `/ograniczenia` | `dokumenty/OGRANICZENIA-BETY.md` |

Rzeczywisty obieg w Chromium: `convergence/proba-dziennika.py`. Stany w 61 wierszach (DZIAŁA, CZĘŚCIOWO, BRAK, REGRESJA, NIEZWERYFIKOWANE): przed fazą II 14, 9, 30, 6, 2. Po fazie II 17, 13, 29, 0, 2. Po etapie 1 Operation One 23, 10, 26, 0, 2. Po etapie 2 26, 9, 24, 0, 2. Po etapie 3 28, 11, 20, 0, 2. Po etapie 4 **29, 14, 16, 0, 2**.

### Operation One, etap 1: pełny dziennik treningowy

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Wykonanie roweru, siły i pozostałych według planu | BRAK | DZIAŁA. Samo przy jednej możliwości dnia, w innych przypadkach z wyboru zawodnika | `beta-plan-wykonanie.test.mjs`, `wykonanie.mjs` |
| Własny plan zawodnika, także bez trenera | BRAK | DZIAŁA. Ten sam kalendarz (`terminy.mjs`), osobny autor | jw., `plan-zawodnika.mjs` |
| Przesuwanie treningów przez zawodnika | BRAK | DZIAŁA. Do 31 dni, trener widzi kto i z jakiego dnia | jw. |
| Rodzaj biegu | CZĘŚCIOWO | DZIAŁA. Zawodnik, potem plik, potem plan. Bez podstawy bieg jest nieoznaczony | jw. |
| Rodzaj treningu a odznaki | CZĘŚCIOWO | DZIAŁA. Odznaki czytają ten sam rodzaj co dziennik | jw., `dokumenty/OPERATION-ONE.md` |
| Raport wszystkich aktywności | CZĘŚCIOWO | DZIAŁA. Tydzień, miesiąc, rok, plan obok wykonania | jw. |

### Operation One, etap 2: Coach Pro

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Generator trenera z edycją i zatwierdzaniem | BRAK | DZIAŁA. Szkic, zmiany, podgląd, zatwierdzenie, cofnięcie | `coach-pro.test.mjs`, `warsztat.mjs` |
| Własne szablony, od treningu po sezon | CZĘŚCIOWO | DZIAŁA. Także wstawianie szablonu do szkicu i powielanie tygodnia z inną objętością | jw. |
| Kopiowanie planu między zawodnikami i grupami | DZIAŁA | DZIAŁA. Dodatkowo całe bloki, do 30 osób naraz | jw. |
| Notatki trenera | BRAK | DZIAŁA | `zespol-trenera.mjs` |
| Bloki i sezon | BRAK | DZIAŁA. Cel, plan i wykonanie bloku. Zawodnik je widzi | jw. |
| Panel całej grupy z zaległościami | BRAK | DZIAŁA | jw. |
| Obciążenie zaplanowane i wykonane | BRAK | DZIAŁA jako dystans i czas. Punkty obciążenia to etap 3 | jw. |

### Operation One, etap 3: Forma i analiza

Metodologia i progi: [`dokumenty/METODOLOGIA-FORMY.md`](dokumenty/METODOLOGIA-FORMY.md).

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| CTL, ATL, TSB, obciążenie i trendy | BRAK | DZIAŁA. Przy brakach w dzienniku mówi, czego brakuje, zamiast liczyć | `forma-analiza.test.mjs`, `forma.mjs` |
| Profil biegowy | BRAK | CZĘŚCIOWO. Z dziennika. Bez wagi i tętna maksymalnego | jw. |
| Rekordy i przewidywane czasy | CZĘŚCIOWO | DZIAŁA. Z dziennika i wpisane ręcznie, przewidywanie jako przedział | jw. |
| Raport tygodnia i miesiąca | BRAK | CZĘŚCIOWO. Na ekranie, z porównaniem do poprzedniego okresu. Bez wysyłki i porannego briefu | `raportOkresu` |
| Sygnały dla trenera | BRAK | DZIAŁA. Pięć sygnałów, także w panelu zespołu | `forma.mjs` |
| Sen, HRV, tętno spoczynkowe | BRAK | CZĘŚCIOWO. Gotowe, w Becie zamknięte do czasu osobnej zgody | `analiza.mjs` |

### Operation One, etap 4: Żywienie

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Wcześniejsze dni, zmiana i usunięcie posiłku | BRAK | DZIAŁA. Do roku wstecz, z kontrolą wersji | `dziennik-jedzenia.test.mjs`, `proba-dziennika.py` |
| Wyszukiwarka produktów | BRAK | CZĘŚCIOWO. 122 podstawowe produkty, bez marek i kodów kreskowych | `biblioteka-jedzenia.mjs` |
| Mikroskładniki | BRAK | CZĘŚCIOWO. Biblioteka zna błonnik, cukry, tłuszcze nasycone i sól. Witaminy i minerały z etykiety | `mikro.mjs` |
| Przepisy i ulubione | BRAK | CZĘŚCIOWO. Własne, dziesięć gotowych i ulubione. Bez zdjęć i dawnej biblioteki | jw. |
| Wgląd trenera w dietę | BRAK | CZĘŚCIOWO. Gotowy, w Becie zamknięty, bo treść zgody mówi, że trener posiłków nie widzi | `convergence-zdrowie.test.mjs` |

## 1. Wniosek

- **Zamknięta Beta:** parytet jej nie blokuje, bo stara aplikacja działa obok. **5 rzeczy w produkcie** (B-1 do B-5) wykonano w fazie II i czekają na audyt. Osobno pozostają bramki odbiorowe B1–B15 z `KANDYDAT-BETA.md`.
- **Pełna migracja:** dziś **nie**. Jest **13 blokad** (M-1 do M-13), a B-1 blokuje także migrację. Najcięższe: treningi inne niż bieg, forma z obciążeniem i raportami, powiadomienia na telefon oraz zdrowotna historia zawodnika.
- **Czego brakuje w spisie `RC3.md`:** sześciu ustaleń z części 5. Cztery z nich zamknęła faza II.

## 2. Jak sprawdzano

| Stan | Znaczenie |
|---|---|
| **DZIAŁA** | Odpowiednik funkcji przeszedł próbę na One. To nie jest odbiór na prawdziwym środowisku |
| **CZĘŚCIOWO** | Główna droga działa, brakuje istotnej części |
| **BRAK** | Nie ma odpowiednika |
| **REGRESJA** | Funkcja w One istnieje, ale wprowadza w błąd albo odcina drogę, z której użytkownik dziś korzysta |
| **NIEZWERYFIKOWANE** | Kod jest, ale wynik zależy od prawdziwego urządzenia lub usługi |

- **One, próby [P]:** prawdziwy serwer HTTP w trybie Bety, prawdziwe polecenia `POST /v1`, ekrany w Chromium 390 px.
- **One, kod [K]:** ustalenie z czytania kodu.
- **BiegaMy.run:** wyłącznie z kodu. Starej aplikacji nie uruchamiałem, więc jej strona macierzy mówi „funkcja jest w kodzie”, a nie „działa bez błędów”.
- **Testy One na `30755e3e`:** 809 testów, 804 przeszły, 3 nie przeszły, 2 pominięte. Trzy porażki wynikały z braku programu `rsync` w kontenerze. Po doinstalowaniu te same 3 testy przeszły. Dwa pominięte wymagają programu `caddy`.
- **Po fazie II:** 847 testów, 847 przeszło, 0 pominiętych (z `rsync` i `caddy`). Przeszło też wszystkie 31 prób Chromium z `proby.mjs`, w tym nowa `dziennik`. Trzy starsze (`fit`, `ekrany`, `https`) dostosowano do nowych zasad: ukryty zapis z pliku, napis Laboratorium, brak zmyślonego odpoczynku.

Ścieżki w kolumnie One są względem katalogu `one/`.

## 3. Macierz

Kolumna „Blokuje”: **Beta**, **Migracja**, **—** (nie blokuje), **Decyzja** (najpierw rozstrzyga Filip). To, co blokuje Betę, blokuje też migrację.

### 3.1 Kalendarz, dziennik, analiza treningów

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Plan w kalendarzu: bieg, siła, rower, wolne, etapy z tempem | DZIAŁA | `kalendarz.html` | [P] `zlecBieg`, tydzień naraz, zmiana i odwołanie z historią, `terminy.mjs` | — |
| Ręczny wpis biegu, korekta, wycofanie, przywrócenie | DZIAŁA | `zawodnik.html:9400` | [P] `zapiszReczny`, `koryguj` | — |
| Zaliczenie planu przez bieg | DZIAŁA | `kalendarz.html:2730` | [P] ręczne 10 km zaliczyło plan 10 km | — |
| Dwa zadane biegi jednego dnia | CZĘŚCIOWO | nie rozstrzyga (wg `RC3.md`) | [P] oba bez wyniku. Poprawka czeka na `codex/rc3-wybor-biegu` | — (w toku) |
| Odczucie i notatka po każdym treningu | DZIAŁA | `kalendarz.html:4028`, `zawodnik.html:9400` | [P] `ocenaTreningu`, `rozmowa-treningu.mjs`. Bieg FIT z odcinkami zostaje przy `ocenaBiegu` | — |
| Odpowiedź trenera pod treningiem | DZIAŁA | `zawodnik.html:11312` | [P] `odpowiedzTreningu`. Jedna odpowiedź na wersję wpisu, w okresie bieżącej zgody | — |
| Siła, rower, regeneracja w dzienniku zawodnika | DZIAŁA | `zawodnik.html:9400` | [P] zapis, korekta, wycofanie, wykonanie planu i raport. Dawna historia zostaje w starej aplikacji | Migracja (dawna historia) |
| Oznaczenie wykonania treningu innego niż bieg | DZIAŁA | `kalendarz.html:2730` | [P] `wykonanieTreningu`: wskazanie wpisu, „niewykonany”, cofnięcie | — |
| Rodzaj biegu (interwały, tempo, długi) bez planu | DZIAŁA | `zawodnik.html:9400` | [P] `rodzajBiegu`, a bez oznaczenia plik i plan. Tak samo w odznakach. Powrót do starej aplikacji nadal zapisuje rodzaj z pliku | Migracja (powrót) |
| Przesunięcie treningu przez zawodnika | DZIAŁA | `kalendarz.html:4318` | [P] `przesunTrening`, do 31 dni, z historią u trenera | — |
| Własny plan zawodnika bez trenera | DZIAŁA | `zawodnik.html:6925` | [P] `wlasnyTrening`, `decyzjaWlasna`. Bez podpowiedzi generatora | — |
| Dodanie pliku GPX/FIT do dziennika | CZĘŚCIOWO | nie ustalałem | [P] przycisk zgodny z uprawnieniem (`prawoImportu`). Sam zapis w Becie nadal zamknięty (`hosting/decyzje.mjs`) | Decyzja |
| Odczyt treningu ze zrzutu ekranu | BRAK | `zawodnik.html:2870` | [K] | Decyzja |

### 3.2 Generator planów i panel trenera

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Generator dla zawodnika | CZĘŚCIOWO | `zawodnik.html:6925` (z zapisem) | [P] układa plan, ale tylko na ekran i do JSON (`panel.mjs:1143`) | Migracja |
| Generator dla trenera, z zatwierdzaniem | DZIAŁA | `trener.html:1613`, `:2075` | [P] `generujSzkic`, zmiany w szkicu, `wdrozPlan` | — |
| Ekran „Plan tygodnia” trenera | DZIAŁA | `trener.html` | [P] pokazuje kalendarz, osobna siatka nie przyjmuje zmian przy prawdziwych kontach (`platforma.mjs`) | — |
| Kopiowanie planu, w tym na grupę | DZIAŁA | `kalendarz.html:4934` | [P] 31 biegów na 12 osób | — |
| Własne szablony trenera | DZIAŁA | `kalendarz.html:4934`, `:5150` | [P] `warsztat.mjs` | — |
| Notatki trenera o zawodniku | DZIAŁA | `trener.html:7644` | [P] `zapiszNotatke`. W kopii danych zawodnika | — |

### 3.3 Forma, obciążenia, regeneracja, raporty

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Forma, zmęczenie, świeżość (CTL/ATL/TSB) | DZIAŁA | `js/forma-zakladka.mjs`, `trener.html:2555` | [P] `forma.mjs`, tylko na kompletnych danych z 42 dni | — |
| Sen, HRV, tętno spoczynkowe, samopoczucie | CZĘŚCIOWO | `zawodnik.html:5050`, `trener.html:5082` | [P] samopoczucie działa. Reszta gotowa, w Becie 428 do czasu osobnej zgody | Decyzja |
| Zgłaszanie bólu i kontuzji, sygnał dla trenera | BRAK | `trener.html:3235`, `:4403` | [K] ból występuje tylko w formularzu generatora | Migracja |
| Raport realizacji planu | DZIAŁA | `raporty.html` | [P] `raportTreningow`: wszystkie aktywności, tydzień, miesiąc, rok. Plik JSON ma nadal tylko biegi | — |
| Tygodniowy raport i poranny brief trenera | CZĘŚCIOWO | `trener.html:5741`, `:6153`, `:8304` | [P] raport tygodnia i miesiąca na ekranie. Bez porannego briefu | Migracja |

### 3.4 Rekordy i statystyki

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Rekordy życiowe | DZIAŁA | `zawodnik.html:3736` | [P] z dziennika i wpisane przez zawodnika. Dawne widać obok | — |
| Przewidywane czasy | BRAK | `zawodnik.html:5104` | [K] | Migracja |
| Kilometry tygodnia, miesiąca, roku, cele | DZIAŁA | `zawodnik.html` | [P] poprawne, ale surowo: „15000 m · 4200 s” | — |
| Porównywarka zawodników | BRAK | `compare.html` | [K] | Decyzja |

### 3.5 Żywienie i przepisy

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Posiłki, porcje z etykiety, cele, podsumowanie 7 dni | DZIAŁA | `nutrition.html` | [P] po udzieleniu zgody | — |
| Własne produkty i przepisy | DZIAŁA | `nutrition.html:1988` | [P] | — |
| Wpis za wczoraj, usunięcie posiłku | DZIAŁA | `nutrition.html:3265` (usuwanie) | [P] do roku wstecz: dodanie, poprawa i usunięcie | — |
| Wyszukiwarka produktów, mikroskładniki | CZĘŚCIOWO | funkcje `food-search-*`, `food-micronutrients` | [P] 122 podstawowe produkty. Witaminy i minerały tylko z etykiety | Migracja |
| Biblioteka przepisów ze zdjęciami, ulubione | CZĘŚCIOWO | `nutrition.html` (`recipes`, `przepisy_ulubione`) | [P] własne, dziesięć gotowych i ulubione. Bez zdjęć | Migracja |
| Wgląd trenera w dietę | CZĘŚCIOWO | `trener.html:7730` | [P] gotowy, w Becie 403 do czasu nowej treści zgody | Decyzja |
| Rozpoznawanie zdjęcia posiłku, przepisy z AI | BRAK | `food-recognize`, `generate-recipe` | [K] One nie wysyła danych do modeli | Decyzja |

### 3.6 Powiadomienia i komunikacja

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Wiadomości trener–zawodnik | CZĘŚCIOWO | `zawodnik.html:11289` (media, GIF) | [P] tekst w obie strony, do 1000 znaków. Bez zdjęć, wideo i GIF | Migracja |
| Skrzynka i licznik nieprzeczytanych | DZIAŁA | nie porównywałem | [P] | — |
| Powiadomienia na telefon | BRAK | `sw.js:500`, `send-push` | [P] `/sw.js` 403, celowo bez service workera (`convergence/aplikacja.mjs:2`) | Migracja |
| Działanie bez internetu | BRAK | `sw.js`, `offline.html` | [P] jak wyżej | Migracja |
| Wiadomości między zawodnikami | BRAK | `zawodnik.html:12184` | [P] 400, dawne tylko w historii | Migracja |

### 3.7 Zegarki

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Import biegów z intervals.icu | NIEZWERYFIKOWANE | `intervals-sync` | [P] laboratorium na atrapie. Prawdziwego konta i zegarka nie było | Beta (odbiór B11) |
| Tętno i trasa z zegarka, niebiegowe w dzienniku | BRAK | `intervals-sync`, `_shared/typ-aktywnosci.mjs:23` (rodzaje) | [P] podane tętno i obciążenie nie trafiły do opisu aktywności | Migracja |
| Wysłanie planu na zegarek | BRAK | `trener.html:2026`, `intervals-push` | [K] | Migracja |

### 3.8 Społeczność, zawody, odznaki, Miasto Dobra

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Znajomi, posty, brawa, komentarze, zdjęcia, blokady | DZIAŁA | `zawodnik.html` | [P] pisanie po pierwszym biegu co najmniej 1 km (`heritage/spolecznosc.mjs:46`) | — |
| Odznaki (130) i wyzwania | DZIAŁA | `zawodnik.html` | [P] zależą od poprawnego rodzaju biegu, zob. 3.1 | — |
| Pojedynki | DZIAŁA | `wyzwania.html:85` | [P] kilometry, liczba biegów, tempo 5 km | — |
| Zawody: dodanie, zapis, wynik | BRAK | `races.html:853`, `:897` | [P] tylko odczyt, zapis 400. Nowa osoba widzi „nie jest jeszcze połączony” (`heritage/wspolny.mjs:172`) | Migracja |
| Miasto Dobra i akcje: zapisy, wkład, drużyny, firmy | CZĘŚCIOWO | `bieg.html:441`, `miasto*.html`, `firma-*` | [P] migawka i link do starego licznika, przykładowe ulice, bez zapisów | Migracja |
| Dostęp trenera do społeczności | BRAK | nie ustalałem | [P] 403 | Decyzja |
| Radio, GIF, gra „Wyzwanie” | BRAK | `radio.html`, `gra.html` | [K] | Decyzja |

### 3.9 Profil, ustawienia, konto

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Logowanie istniejącym kontem | NIEZWERYFIKOWANE | wspólny klient Supabase | [P] działa na atrapie, nie na prawdziwym Supabase | Beta (odbiór B3) |
| Zgody, eksport danych, usunięcie konta | DZIAŁA | `profil.html` | [P] trzy zgody zdrowotne i zakresy dla trenera | — |
| Druga metoda logowania, role, organizacje, zaproszenia | DZIAŁA | `profil.html:593` (MFA trenera) | [P] | — |
| Profil biegowy: waga, tętno maksymalne, rekordy | CZĘŚCIOWO | `profil.html:1294` | [P] profil z dziennika i rekordy. Bez wagi i tętna maksymalnego | Migracja |
| Ustawienia prywatności i powiadomień | CZĘŚCIOWO | `profil.html:891`, `:2539` | [P] widoczność i zgody są, ustawień powiadomień nie ma | Migracja |
| Dawna historia zdrowotna: odczucia, notatki, tętno, posiłki | BRAK | baza BiegaMy.run | [K] świadomie nie przechodzi (`migracja/MIGRACJA.md`) | Migracja, Decyzja |
| Nawigacja na telefonie | CZĘŚCIOWO | nie porównywałem | [P] ok. 17 równorzędnych przycisków w menu zawodnika. Prace na `codex/rc2-signature-ui` | — |

### 3.10 Czesław

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Rozmowa z Czesławem o własnych treningach | BRAK | `js/okienko.js:427`, `okienko-v2` | [K] nie znalazłem w One żadnego wywołania modelu | Migracja, Decyzja |
| Analizy i głos | BRAK | `czeslaw-analiza`, `czeslaw-glos` | [K] | Decyzja |
| „Czesław Next” i „World” w menu Bety | CZĘŚCIOWO | demo na osobnej stronie `czeslaw-demo.html` | [P] pokaz w sekcji Laboratorium, na przykładowych danych, bez integracji z treningami | Decyzja |
| Ręczne prowadzenie mobilności i zajęć | DZIAŁA | nie porównywałem | [P] | — |

**Nowe w One względem starej aplikacji:** studio (zajęcia, rezerwacje, karnety, stanowiska), wiele organizacji z rolami, moderacja z odwołaniami, historia wersji planu.

### 3.11 Prywatność i bezpieczeństwo: niezależny odbiór (Operation One, Privacy & Security)

Odbiór drugiego agenta. Etap 1 na `4c837545` i `8bf4ccf9`, faza II na `052fe703`. Dowód: `privacy-odbior.test.mjs`, `brama-ai.test.mjs`, raport `convergence/ODBIOR-PRYWATNOSC.md`. Kolumna „BiegaMy.run” pusta, bo to odbiór One, nie porównanie.

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Izolacja zawodników, trenerów, organizacji | DZIAŁA | — | [P] odbiór 2: pięć niepowołanych sesji woła każde polecenie ze źródeł (ponad 5000 żądań), zero danych cudzej osoby | — |
| Trener bez zgody i po jej cofnięciu | DZIAŁA | — | [P] odbiór 3, także otwarta strona | — |
| Zmiana trenera, ponowna zgoda | DZIAŁA | — | [P] odbiór 3 i 4. Nowy okres zgody nie otwiera historii sprzed niego, także temu samemu trenerowi | — |
| Usunięcie konta, wszystkie dane | DZIAŁA | — | [P] odbiór 5: pliki baz co do bajtu, także po restarcie | — |
| Odtworzenie kopii bez wskrzeszania kont | DZIAŁA | — | [P] odbiór 5b, plus 35 istniejących prób | — |
| Kompletność kopii danych użytkownika | DZIAŁA | — | [P] odbiór 5, w zakresie danych z RC3 i fazy II. Dane z etapów 1 do 3 (notatki trenera, regeneracja, rekordy) jeszcze bez własnej próby | — |
| Licznik trwającej akcji po usunięciu uczestnika | DZIAŁA w porcie | — | [P] odbiór 6a do 6f: anonimowa suma na akcję, korekty, duplikaty, limit, restart, kopia. Port nadal niepodłączony do serwera; 6f pilnuje, żeby podłączenie objęło usuwanie konta | Migracja |
| Zakres „odczucia” dla trenera | DZIAŁA | — | [P] odbiór 7: zakres w Genesis jest warunkiem, ekran i serwer mówią to samo, stare zgody się nie rozszerzają | — |
| Notatki trenera, bloki, grupy, rekordy: izolacja, kopia, usunięcie | DZIAŁA | — | [P] odbiór 8 i 10. Notatki trenera trafiają do kopii danych zawodnika (decyzja 8) | Decyzja |
| Żywienie dla trenera | DZIAŁA | — | [P] odbiór 8: tylko z zakresem żywienia, bez kuchni | — |
| Regeneracja: sen, HRV, tętno spoczynkowe | CZĘŚCIOWO | — | [P] odbiór 9 i 10: tam, gdzie obowiązują zgody, zapis zamknięty do czasu kategorii i tekstu w Genesis. Trener nie dostaje jej żadną drogą | Decyzja |
| Brama AI | CZĘŚCIOWO | — | [P] `brama-ai.test.mjs`: fundament na lokalnych atrapach, 7 zasad, 15 mutacji. Niepodłączona, bez zewnętrznego modelu, zamknięta do czasu zgody na AI w Genesis | Decyzja |

## 4. Blokady

### 4.1 Zamknięta Beta: w produkcie (wykonane w fazie II, czeka na audyt)

| Nr | Co | Dlaczego przed Betą | Warunek zamknięcia |
|---|---|---|---|
| B-1 | Odczucie, notatka i odpowiedź trenera pod **każdym** biegiem | To rdzeń pracy trenera. Bez tego Beta nie sprawdzi One jako narzędzia trenerskiego | Ręczny bieg i bieg z zegarka: zawodnik pisze, trener odpowiada, obaj widzą. Bez zgody nic nie widać |
| B-2 | Jeden plan na ekranie trenera | Trener może uznać tydzień za pusty i zadać go drugi raz | Zadany tydzień wygląda tak samo na starcie trenera, w kalendarzu i u zawodnika |
| B-3 | „Czesław Next” i „World” poza menu Bety albo z wyraźnym napisem „pokaz” | Tester weźmie dane demonstracyjne za swoje | W trybie Bety brak wejścia albo jednoznaczny opis przed otwarciem |
| B-4 | Ukryty przycisk pliku GPX, dopóki funkcja jest zamknięta | Widoczna droga kończy się odmową | Przycisk pojawia się tylko przy ważnym dopuszczeniu |
| B-5 | Lista braków w ręku testera: powiadomienia, treningi inne niż bieg, forma, dieta u trenera | `RC3.md` sam stawia ten warunek przy powiadomieniach | Jedna strona pokazana przed wejściem do Bety |

B-1 do B-4 to moja ocena. `RC3.md` dopuszcza Betę z zadeklarowanymi tam brakami, ale tych czterech spraw w spisie braków nie wymienia.

### 4.2 Zamknięta Beta: odbiór, już prowadzony gdzie indziej

Pełna lista to B1–B15 w `convergence/KANDYDAT-BETA.md`. Najważniejsze: audyt nominowanego SHA (B1, B2), prawdziwe logowanie (B3), serwer (B4), dokumenty i prywatność (B10), telefon i zegarek (B11) oraz świadoma zmiana `BETA_DOZWOLONA=false`. Nie powtarzałem tych prac.

### 4.3 Pełna migracja użytkowników

| Nr | Blokada | Od czego zależy |
|---|---|---|
| M-1 | Dawna historia treningów innych niż bieg. Zapis, wykonanie planu i raport są | — |
| M-2 | Rodzaj biegu w powrocie do starej aplikacji. W dzienniku i odznakach jest | — |
| M-3 | Generator z zapisem do kalendarza. Własny plan i przesuwanie są | — |
| M-5 | Tętno, sen i samopoczucie z zegarka, zgłaszanie bólu | zgody zdrowotne |
| M-6 | Forma i obciążenie, profil biegowy | M-1, M-2, M-5 |
| M-7 | Raport tygodniowy i brief trenera | M-5, M-6 |
| M-8 | Nowe rekordy i przewidywane czasy | M-2 |
| M-9 | Powiadomienia na telefon, praca bez internetu, ustawienia | decyzja o service workerze |
| M-10 | Plan na zegarek | M-1, prawdziwy odbiór zegarka |
| M-11 | Żywienie: większa baza produktów, dawne przepisy ze zdjęciami, włączenie wglądu trenera | treść zgody zdrowotnej |
| M-12 | Zawody z zapisami i wynikami, Miasto Dobra na żywo, wiadomości zawodników i media | — |
| M-13 | Dawna historia zdrowotna oraz los rozmowy z Czesławem | decyzje Filipa, brama prywatności AI |

## 5. Ustalenia, których nie było w spisie braków `RC3.md`

Stan z `30755e3e`. Punkty 1, 2 i 6 zamknęła faza II, punkt 4 częściowo.

1. Odczucia i odpowiedź trenera działają tylko przy biegach z etapami i pomiarem.
2. Trener ma dwa plany, które mogą sobie przeczyć.
3. Treningu innego niż bieg nie da się oznaczyć jako wykonanego. `RC3.md` mówi tylko o treningach przeniesionych ze starej aplikacji.
4. Biegi z zegarka i ręczne zawsze są „Spokojne”.
5. Zakres zgody „żywienie” dla trenera niczego trenerowi nie otwiera.
6. Czesław Next i World są w menu Bety jako dane demonstracyjne.

## 6. Proponowana kolejność

| Etap | Zakres | Wynik |
|---|---|---|
| **0. Złożenie** | Przyjąć po audycie `rc3-wybor-biegu` i wyniki audytu RC3. Potem dopiero nowe zmiany | Jedna baza, bez konfliktów w `panel.mjs`, `widok.mjs`, `platforma.mjs` |
| **1. Prawda na ekranie** (wykonane) | B-2, B-3, B-4, B-5 | Beta niczego nie udaje |
| **2. Rozmowa po treningu** (wykonane) | B-1 | Trener może prowadzić człowieka w One |
| **3. Odbiór i start Bety** | Nowy SHA, audyt, prawdziwe logowanie, telefon, zegarek | Pierwsi testerzy |
| **4. Pełny dziennik** (fundament gotowy) | M-1, M-2, potem M-3 | Dane, na których można liczyć formę |
| **5. Powiadomienia** | M-9, po decyzji | Ludzie wracają bez starej aplikacji |
| **6. Warsztat trenera** | M-5, M-6, M-7, M-4, M-8 | Trener nie potrzebuje starego panelu |
| **7. Reszta parytetu** | M-10, M-11, M-12 | Zawodnik nie potrzebuje starej aplikacji |
| **8. Przenosiny** | M-13, próba migracji na kopii, praca równoległa, dopiero potem zamknięcie starej aplikacji | Pełna migracja |

Formy nie warto robić przed etapem 4. Dopóki dziennik jest niekompletny, wykres byłby fałszywy.

## 7. Decyzje Filipa

1. Czy B-1 jest warunkiem Bety? **Decyzja: tak.** Wykonane.
2. Czesław Next i World w Becie: ukryć czy oznaczyć? **Decyzja: oznaczyć jako laboratoryjne, kod zostaje.** Wykonane.
3. Powiadomienia wymagają cofnięcia zasady „bez service workera”. Kiedy? **Rekomendacja: zaraz po starcie Bety.**
4. Dawne dane zdrowotne: przeniesienie za osobną zgodą czy plik dla zawodnika? Potrzebne dopiero przed etapem 8.
5. Rozmowa z Czesławem w One: po zamknięciu prac nad bramą prywatności AI.
6. Radio, GIF, gra, porównywarka, odczyt zrzutów i zdjęć: przenieść czy świadomie pożegnać?
7. Zakresy zdrowotne dla trenera: warunek w Genesis czy zniknąć z ekranu zgód? **Decyzja z 24.12.2026: twardy warunek w Genesis, bez rozszerzania wcześniejszych zgód.** Wykonane dla odczuć (tętno i żywienie już tak działały).
8. Notatki trenera w kopii danych zawodnika: zostawić i uprzedzić trenera, czy wyłączyć? **Rekomendacja: zostawić i uprzedzić.** (`ODBIOR-PRYWATNOSC.md` F4)
9. Nowe wersje tekstów zgód i kategoria Regeneracja: `convergence/PROJEKT-ZGODY-FAZA2.md` czeka na prawnika i zatwierdzenie. Do tego czasu regeneracja w Becie jest zamknięta.
10. Zgoda na AI: potrzebny dostawca, umowa powierzenia i zmiana zdania „nie przekazujemy modelom AI”. Do tego czasu brama AI odmawia wszystkim.

## 8. Czego nie zweryfikowano

- Prawdziwego Supabase, serwera, telefonu, zegarka i konta intervals.icu.
- Działania BiegaMy.run w przeglądarce. Jej stronę oparto na kodzie. Pliku `sb.js` nie czytałem, bo odczyt zatrzymała ochrona prywatności.
- `kandydat.mjs` i zestawów mutacyjnych po fazie II. Sprawdzono tylko, że wszystkie 290 wzorców mutacji nadal trafia w kod.
- Jakości prac na gałęziach innych agentów. Czytałem tylko ich zakres.
