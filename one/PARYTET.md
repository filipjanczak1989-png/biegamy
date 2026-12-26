# Operation Feature Parity: BiegaMy One a BiegaMy.run

Stan na 26.12.2026, we wspólnym wydaniu One na gałęzi `codex/one-grand-convergence-ii`. BiegaMy.run: `main` `81b6d790`.
Raport powstał na `30755e3e`. Po decyzji Filipa („odczucia i odpowiedź pod każdym biegiem są warunkiem Bety”) wykonano fazę II, a macierz pokazuje stan **po niej i po złożeniu**. `main` i produkcja bez zmian. Wszystkie dane w próbach były syntetyczne.

**To wspólna lista braków dla całej ekipy.** Kto zamyka wiersz, zmienia jego stan w tym samym commicie i podaje dowód. Ani faza II, ani złożenie nie przeszły jeszcze niezależnego audytu.

**Nowa praca zaczyna się od wspólnego złożenia i do niego wraca.** Co weszło, a co świadomie zostało obok, mówi `node one/convergence/manifest.mjs`. Historia złożeń: `convergence/GRAND-CONVERGENCE.md` i `convergence/RC3.md`.

## 0. Co zmieniła faza II

| Blokada Bety | Przed | Teraz | Dowód |
|---|---|---|---|
| B-1 Odczucia i odpowiedź trenera pod każdym biegiem | REGRESJA | DZIAŁA. Także pod rowerem, siłą i pozostałymi | `beta-odczucia.test.mjs`, `beta-dziennik.test.mjs` |
| B-2 Jeden plan | REGRESJA | DZIAŁA. Tydzień trenera i zawodnika liczy się z kalendarza | `beta-jeden-plan.test.mjs` |
| B-3 Wiesław Next i World | REGRESJA | Oznaczone jako Laboratorium. Kod bez zmian | `beta-prawda.test.mjs` |
| B-4 Przycisk GPX | REGRESJA | Widoczny tylko, gdy serwer przyjmie zapis | `beta-prawda.test.mjs` |
| B-5 Lista ograniczeń dla testera | BRAK | Strona `/ograniczenia` | `dokumenty/OGRANICZENIA-BETY.md` |

Rzeczywisty obieg w Chromium: `convergence/proba-dziennika.py`. Stany w 61 wierszach części 3.1–3.10 (DZIAŁA, CZĘŚCIOWO, BRAK, REGRESJA, NIEZWERYFIKOWANE): przed fazą II 14, 9, 30, 6, 2. Po fazie II 17, 13, 29, 0, 2. Po etapie 1 Operation One 23, 10, 26, 0, 2. Po etapach 1–4 i wspólnym złożeniu 32, 12, 15, 0, 2. Po etapie 5 33, 12, 14, 0, 2. Po etapie 6 35, 11, 13, 0, 2. Po etapach 7 i 8 36, 10, 13, 0, 2. Z dawnym planem, rowerem i siłą oraz planem na zegarek 36, 11, 11, 0, 3. Po Final Functional Polish **37, 12, 9, 0, 3**.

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

### Operation One, etap 5: Samodzielność zawodnika

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Generator z zapisem do własnego kalendarza | CZĘŚCIOWO, tylko ekran | DZIAŁA. Podgląd, zapis, cofnięcie całości | `samodzielny.test.mjs`, `proba-dziennika.py` |
| Edycja, przesuwanie, kopiowanie jednostek i tygodnia | CZĘŚCIOWO, bez kopiowania | DZIAŁA. Kopia tygodnia także z inną objętością | jw. |
| Cele startowe i przygotowania | BRAK | DZIAŁA. Odliczanie, plan i dziennik tydzień po tygodniu | jw. |
| Planowanie bez trenera | DZIAŁA | DZIAŁA, także z generatorem | jw., osoba bez relacji z trenerem |

### Operation One, etap 6: Komunikacja

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Wiadomości między zawodnikami | BRAK | DZIAŁA. Tylko znajomi, z odczytem, wycofaniem i zgłoszeniem do moderatora | `komunikacja.test.mjs`, `proba-dziennika.py` |
| Rozmowa trener–zawodnik | CZĘŚCIOWO | CZĘŚCIOWO. Doszły zdjęcia i lista rozmów trenera. Bez filmów i GIF-ów | jw. |
| Załączniki z kontrolą dostępu | BRAK | DZIAŁA dla zdjęć. Prawo sprawdzane przy każdym odczycie, bez metadanych | jw. |
| Centrum powiadomień i ustawienia | BRAK | DZIAŁA. Wyciszanie według rodzaju | jw. |
| Powiadomienia na telefon | BRAK | BRAK dla użytkownika. Mechanizm gotowy i **nieaktywny** | jw., przykład z RFC 8291 |

### Operation One, etap 7: Zawody i statystyki

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Kalendarz zawodów | CZĘŚCIOWO | DZIAŁA. Prowadzą go trenerzy, razem z zawodami z BiegaMy.run | `zawody.test.mjs`, `proba-dziennika.py` |
| Zapis i wynik | BRAK | DZIAŁA. Zapis w One, wynik wpisuje zawodnik | jw. |
| Rekordy życiowe | DZIAŁA | DZIAŁA. Doszły wyniki z zawodów | jw. |
| Historia startów, statystyki, porównanie własnych wyników | BRAK | DZIAŁA | jw. |

### Operation One, etap 8: Rozbudowa żywienia

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Biblioteka produktów i przepisów | CZĘŚCIOWO. 122 produkty, 10 przepisów | CZĘŚCIOWO. 303 produkty z nazwą pozycji w USDA, 34 przepisy liczone ze składników. Bez marek, kodów kreskowych i zdjęć | `jadlospis.test.mjs`, `dziennik-jedzenia.test.mjs` |
| Własne produkty i przepisy w dzienniku żywieniowym | DZIAŁA, tylko w „Jedzenie” | DZIAŁA. Przepis także ze składników biblioteki | `proba-dziennika.py` |
| Planowanie posiłków | BRAK | DZIAŁA. Zjedzony posiłek to zwykły wpis dziennika | `jadlospis.test.mjs`, `proba-dziennika.py` |
| Lista zakupów | BRAK | DZIAŁA. Liczona z jadłospisu, z odhaczaniem i dopiskami | jw. |

### Operation One, Final Functional Polish

| Funkcja | Przed | Teraz | Dowód |
|---|---|---|---|
| Zgłaszanie bólu z sygnałem dla trenera | BRAK | CZĘŚCIOWO. Gotowe. W Becie zapis jest zamknięty do zatwierdzenia osobnej zgody. Sygnał tylko wewnątrz One | `bol.test.mjs`, `proba-dziennika.py` |
| Profil sportowy | CZĘŚCIOWO | CZĘŚCIOWO. Cel, staż, dni, nawierzchnie, sprzęt, dziennik, rekordy i starty na jednym ekranie. Bez wagi i tętna maksymalnego | `profil-porownanie.test.mjs`, `proba-dziennika.py` |
| Porównywarka zawodników | BRAK | DZIAŁA. Między znajomymi za decyzją obu stron, u trenera w granicach zgód | jw. |
| Poranny przegląd trenera | BRAK | DZIAŁA. Z planu i dziennika, bez AI, bez danych o zdrowiu i bez wysyłki | `panel-zespolu.test.mjs`, `proba-dziennika.py` |
| Panel trenera przy większej grupie | 200 osób: 6,7 s, serwer w tym czasie nie odpowiadał | 200 osób: ok. 2 s za pierwszym razem, potem poniżej 0,2 s | `convergence/pomiar-panelu.mjs`, tabela w `dokumenty/OPERATION-ONE.md` |
| Nawigacja między modułami | CZĘŚCIOWO | DZIAŁA. „Wróć” prowadzi do poprzedniego ekranu, menu ma stałe grupy | `proba-dziennika.py` |
| Jednostki i statystyki | CZĘŚCIOWO | DZIAŁA. Kilometry, min:s i min/km, te same sumy na każdym ekranie | `profil-porownanie.test.mjs` |

### BiegaMy Signature i strony publiczne

Wygląd i prowadzenie osoby. Stany macierzy bez zmian, bo nie doszła żadna funkcja serwera. Opis, styki i braki: `convergence/PRZEKAZANIE-SIGNATURE.md`.

| Część | Teraz | Dowód |
|---|---|---|
| Centrum dnia zawodnika, pulpit trenera, start studia | Trening na dziś, tydzień i najwyżej trzy sprawy. Trener widzi, kto dziś trenuje i kto wymaga uwagi | `convergence/proba-signature.py`, `proba-dziennika.py` |
| Wykresy formy, obciążenia, kilometrów, realizacji planu, energii i startów | Jeden komponent, wartości pod palcem i z klawiatury, tabela obok. Brak danych to przerwa, nie zero | jw. |
| Kalendarz, dziennik, żywienie, jadłospis | Przeciąganie na komputerze, przyciski na telefonie. Duże liczby, skróty pór posiłków | jw. |
| Profil, społeczność, cele, wyzwania, starty, odznaki | Wizytówka, „Kto co widzi”, podgląd dla innych, wspólne przejścia | jw., obieg dwóch osób |
| Strony publiczne | 14 stron i wizytówki trenerów, treść w plikach, dane dla wyszukiwarek, domyślnie zamknięte | `publiczne.test.mjs`, `convergence/proba-publiczna.py` |
| Wybór roli i celu, powrót z BiegaMy.run | Od strony „Zacznij” przez konto do pierwszych kroków. Niczego nie nadaje | jw. |

### Grand Convergence: wspólne wydanie

Moduły z różnych zespołów pracują na jednym koncie. Stan każdego modułu i powód, gdy nie jest dopuszczony: `convergence/MODULY.md` albo `node one/moduly.mjs`.

| Część | Teraz | Dowód |
|---|---|---|
| Jedno konto i jedna nazwa | Zmiana w „Moim koncie” jest od razu u trenera, w studiu, w społeczności i w kopii danych. Pseudonim wybrany w społeczności zostaje, a osoba dostaje o tym informację | `jedno-konto.test.mjs` |
| Jeden kalendarz | „Plan i wykonanie” oraz „Dziś” pokazują razem treningi, starty, zajęcia i rezerwacje stanowisk. Także wtedy, gdy trener jest w jednej organizacji, a studio w drugiej. Kalendarz tylko czyta. Każdy wpis zmienia się tam, gdzie mieszka. Dziennik i plan są nadal osobne w każdej organizacji (`hosting/WIELE-ORGANIZACJI.md`, zadanie 6) | `kalendarz-osoby.test.mjs`, `jedno-konto.test.mjs` |
| Jeden system uprawnień | Zawieszenie konta, odebrana rola i cofnięta zgoda zamykają wszystkie moduły naraz. Kto odszedł ze studia, oddaje przyszłe miejsca na zajęciach i stanowiska w tej samej chwili | `jedno-konto.test.mjs`, `uprawnienia-polecen.test.mjs`, `studio-os-dostep.test.mjs` |
| Jedno usunięcie | Po skasowaniu konta nie zna go żaden moduł, a jego nazwy nie ma w plikach baz | `jedno-konto.test.mjs`, `convergence-usuwanie.test.mjs` |
| Instalacja, aktualizacje i praca bez internetu | One instaluje się jako aplikacja, sama się aktualizuje i mówi wprost, gdy nie ma sieci. Nie przechowuje ekranów ani danych osoby | `convergence/PWA.md` |
| Studio OS | Obiekt, karnety, recepcja, zajęcia na żywo, urządzenia i raporty. Poza laboratorium otwiera się dopiero z rozdziałem o studiu w polityce prywatności | `dokumenty/STUDIO-OS.md`, `studio-os-*.test.mjs` |
| World, dolina Świetlika | Jedna scena z dwóch dostaw. Wyprawy, drużyny i Arena działają wyłącznie w laboratorium | `convergence/MODULY.md`, `heritage-universe.test.mjs` |
| Wiesław, inteligencja sportowa | Wyłącznie w laboratorium. W Becie go nie ma | `czeslaw-sport.test.mjs` |
| Wydarzenia Miasta Dobra, Wiesław Live, aplikacja na Androida | Niedopuszczone, z podanym powodem. Nie zatrzymują reszty | `convergence/MODULY.md` |

### Athlete & Coach Ultimate: moduły zawodnika i trenera

Pełna lista ze stanem i dowodem: `dokumenty/ATHLETE-COACH-PARYTET.md`. Z macierzy poniżej nie zmienił się stan żadnego wiersza (37, 12, 9, 0, 3). Wszystkie pozostałe braki zawodnika i trenera czekają na decyzję, tekst zgody albo prawdziwe urządzenie, poza wideo, zdjęciami przepisów i markami produktów.

| Część | Teraz | Dowód |
|---|---|---|
| Trening ze strukturą i czytanie treningu ze słów | DZIAŁA | `trening.test.mjs`, próba `trening` |
| Miesiąc, sezon, droga do startu, zmiana wielu treningów z cofnięciem | DZIAŁA | `operacje-planu.test.mjs`, próba `narzedzia` |
| Panel trenera: szukanie, filtry, kolejność, do 500 osób | DZIAŁA | `narzedzia-sportowca.test.mjs`, `dokumenty/COACH-PRO.md` |
| Plan startu, siła, sprzęt, nawodnienie, łączenie wpisów | DZIAŁA | `teczka.test.mjs`, próba `narzedzia` |
| CSV, wydruk, układ dnia, godziny ciszy | DZIAŁA | próba `narzedzia` |
| Miesiąc klubu na stu zawodnikach | DZIAŁA jako symulacja | `prawdziwy-miesiac.test.mjs` |

### Grand Convergence II: jeden Wiesław, duży klub i jedna historia

Wszystko poniżej działa w laboratorium, na zmyślonych ludziach. Stany macierzy z części 3 się nie zmieniły: brakujące wiersze nadal czekają na decyzję, tekst zgody albo prawdziwe urządzenie.

| Część | Teraz | Dowód |
|---|---|---|
| Jeden Wiesław | Jedno imię, jeden charakter, jedne ustawienia i jedna postać w rozmowie, na ekranach pracy, w World, w Studio OS i na lustrze. Dwanaście stanów wynika ze zdarzeń. Na wspólnym ekranie nikt nie wyczyta z twarzy, że chodziło o zdrowie. „Mów krócej” i „bez żartów” działają od razu, a na stałe zapisuje je osoba | `czeslaw/JEDEN-WIESLAW.md`, próba `postac`, `imie.test.mjs` |
| Inteligencja sportowa | Fakty, hipoteza, rada i granice osobno, także bez okrążeń z zegarka. Trener pyta po imieniu („Jak idzie Ani?”) i dostaje to, co przy jej karcie | `czeslaw-trening.test.mjs`, `czeslaw-osoby.test.mjs`, `dokumenty/WIESLAW-EGZAMIN-2.md` |
| Wiedza ogólna i „skąd to wiesz?” | Dziewiętnaście pojęć zwykłym językiem, z granicą i publikacjami pod odpowiedzią. Na pytanie o źródło Wiesław mówi, co przeczytał przed chwilą. Karty czekają na trenera i lekarza sportowego | `czeslaw-wiedza.test.mjs`, `fundament/PO-INTEGRACJI.md` |
| Zmiany planu z rozmowy | Skrócenie, wydłużenie, zamiana, przesunięcie i usunięcie jako propozycja. Zapisuje dopiero człowiek, a serwer sprawdza zgodę w tej chwili. Zanim powstanie propozycja, można zamianę przymierzyć i zobaczyć tydzień po niej | `czeslaw-zmiany-planu.test.mjs`, `czeslaw-wariant.test.mjs` |
| Nowy wygląd Wiesława | CZĘŚCIOWO. Droga od paczki do ekranu działa, z podglądem przed decyzją. W wydaniu zostaje dotychczasowy rysunek, dopóki Filip i Kasia nie wybiorą nowego | `czeslaw/INTEGRACJA-ALIVE.md` część 9A, próba `postac-paczka` |
| Jeden kalendarz, także u zawodnika | Plan, starty, zajęcia, konsultacje i rezerwacje w tym samym widoku u trenera i zawodnika. Osadzone okno z dawnej aplikacji zniknęło | `kalendarz-osoby.test.mjs`, próba `kalendarz` |
| Studio OS Flagship | Duży klub: 500 klientów, 26 osób zespołu, dziewięć ról, serwis, kasa, relacje, siła, Arena, Smart Mirror. Maszyny i kwoty są symulowane | `dokumenty/FLAGSHIP-RAPORT.md`, próby `flagship`, `silownia`, `lustro` |
| World 4 | Sześć środowisk, wyprawy, wyzwanie dnia i Arena w jednym świecie, z jednym zegarem i jednym źródłem stanu treningu. Cele odcinków z planu widać w trakcie biegu, a po powrocie liczbę ukończonych. Osobny profil obrazu dla Intel UHD 605. Limit 500 ms bez zmian | `world/LIVING-WORLD.md`, `world/QA-PI.md`, próby `--world`, `world-wyprawa`, `world-plan`, `arena` |
| Jedna historia | Osiemnaście kroków od planu trenera po restart serwera, w jednej próbie, ze zgubionymi odpowiedziami i bez podwójnych zapisów | próba `jedna-historia` |
| Zgubiona odpowiedź, zły formularz i cudzy zapis | Ekran i wpisany tekst zostają, a obok jest droga do stanu z serwera | próby `dziennik` i `jedna-historia` |
| Galeria i film | Powstają jedną komendą z działającej aplikacji | `zywe/galeria.py`, `zywe/film-one.py`, `zywe/film.py` |

## 1. Wniosek

- **Zamknięta Beta:** parytet jej nie blokuje, bo stara aplikacja działa obok. **5 rzeczy w produkcie** (B-1 do B-5) wykonano w fazie II i czekają na audyt. Osobno pozostają bramki odbiorowe B1–B15 z `KANDYDAT-BETA.md`.
- **Pełna migracja:** dziś **nie**. Z 13 blokad (M-1 do M-13) zamkniętych jest pięć: M-1, M-2, M-3, M-4 i M-8. Zostaje **8**, z czego M-6, M-7 i M-11 są w części zrobione, a M-10 czeka tylko na prawdziwy zegarek. Najcięższe: powiadomienia na telefon, Miasto Dobra na żywo oraz zdrowotna historia zawodnika.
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
| Dwa zadane biegi jednego dnia | DZIAŁA | nie rozstrzyga (wg `RC3.md`) | [P] zawodnik wskazuje, który bieg zalicza którą jednostkę, trener widzi to samo (`wybor-biegu.test.mjs`, `wspolne-one.test.mjs`) | — |
| Odczucie i notatka po każdym treningu | DZIAŁA | `kalendarz.html:4028`, `zawodnik.html:9400` | [P] `ocenaTreningu`, `rozmowa-treningu.mjs`. Bieg FIT z odcinkami zostaje przy `ocenaBiegu` | — |
| Odpowiedź trenera pod treningiem | DZIAŁA | `zawodnik.html:11312` | [P] `odpowiedzTreningu`. Jedna odpowiedź na wersję wpisu, w okresie bieżącej zgody | — |
| Siła, rower, regeneracja w dzienniku zawodnika | DZIAŁA | `zawodnik.html:9400` | [P] zapis, korekta, wycofanie, wykonanie planu i raport. Dawna historia wchodzi do dziennika przy przejściu (`migracja-one.test.mjs`) | — |
| Oznaczenie wykonania treningu innego niż bieg | DZIAŁA | `kalendarz.html:2730` | [P] `wykonanieTreningu`: wskazanie wpisu, „niewykonany”, cofnięcie | — |
| Rodzaj biegu (interwały, tempo, długi) bez planu | DZIAŁA | `zawodnik.html:9400` | [P] `rodzajBiegu`, a bez oznaczenia plik i plan. Tak samo w odznakach. Do starej aplikacji wraca rodzaj od zawodnika i z pliku (`migracja-powrot.test.mjs`) | — |
| Przesunięcie treningu przez zawodnika | DZIAŁA | `kalendarz.html:4318` | [P] `przesunTrening`, do 31 dni, z historią u trenera | — |
| Własny plan zawodnika bez trenera | DZIAŁA | `zawodnik.html:6925` | [P] `wlasnyTrening`, `decyzjaWlasna`, generator i kopia tygodnia (`samodzielny.mjs`) | — |
| Dodanie pliku GPX/FIT do dziennika | CZĘŚCIOWO | nie ustalałem | [P] przycisk zgodny z uprawnieniem (`prawoImportu`), także TCX. Sam zapis w Becie nadal zamknięty (`hosting/decyzje.mjs`) | Decyzja |
| Odczyt treningu ze zrzutu ekranu | BRAK | `zawodnik.html:2870` | [K] | Decyzja |

### 3.2 Generator planów i panel trenera

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Generator dla zawodnika | DZIAŁA | `zawodnik.html:6925` (z zapisem) | [P] `podgladPlanu`, `zapiszPlan`, `cofnijPlan`. Do tego samego kalendarza, po zatwierdzeniu | — |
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
| Zgłaszanie bólu i kontuzji, sygnał dla trenera | CZĘŚCIOWO | `trener.html:3235`, `:4403` | [P] gotowe, w Becie 428 do czasu osobnej zgody. Sygnał dla trenera wewnątrz One, bez diagnozy | Decyzja |
| Raport realizacji planu | DZIAŁA | `raporty.html` | [P] `raportTreningow`: wszystkie aktywności, tydzień, miesiąc, rok. Plik JSON ma nadal tylko biegi | — |
| Tygodniowy raport i poranny brief trenera | CZĘŚCIOWO | `trener.html:5741`, `:6153`, `:8304` | [P] raport tygodnia i miesiąca oraz poranny przegląd na ekranie, raport także do CSV i druku. Bez wysyłki | Migracja |

### 3.4 Rekordy i statystyki

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Rekordy życiowe | DZIAŁA | `zawodnik.html:3736` | [P] z dziennika i wpisane przez zawodnika. Dawne widać obok | — |
| Przewidywane czasy | DZIAŁA | `zawodnik.html:5104` | [P] przedział z wyniku z ostatniego półrocza, a bez podstawy nic (`forma-analiza.test.mjs`) | — |
| Kilometry tygodnia, miesiąca, roku, cele | DZIAŁA | `zawodnik.html` | [P] te same sumy na każdym ekranie, w kilometrach (`profil-porownanie.test.mjs`) | — |
| Porównywarka zawodników | DZIAŁA | `compare.html` | [P] znajomi za decyzją obu stron, trener w granicach zgód (`profil-porownanie.test.mjs`) | — |

### 3.5 Żywienie i przepisy

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Posiłki, porcje z etykiety, cele, podsumowanie 7 dni | DZIAŁA | `nutrition.html` | [P] po udzieleniu zgody | — |
| Własne produkty i przepisy | DZIAŁA | `nutrition.html:1988` | [P] | — |
| Wpis za wczoraj, usunięcie posiłku | DZIAŁA | `nutrition.html:3265` (usuwanie) | [P] do roku wstecz: dodanie, poprawa i usunięcie | — |
| Wyszukiwarka produktów, mikroskładniki | CZĘŚCIOWO | funkcje `food-search-*`, `food-micronutrients` | [P] 303 podstawowe produkty ze źródłem. Witaminy i minerały tylko z etykiety | Migracja |
| Biblioteka przepisów ze zdjęciami, ulubione | CZĘŚCIOWO | `nutrition.html` (`recipes`, `przepisy_ulubione`) | [P] własne, 34 gotowe i ulubione. Bez zdjęć | Migracja |
| Wgląd trenera w dietę | CZĘŚCIOWO | `trener.html:7730` | [P] gotowy, w Becie 403 do czasu nowej treści zgody | Decyzja |
| Rozpoznawanie zdjęcia posiłku, przepisy z AI | BRAK | `food-recognize`, `generate-recipe` | [K] One nie wysyła danych do modeli | Decyzja |

### 3.6 Powiadomienia i komunikacja

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Wiadomości trener–zawodnik | CZĘŚCIOWO | `zawodnik.html:11289` (media, GIF) | [P] tekst i zdjęcia w obie strony, lista rozmów trenera. Bez wideo i GIF | Migracja |
| Skrzynka i licznik nieprzeczytanych | DZIAŁA | nie porównywałem | [P] | — |
| Powiadomienia na telefon | BRAK | `sw.js:500`, `send-push` | [P] mechanizm gotowy, nieaktywny (`push.mjs`). `/sw.js` nadal 403 | Decyzja |
| Działanie bez internetu | DZIAŁA | `js/dzis-offline.js`, `sw.js`, `offline.html` | [P] strona zapasowa, plan na dwa tygodnie na życzenie osoby, powrót bez jej udziału, wiadomość o nowym wydaniu i wyłącznik: `pwa.test.mjs`, `hosting/proba-offline.py`, zasady w `convergence/PWA.md`. Bez zapisu bez sieci (stara aplikacja też go nie ma) i bez ostatnich treningów, które ona pokazywała z migawki. Prawdziwy telefon do odbioru (B11) | — |
| Wiadomości między zawodnikami | DZIAŁA | `zawodnik.html:12184` | [P] `rozmowy.mjs`, tylko znajomi. Dawne rozmowy w historii | — |

### 3.7 Zegarki

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Import biegów z intervals.icu | NIEZWERYFIKOWANE | `intervals-sync` | [P] laboratorium na atrapie. Prawdziwego konta i zegarka nie było | Beta (odbiór B11) |
| Tętno i trasa z zegarka, niebiegowe w dzienniku | CZĘŚCIOWO | `intervals-sync`, `_shared/typ-aktywnosci.mjs:23` (rodzaje) | [P] rower, siła i reszta wchodzą z zegarka po decyzji osoby, a z BiegaMy.run przy przejściu (`beta-dziennik.test.mjs`, `migracja-one.test.mjs`). Tętna i trasy One nie zapisuje | Migracja |
| Wysłanie planu na zegarek | NIEZWERYFIKOWANE | `trener.html:2026`, `intervals-push` | [P] biegi z planu trenera i własnego na 14 dni, po osobnej zgodzie zawodnika. Zmiana, przesunięcie i odwołanie idą za planem same (`plan-na-zegarek.test.mjs`, `proba-zegarka.py`) | Migracja (odbiór B11) |

### 3.8 Społeczność, zawody, odznaki, Miasto Dobra

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Znajomi, posty, brawa, komentarze, zdjęcia, blokady | DZIAŁA | `zawodnik.html` | [P] pisanie po pierwszym biegu co najmniej 1 km (`heritage/spolecznosc.mjs:46`) | — |
| Odznaki (130) i wyzwania | DZIAŁA | `zawodnik.html` | [P] zależą od poprawnego rodzaju biegu, zob. 3.1 | — |
| Pojedynki | DZIAŁA | `wyzwania.html:85` | [P] kilometry, liczba biegów, tempo 5 km | — |
| Zawody: dodanie, zapis, wynik | DZIAŁA | `races.html:853`, `:897` | [P] `zawody.mjs`. Dodaje trener, zapis i wynik wpisuje zawodnik. Bez publicznej listy uczestników. Przyszły zapis i cel ze starej aplikacji są na liście startów, a bez dystansu One o niego pyta (`migracja-powrot.test.mjs`, `proba-historii.py`) | — |
| Miasto Dobra i akcje: zapisy, wkład, drużyny, firmy | CZĘŚCIOWO | `bieg.html:441`, `miasto*.html`, `firma-*` | [P] migawka i link do starego licznika, przykładowe ulice. W laboratorium działa już żywa ulica z zapisem zgody, wkładem i sumą z dzienników (`ulica.test.mjs`), w Becie jeszcze bez zapisów | Migracja |
| Dostęp trenera do społeczności | BRAK | nie ustalałem | [P] 403 | Decyzja |
| Radio, GIF, gra „Wyzwanie” | BRAK | `radio.html`, `gra.html` | [K] | Decyzja |

### 3.9 Profil, ustawienia, konto

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Logowanie istniejącym kontem | NIEZWERYFIKOWANE | wspólny klient Supabase | [P] działa na atrapie, nie na prawdziwym Supabase | Beta (odbiór B3) |
| Zgody, eksport danych, usunięcie konta | DZIAŁA | `profil.html` | [P] trzy zgody zdrowotne i zakresy dla trenera | — |
| Druga metoda logowania, role, organizacje, zaproszenia | DZIAŁA | `profil.html:593` (MFA trenera) | [P] | — |
| Profil biegowy: waga, tętno maksymalne, rekordy | CZĘŚCIOWO | `profil.html:1294` | [P] „Profil sportowy”: cel, staż, dni, sprzęt, dziennik, rekordy, starty. Bez wagi i tętna maksymalnego | Migracja |
| Ustawienia prywatności i powiadomień | DZIAŁA | `profil.html:891`, `:2539` | [P] widoczność, zgody i wyciszanie według rodzaju (`ustawienia-powiadomien.mjs`) | — |
| Dawna historia zdrowotna: odczucia, notatki, tętno, posiłki | BRAK | baza BiegaMy.run | [K] świadomie nie przechodzi (`migracja/MIGRACJA.md`) | Migracja, Decyzja |
| Nawigacja na telefonie | DZIAŁA | nie porównywałem | [P] wspólna nawigacja Signature: ikony, przewijany pasek i „Całe menu”. Każda rola na 390 px bez przewijania strony w bok (`proba-ekranow.py`). „Wróć” prowadzi do poprzedniego ekranu. Wygląd do odbioru na prawdziwym telefonie | — |

### 3.10 Wiesław

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Rozmowa z Wiesławem o własnych treningach | BRAK | `js/okienko.js:427`, `okienko-v2` | [K] nie znalazłem w One żadnego wywołania modelu | Migracja, Decyzja |
| Analizy i głos | BRAK | `czeslaw-analiza`, `czeslaw-glos` | [K] | Decyzja |
| „Wiesław Next” i „World” w menu Bety | CZĘŚCIOWO | demo na osobnej stronie `czeslaw-demo.html` | [P] pokaz w sekcji Laboratorium. World 2.0 ma sześć tras i zna tylko opis planu na dziś, wyniki są wirtualne i leżą na koncie osoby. Wiesław Next działa na przykładowych danych. Stan modułów: `convergence/MODULY.md` | Decyzja |
| Ręczne prowadzenie mobilności i zajęć | DZIAŁA | nie porównywałem | [P] | — |

**Nowe w One względem starej aplikacji:** studio (zajęcia, rezerwacje, karnety, stanowiska), wiele organizacji z rolami, moderacja z odwołaniami, historia wersji planu.

### 3.11 Prywatność i bezpieczeństwo: niezależny odbiór (Operation One, Privacy & Security)

Odbiór drugiego agenta. Etap 1 na `4c837545` i `8bf4ccf9`, faza II na `052fe703`, faza III na złożeniu z `7c20967c` (etapy 5 do 8). Dowód: `privacy-odbior.test.mjs`, `privacy-odbior-pelny.test.mjs`, `zgody-osoby.test.mjs`, `brama-ai.test.mjs`, raport `convergence/ODBIOR-PRYWATNOSC.md`. Kolumna „BiegaMy.run” pusta, bo to odbiór One, nie porównanie.

| Funkcja | Stan | BiegaMy.run | One | Blokuje |
|---|---|---|---|---|
| Izolacja zawodników, trenerów, organizacji | DZIAŁA | — | [P] odbiór 2: pięć niepowołanych sesji woła każde polecenie ze źródeł (ponad 5000 żądań), zero danych cudzej osoby | — |
| Trener bez zgody i po jej cofnięciu | DZIAŁA | — | [P] odbiór 3, także otwarta strona | — |
| Zmiana trenera, ponowna zgoda | DZIAŁA | — | [P] odbiór 3 i 4. Nowy okres zgody nie otwiera historii sprzed niego, także temu samemu trenerowi | — |
| Usunięcie konta, wszystkie dane | DZIAŁA | — | [P] odbiór 5: pliki baz co do bajtu, także po restarcie | — |
| Odtworzenie kopii bez wskrzeszania kont | DZIAŁA | — | [P] odbiór 5b, plus 35 istniejących prób | — |
| Kompletność kopii danych użytkownika | DZIAŁA | — | [P] odbiór 5, w zakresie danych z RC3 i fazy II. Dane z etapów 1 do 3 (notatki trenera, regeneracja, rekordy) jeszcze bez własnej próby | — |
| Licznik trwającej akcji po usunięciu uczestnika | DZIAŁA w porcie | — | [P] odbiór 6a do 6g: anonimowa suma na akcję. Pełna droga na prawdziwym serwerze: usunięcie przez HTTP, restart, oczyszczenie i odtworzenie kopii. Organizatora akcji gra próba, bo w One go jeszcze nie ma. Przed podłączeniem: `heritage_rewizje` musi trafić do mapy danych | Migracja |
| Zakres „odczucia” dla trenera | DZIAŁA | — | [P] odbiór 7: zakres w Genesis jest warunkiem, ekran i serwer mówią to samo, stare zgody się nie rozszerzają | — |
| Notatki trenera, bloki, grupy, rekordy: izolacja, kopia, usunięcie | DZIAŁA | — | [P] odbiór 8 i 10. Notatki zostają w kopii danych zawodnika, trener czyta o tym nad polem notatki (decyzja 8 wykonana). Szczegóły do prawnika | — |
| Żywienie dla trenera | DZIAŁA | — | [P] odbiór 8: tylko z zakresem żywienia, bez kuchni | — |
| Regeneracja: sen, HRV, tętno spoczynkowe | CZĘŚCIOWO | — | [P] `zgody-osoby.test.mjs`: kategoria i zakres są w Genesis, zamknięte do czasu rozdziału w zatwierdzonym tekście. Z rozdziałem próbnym: zgoda z wersją, ponowne potwierdzenie, cofnięcie z usunięciem, historia | Decyzja |
| Brama AI | CZĘŚCIOWO | — | [P] `brama-ai.test.mjs`: 11 celów, zgody na AI w Genesis, odporność na wstrzykiwanie i wyłudzanie sprawdzona na naiwnym modelu, kontrola odpowiedzi, limit, kontrakt `BRAMA-AI-KONTRAKT.md`. 18 prób, 21 mutacji. Niepodłączona, bez zewnętrznego modelu, zamknięta do czasu tekstu zgody | Decyzja |
| Studio, rezerwacje, karnety | DZIAŁA | — | [P] pełny odbiór 2 i 4: inna klientka, obce studio i trenerzy nie dostają nazwy, numeru ani wizyt klienta. Po usunięciu konta studio go nie zna | — |
| Warsztat trenera | DZIAŁA | — | [P] pełny odbiór 2 i 4: szkice widzi tylko autor, są w jego kopii danych | — |
| Wiadomości z trenerem, powiadomienia, zdjęcia | DZIAŁA | — | [P] pełny odbiór 2 do 4. Po zmianie trenera zawodnik nie widzi w skrzynce rozmowy z poprzednim (ma ją w kopii danych): do oceny przez właściciela komunikacji | — |
| Własne starty, jadłospis, zakupy, rozmowy zawodników | DZIAŁA | — | [P] odbiór 11. Usunięcie konta kasuje całą rozmowę, także słowa drugiej osoby: do prawnika | — |
| Sesje i role | DZIAŁA | — | [P] pełny odbiór 3: wylogowanie, zgadywana sesja, stara rewizja, cudza organizacja, odebrana rola, zakończona relacja | — |
| Kopie zapasowe | DZIAŁA | — | [P] pełny odbiór 4, odbiór 5b i 6g, plus istniejące próby kopii | — |
| Zdjęcia w rozmowach, zgłoszenia wiadomości, zapisy na zawody, wyniki i statystyki startów | DZIAŁA | — | [P] odbiór 11 po finalizacji: zdjęcie widzi autor i adresat, miejsce wykonania z pliku nie wychodzi i nie leży w bazach, zgłoszenie czyta tylko moderator, zapis na zawody widzi tylko trener z relacją. W kopii danych i do usunięcia co do bajtu | — |
| Bramka izolacji nowych poleceń | DZIAŁA | — | [P] `izolacja-polecen.test.mjs`, `convergence/izolacja-rejestr.json`, odbiór 12, pełny odbiór 5, workflow `.github/workflows/one-izolacja.yml`, włączony 25.12.2026 na gałęzi integracyjnej. Role poleceń, także zapisujących: `uprawnienia-polecen.test.mjs`, `convergence/uprawnienia-rejestr.json`. 320 poleceń z działającego serwera. Bramka zatrzymała scalenie dwa razy: na `porannyBrief` (`41bf2d25`) i na 10 poleceniach bólu, profilu i porównywarki (`13e85d93`). Wcześniejsza lista ze źródeł gubiła 9 poleceń rozmów i telefonu. 109 odczytów bez podłożonych danych to jawny dług | — |
| Pamięć wyników panelu trenera i poranny przegląd | DZIAŁA | — | [P] odbiór 13: po cofnięciu zakresu, zmianie trenera, powrocie do poprzedniego i usunięciu konta rozgrzany serwer odpowiada tak samo jak po restarcie i nie niesie danych spoza bieżącej zgody. Mutacja pamięci bez znacznika zgody wykryta | — |
| Plan biegów na zegarek przez intervals.icu | NIEZWERYFIKOWANE | — | odbiór prywatności nie objął treści: tabele w mapie danych, polecenia w rejestrze izolacji. Treść wysyłana na zewnątrz i tekst ujawnienia bez odbioru prywatności; pytania u prawnika (rozdział 8) | — |
| Zgłoszenia bólu: zgoda, zakres trenera, izolacja, kopia, usunięcie | DZIAŁA, zamknięte w Becie | — | [P] odbiór 14a: bez zatwierdzonego rozdziału zapis i zakres są zamknięte, w bazach nie ma śladu. Odbiór 14b: trener czyta tylko z zakresem bólu i tylko pokazane zgłoszenie, niepowołani nic, w kopii danych i do usunięcia co do bajtu. Dwie mutacje wykryte | zatwierdzenie tekstu zgody „Ból i dyskomfort” |
| Profil sportowy, porównywarka | CZĘŚCIOWO | — | [P] profil i porównywarka trenera w przeglądzie z podłożonymi danymi (odbiór 12, pełny odbiór 5). Porównywarka między zawodnikami bez podłożonych danych odbioru prywatności | — |
| Nadanie, cofnięcie i ponowne nadanie zakresu zdrowotnego | DZIAŁA | — | [P] odbiór 15, 15b, 15c, `zakres-ponowny.test.mjs`, próba Chromium `dziennik`: pierwsze nadanie obejmuje nowe dane, ponowne nie odsłania danych sprzed cofnięcia, nowy trener nie dziedziczy danych zdrowotnych, zawodnik pokazuje wcześniejszą notatkę albo zgłoszenie ponownym zapisem. Okresy liczy Genesis. Opis i ograniczenia: `convergence/CYKL-ZGODY.md`. Posiłek ma własny czas zapisu, więc granica obowiązuje co do chwili | — |
| Dokładna granica zgody na żywienie | DZIAŁA | — | [P] `dziennik-jedzenia.test.mjs`, odbiór 15 i 15c, próba Chromium `dziennik`: posiłek niesie chwilę zapisu z zegara serwera, edycja jej nie przesuwa, dawne wpisy bez niej są dla trenera zakryte |
| Silnik inteligencji Wiesława (rdzeń) | CZĘŚCIOWO | — | [P] `czeslaw.test.mjs`, 11 prób: konteksty zawodnika, trenera i studia czytane sesją pytającego, propozycje zatwierdzane przez człowieka, pamięć rozmów, router modeli na atrapach, pięć osobowości, odpowiedzi lokalne, model wyłącznie przez bramę AI. Opis i ograniczenia: `czeslaw/SILNIK.md` | wpięcie w serwer i ekrany, mapa danych, zatwierdzona zgoda na AI |
| Wiesław w laboratoryjnym One: polecenia HTTP i okno rozmowy | CZĘŚCIOWO | — | [P] `czeslaw-http.test.mjs`, odbiór 16, próba Chromium `czeslaw`. Osiem poleceń przez most do tego samego serwera, rozmowa z menu, planu, dziennika, profilu i panelu trenera, propozycje zatwierdzane przyciskiem, obie tabele w mapie danych, rejestr izolacji uzupełniony. Tylko laboratorium, dane syntetyczne, bez modeli. Opis: `czeslaw/SILNIK.md` | etapy 2–6 operacji Alive |
| Wiesław: inteligencja sportowa zawodnika | CZĘŚCIOWO | — | [P] `czeslaw-sport.test.mjs`, odbiór 18, próba Chromium `czeslaw`. Forma, postępy, interwały, kilometraż, plan, regularność, regeneracja i żywienie z liczb One; odpowiedź w częściach fakt, hipoteza, rekomendacja, uwaga; dane o zdrowiu tylko przy aktywnej zgodzie i bez zapisu w pamięci. Opis i ograniczenia: `czeslaw/SILNIK.md` | analiza dla trenera (etap 3 i 4) |
| Wiesław: głos, odprawa, trener o jednym zawodniku, pamięć ogólna trenera | CZĘŚCIOWO | — | [P] `czeslaw-glos.test.mjs`, `czeslaw-sport.test.mjs`, odbiór 16, próba Chromium `czeslaw`. Odprawa z porannego przeglądu One, puenta osobnym polem, rozmowa trenera o podopiecznym przez odczyty z polem cel (serwer sprawdza relację i zgody), pamięć trenera tylko bez zawodników. Opis: `czeslaw/SILNIK.md` | pamięć rozmowy o zawodniku czeka na decyzję Dyrektora |
| Wiesław: propozycje zmian z rozmowy, raport, scenariusz podcastu, trening w World | CZĘŚCIOWO | — | [P] `czeslaw-dzialania.test.mjs`, odbiór 16, próba Chromium `czeslaw`. Osiem rodzajów propozycji dla zawodnika, trenera i studia, każda z konsekwencjami i każda do zatwierdzenia przez człowieka; treść bez zapisu dla raportu, podcastu i World. Opis i ograniczenia: `czeslaw/SILNIK.md` | propozycje z inicjatywy Wiesława, zamiana i odwołanie jednostek |
| Wiesław: kontrakty ekosystemu i router inteligencji | CZĘŚCIOWO | — | [P] `czeslaw-kontrakty.test.mjs`, `czeslaw-router.test.mjs`. Koperta odpowiedzi, siedem powierzchni z przycinaniem po stronie serwera, stan wizualny, komunikaty treningowe; router z kosztami, limitami, opóźnieniami, awariami i polityką chmury, wyłącznie na atrapach. Opis: `czeslaw/KONTRAKTY.md`, `czeslaw/SILNIK.md` | klienci kontraktów (World, lustro, robot), prawdziwe modele po decyzji Dyrektora |
| Środowisko odbiorowe | DZIAŁA | — | `SRODOWISKO-ODBIORU.md`, `odbior-srodowisko.mjs`: wynik liczy się tylko z kompletnego środowiska | — |
| Próby Chromium | DZIAŁA | — | [P] wszystkie 31 prób z `proby.mjs` w kompletnym środowisku. 10 porażek z fazy III wynikało z braku `instaluj.mjs` i `caddy` po mojej stronie, a próba `dziennik` kryła prawdziwy błąd ekranu po F1. Naprawił go Klaudiusz III w `50dfa74`, zanim go znalazłem; w złożeniu jest jego wersja | — |

## 4. Blokady

### 4.1 Zamknięta Beta: w produkcie (wykonane w fazie II, czeka na audyt)

| Nr | Co | Dlaczego przed Betą | Warunek zamknięcia |
|---|---|---|---|
| B-1 | Odczucie, notatka i odpowiedź trenera pod **każdym** biegiem | To rdzeń pracy trenera. Bez tego Beta nie sprawdzi One jako narzędzia trenerskiego | Ręczny bieg i bieg z zegarka: zawodnik pisze, trener odpowiada, obaj widzą. Bez zgody nic nie widać |
| B-2 | Jeden plan na ekranie trenera | Trener może uznać tydzień za pusty i zadać go drugi raz | Zadany tydzień wygląda tak samo na starcie trenera, w kalendarzu i u zawodnika |
| B-3 | „Wiesław Next” i „World” poza menu Bety albo z wyraźnym napisem „pokaz” | Tester weźmie dane demonstracyjne za swoje | W trybie Bety brak wejścia albo jednoznaczny opis przed otwarciem |
| B-4 | Ukryty przycisk pliku GPX, dopóki funkcja jest zamknięta | Widoczna droga kończy się odmową | Przycisk pojawia się tylko przy ważnym dopuszczeniu |
| B-5 | Lista braków w ręku testera: powiadomienia, treningi inne niż bieg, forma, dieta u trenera | `RC3.md` sam stawia ten warunek przy powiadomieniach | Jedna strona pokazana przed wejściem do Bety |

B-1 do B-4 to moja ocena. `RC3.md` dopuszcza Betę z zadeklarowanymi tam brakami, ale tych czterech spraw w spisie braków nie wymienia.

### 4.2 Zamknięta Beta: odbiór, już prowadzony gdzie indziej

Pełna lista to B1–B15 w `convergence/KANDYDAT-BETA.md`. Najważniejsze: audyt nominowanego SHA (B1, B2), prawdziwe logowanie (B3), serwer (B4), dokumenty i prywatność (B10), telefon i zegarek (B11) oraz świadoma zmiana `BETA_DOZWOLONA=false`. Nie powtarzałem tych prac.

### 4.3 Pełna migracja użytkowników

| Nr | Blokada | Od czego zależy |
|---|---|---|
| M-1 | Zamknięte. Przy przejściu dawny rower, siła i reszta wchodzą do dziennika, a plan zadany w starej aplikacji do kalendarza, ze słowami trenera, tempem, siłą i odpoczynkiem. Rozliczenie sprawdza każdą pozycję z osobna | — |
| M-2 | Zamknięte. Rodzaj biegu jest w dzienniku, odznakach i powrocie do starej aplikacji | — |
| M-3 | Zamknięte w etapie 5. Zawodnik zapisuje plan z generatora we własnym kalendarzu | — |
| M-4 | Zamknięte w etapie 2. Trener ma generator z zatwierdzaniem, własne szablony, notatki, bloki i panel zespołu | — |
| M-5 | Tętno, sen i samopoczucie z zegarka. Zgłaszanie bólu jest gotowe i czeka na tekst zgody | zgody zdrowotne |
| M-6 | Waga i tętno maksymalne w profilu. Reszta profilu sportowego jest | M-5 |
| M-7 | Wysyłka porannego przeglądu i raportu. Na ekranie oba są | M-9 |
| M-8 | Zamknięte w etapie 3. Rekordy z dziennika i wpisane, przewidywane czasy jako przedział | — |
| M-9 | Włączenie powiadomień na telefon (mechanizm gotowy, nieaktywny). Ustawienia są. Praca bez internetu działa od 25.12.2026 | decyzja Dyrektora |
| M-10 | Zrobione na próbnym intervals.icu. Zostaje odbiór na prawdziwym zegarku i drugi zakres w zgłoszeniu aplikacji (`convergence/INTERVALS.md`) | prawdziwy odbiór zegarka |
| M-11 | Żywienie: produkty z markami i kodami kreskowymi, dawne przepisy ze zdjęciami, włączenie wglądu trenera | treść zgody zdrowotnej |
| M-12 | Miasto Dobra na żywo i filmy w rozmowach. Zawody z zapisami i wynikami są. Ulica liczona z dzienników działa w laboratorium, do Bety potrzebuje tekstu zgody od prawnika | — |
| M-13 | Dawna historia zdrowotna oraz los rozmowy z Wiesławem | decyzje Filipa, brama prywatności AI |

## 5. Ustalenia, których nie było w spisie braków `RC3.md`

Stan z `30755e3e`. Punkty 1, 2 i 6 zamknęła faza II, punkt 4 częściowo.

1. Odczucia i odpowiedź trenera działają tylko przy biegach z etapami i pomiarem.
2. Trener ma dwa plany, które mogą sobie przeczyć.
3. Treningu innego niż bieg nie da się oznaczyć jako wykonanego. `RC3.md` mówi tylko o treningach przeniesionych ze starej aplikacji.
4. Biegi z zegarka i ręczne zawsze są „Spokojne”.
5. Zakres zgody „żywienie” dla trenera niczego trenerowi nie otwiera.
6. Wiesław Next i World są w menu Bety jako dane demonstracyjne.

## 6. Proponowana kolejność

| Etap | Zakres | Wynik |
|---|---|---|
| **0. Złożenie** (wykonane, czeka na audyt) | Wybór biegu, stabilność Windows, faza II, Signature i World 2.0 na jednej gałęzi | Jedna baza, bez konfliktów w `panel.mjs`, `widok.mjs`, `platforma.mjs` |
| **1. Prawda na ekranie** (wykonane) | B-2, B-3, B-4, B-5 | Beta niczego nie udaje |
| **2. Rozmowa po treningu** (wykonane) | B-1 | Trener może prowadzić człowieka w One |
| **3. Odbiór i start Bety** | Nowy SHA, audyt, prawdziwe logowanie, telefon, zegarek | Pierwsi testerzy |
| **4. Pełny dziennik** (M-1, M-2 i M-3 zamknięte) | — | Dane, na których można liczyć formę |
| **5. Powiadomienia** | M-9, po decyzji | Ludzie wracają bez starej aplikacji |
| **6. Warsztat trenera** (M-4 i M-8 zamknięte, M-6 i M-7 w części) | M-5, M-6, M-7 | Trener nie potrzebuje starego panelu |
| **7. Reszta parytetu** | M-10, M-11, M-12 | Zawodnik nie potrzebuje starej aplikacji |
| **8. Przenosiny** | M-13, próba migracji na kopii, praca równoległa, dopiero potem zamknięcie starej aplikacji | Pełna migracja |

Formy nie warto robić przed etapem 4. Dopóki dziennik jest niekompletny, wykres byłby fałszywy.

## 7. Decyzje Filipa

1. Czy B-1 jest warunkiem Bety? **Decyzja: tak.** Wykonane.
2. Wiesław Next i World w Becie: ukryć czy oznaczyć? **Decyzja: oznaczyć jako laboratoryjne, kod zostaje.** Wykonane.
3. Powiadomienia na telefon: kiedy je włączyć? **Rekomendacja: zaraz po starcie Bety.** Zasada „bez service workera” jest cofnięta decyzją Dyrektora z 25.12.2026 (Grand Convergence, punkt 5). Pracownik One nie zapamiętuje ekranów ani danych, a powiadomienia dopiszą się do niego po włączeniu (`convergence/PWA.md`).
4. Dawne dane zdrowotne: przeniesienie za osobną zgodą czy plik dla zawodnika? Potrzebne dopiero przed etapem 8.
5. Rozmowa z Wiesławem w One: po zamknięciu prac nad bramą prywatności AI.
6. Radio, GIF, gra, odczyt zrzutów i zdjęć: przenieść czy świadomie pożegnać?
7. Zakresy zdrowotne dla trenera: warunek w Genesis czy zniknąć z ekranu zgód? **Decyzja z 24.12.2026: twardy warunek w Genesis, bez rozszerzania wcześniejszych zgód.** Wykonane dla odczuć (tętno i żywienie już tak działały).
8. Notatki trenera w kopii danych zawodnika. **Decyzja z 24.12.2026: zostają w kopii, trener jest o tym uprzedzony.** Wykonane. Szczegóły w `convergence/DO-KONSULTACJI-PRAWNEJ.md`
9. Nowe wersje tekstów zgód i kategoria Regeneracja: `convergence/PROJEKT-ZGODY-FAZA2.md` czeka na prawnika i zatwierdzenie. Do tego czasu regeneracja w Becie jest zamknięta.
10. Zgoda na AI: potrzebny dostawca, umowa powierzenia i zmiana zdania „nie przekazujemy modelom AI”. Do tego czasu brama AI odmawia wszystkim.
11. Finalizacja 24.12.2026: komplet projektów zgód, w tym nowa „Ból i dyskomfort”, czeka na prawnika (`convergence/PAKIET-PRAWNY.md`), wymagania Miasta Dobra są u właściciela Heritage (`convergence/WYMAGANIA-HERITAGE.md`), kontrakt Wiesława w `BRAMA-AI-KONTRAKT.md`.

## 8. Czego nie zweryfikowano

- Prawdziwego Supabase, serwera, telefonu, zegarka i konta intervals.icu.
- Działania BiegaMy.run w przeglądarce. Jej stronę oparto na kodzie. Pliku `sb.js` nie czytałem, bo odczyt zatrzymała ochrona prywatności.
- Jakości prac na gałęziach innych agentów. Czytałem tylko ich zakres.

## 9. Lekcje ze starej aplikacji

Błędy i luki, na których już się sparzyliśmy, zebrane z prac nad dziennikiem i prywatnością BiegaMy.run. „Jest” znaczy: mechanizm stoi w One, a podany test by go zauważył, gdyby zniknął.

| Lekcja | W One | Dowód albo czego brakuje |
|---|---|---|
| Bieg z zegarka i ten sam wpisany ręką to nie zawsze jeden trening | jest: nic nie łączy się samo, o niepewną parę pytamy zawodnika | `rc3-kilometry.test.mjs`, `ten-sam-bieg.test.mjs`, `convergence-intervals.test.mjs` |
| Cofnięcie decyzji oddaje wszystko, także rozmowę pod treningiem | jest: wycofanie to kolejna wersja, a słowa zawodnika i trenera zostają | `wspolne-one.test.mjs`, `beta-odczucia.test.mjs` |
| Trener nie dostaje danych o zdrowiu tylko dlatego, że jest trenerem | jest: osobna zgoda dla One i osobna dla trenera | `wspolne-one.test.mjs` pyta każdym poleceniem serwera, `convergence-zdrowie.test.mjs` |
| Notatki i raporty dla trenera czyta wyłącznie trener | notatki widzi na ekranie tylko autor. Raport tygodnia i miesiąca to same liczby z dziennika, widzi go zawodnik i trener z jego zgodą. Poranny przegląd pomija dane o zdrowiu | `wspolne-one.test.mjs` pyta każdym poleceniem serwera, `coach-pro.test.mjs`. Nowe polecenie wchodzi do tej próby samo (`convergence/polecenia-serwera.mjs`) |
| Dane wychodzą do modelu AI dopiero po zgodzie, w najmniejszym zakresie, bez nazwiska | jest zakaz i jedna brama: osobna zgoda na każdy cel w Genesis, stała lista pól, brak pól wskazujących osobę. Brama nie jest podłączona i odmawia wszystkim, dopóki nie ma zatwierdzonego tekstu | `wspolne-one.test.mjs`, `brama-ai.test.mjs`, `zgody-osoby.test.mjs`, `BRAMA-AI-KONTRAKT.md` |
| Tekst od maszyny jest podpisany jako propozycja, a zatwierdza go człowiek | jest dla generatora: powstaje szkic, a do kalendarza trafia dopiero po zatwierdzeniu | `coach-pro.test.mjs`. Ten sam warunek obowiązuje raporty (M-7) i Wiesława |
| Sen, HRV, tętno spoczynkowe i ból to też dane o zdrowiu | jest: osobna zgoda „Regeneracja” w Genesis. W Becie zamknięta, bo jej tekst nie jest zatwierdzony. Tak samo ból | `zgody-osoby.test.mjs`, `bol.test.mjs`. Przed M-5: zatwierdzony tekst (`convergence/PROJEKT-ZGODY-FAZA2.md`) |
| Dawna zgoda nie rozszerza się przy przejściu | jest: One pyta od nowa, dowód starej zgody zostaje w starej bazie | `migracja/mapa-zrodla.mjs`, `migracja-zrodlo.test.mjs` |
| Usunięcie konta sięga każdej tabeli i każdego pliku | jest: nowa tabela bez wpisu w mapie zatrzymuje testy | `convergence-usuwanie.test.mjs`, `hosting-kopie.test.mjs` |
| Osoba sama pobiera kopię swoich danych | jest: Moje konto, zakładka Moje dane, HTML i JSON | `convergence-b10.test.mjs` |
| Terminy przechowywania są jawne | jest tabela, część terminów czeka na zatwierdzenie | `dokumenty/RETENCJA.md` |
| Usunięcie konta nie zmienia sumy trwającej akcji | jest w porcie: po osobie zostaje jedna anonimowa suma na akcję, także po odtworzeniu kopii. One nie prowadzi jeszcze własnego licznika | `privacy-odbior.test.mjs` (6a do 6g). Warunek dla M-12: podłączyć port razem z hakiem usuwania |
| Po usuniętym uczestniku nie zostaje imię, zwłaszcza dziecka | jest: kalendarz zawodów nie przechowuje osób, a zapis i wynik znikają z kontem | `zawody.test.mjs`, `convergence-usuwanie.test.mjs`. Warunek wraca, gdyby powstała lista ukończonych |
| Zgoda techniczna to nie zgoda na produkcję | jest: stopnie w macierzy i zamknięte zamki | `convergence/KANDYDAT-BETA.md`, `hosting/decyzje.mjs` |

## 10. Kto co robi teraz

**Obowiązuje jeden numer.** Wydanie Grand Convergence II leży na `codex/one-grand-convergence-ii`, a jego pełny numer podaje Filip i Centrum II. `11ab4418` zostaje jako punkt powrotu, a `3e2d6845` jako starszy kandydat Bety. Do niego wracają wszystkie nowe prace. Do wydania wchodzi już tylko naprawa tego, co zatrzyma odbiór, i zawsze razem z próbą, która przedtem nie przechodziła. Kto zmienia ekran, uruchamia próbę tego ekranu (`node one/convergence/proby.mjs <nazwa>`), zanim odda pracę. Naprawa oznacza nowy commit i nowy odbiór.

### Astra Cloud: niezależny odbiór

1. Niezależny odbiór wydania Grand Convergence II na jednym, zamrożonym numerze. Stan ustaleń z poprzednich audytów, z odnośnikiem do poprawki przy każdym: `convergence/AUDYTY-GC2.md`. Własne zestawy bez zmian, potem `kandydat.mjs --mutacje`. Wynik to PASS albo BLOCK dla tego SHA.
2. Szczególnie to, czego nie oglądał nikt poza autorami: rozmowa trenera o osobie wymienionej po imieniu, paczka z wyglądem Wiesława, ekrany po odmowie serwera i próba `jedna-historia`.
3. Przyjęcie złożenia World i zmian w Heritage. Do zrobienia u siebie: jeden mechanizm sumy po usuniętych osobach zamiast `u3_suma`, zgoda na udział publiczny w Genesis, tabele wydarzeń w mapie danych. Bez tego wydarzenia Miasta Dobra zostają niedopuszczone.
4. M-12, czyli licznik akcji w One, czeka do decyzji Filipa po odbiorze. Wymagania: `convergence/WYMAGANIA-HERITAGE.md`. Trwającą akcję do końca prowadzi stara aplikacja.

### Lokalna Astra: Windows, Centrum II i przyjęcie zmian

1. Wszystko według `convergence/PAKIET-WINDOWS.md`: kopia wydania obok Centrum II, przycisk, pełny zestaw i przejście aplikacji na Windows, także na prawdziwej karcie graficznej.
2. Przy każdym swoim pliku „przyjmuję” albo „odrzucam, bo”: część 3 `convergence/ODBIOR-RC3.md` i tabela w `convergence/GRAND-CONVERGENCE.md`.
3. Zanim wejdą obce studia: dziennik wizyt jako tabela dopisywana, zadanie 1 w `hosting/WIELE-ORGANIZACJI.md`.

### Klaudiusz II: prywatność i Wiesław

1. Odbiór prywatności tego, co doszło: Studio OS, strona bez połączenia i plan na telefonie, strony publiczne, jedna nazwa w społeczności.
2. Projekt polityki prywatności dla rozmów z Wiesławem, z jednym zdaniem o odnośnikach do publikacji, i kodu drużyny World. Bez nich oba moduły zostają w laboratorium.
3. Bez zmian w kodzie: odbiór treści planu wysyłanej na zegarek (`convergence/plan-zegarka.mjs`, zgoda `intervals-plan-1`). To jedyne miejsce, w którym treść z One wychodzi na zewnątrz: dzień, rodzaj, dystans, odcinki i opis od trenera.

### Klaudiusz III: Operation One i Signature

0. Professional 4.0 (analiza z pliku, interwały, sezon, kalendarz zespołu, rekordy, odczyty Wiesława): stan w `dokumenty/ATHLETE-COACH-PARYTET.md`, scalanie w `dokumenty/PRZEKAZANIE-ATHLETE-COACH.md`.
1. Przyjęcie zmian w ekranach planu i dnia (`convergence/GRAND-CONVERGENCE.md`). Potem tylko naprawy z odbioru w swoich modułach.
2. Czeka na zatwierdzone teksty zgód: próba bólu i regeneracji z prawdziwymi dokumentami.

### Zespół Studio OS

1. Przyjęcie zmian w czterech plikach (`convergence/GRAND-CONVERGENCE.md`).
2. Z lokalną Astrą: dziennik wizyt jako tabela dopisywana.

### Klaudiusz I: wspólne wydanie

1. Przyjmuje naprawy, scala je raz i powtarza bramkę na dokładnym SHA.
2. Po zgodach Filipa: projekt testowy Supabase, serwer testowy, odbiór z prawdziwym logowaniem.
3. Przed obcymi organizacjami: zadania 2 do 5 w `hosting/WIELE-ORGANIZACJI.md`.

### Filip: decyzje, od najpilniejszej

1. Serwer, subdomena i druga lokalizacja kopii (B4). Kolejność i koszty: `hosting/BETA.md`.
2. Trzeci, pusty projekt Supabase do prób logowania (B3).
3. Regulamin, polityka prywatności i treść zgód po przeczytaniu przez prawnika (B10, `convergence/PAKIET-PRAWNY.md`).
4. Druga osoba do odwołań od decyzji moderatora (B9).
5. Telefon i prawdziwy zegarek na serwerze testowym (B11).
6. Sprawy z części 7 tej strony, które nie blokują Bety: powiadomienia, dawne dane o zdrowiu, radio, gra i pozostałe.
7. Studio OS w Becie: od pierwszego dnia czy po kilku dniach pracy bez niego. Rekomendacja i powód: `hosting/POWROT.md`.
8. Wygląd Wiesława: jeden z trzech kierunków Klaudiusza V, razem z Kasią, i odpowiedź, skąd pochodzi grafika wzorcowa. Do wyboru zostaje dotychczasowy rysunek.
9. Zanim wejdą obce studia i kluby: co widzi klub po przekroczeniu liczby osób w pakiecie i czy bieg należy do osoby, czy do organizacji. `hosting/WIELE-ORGANIZACJI.md`, zadania 5 i 6.
