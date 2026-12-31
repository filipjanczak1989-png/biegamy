# Cykl życia zakresu zdrowotnego: nadanie, cofnięcie, ponowne nadanie

Operation Genesis, Final Consent Fix. 24.12.2026. Dla Klaudiusza I (wspólne wydanie), Klaudiusza III (funkcje sportowe) i Astry Cloud (audyt).

## Zasady (decyzja Dyrektora)

1. Pierwsze nadanie zakresu obejmuje nowe dane. Wcześniejszą historię zawodnik udostępnia świadomie.
2. Cofnięcie odbiera dostęp natychmiast.
3. Ponowne nadanie nie odsłania wcześniejszych danych.
4. Zawodnik zachowuje własną historię i może świadomie udostępnić jej wybrane elementy.
5. To samo obowiązuje raporty, statystyki pochodne, pamięć podręczną i przyszłe integracje AI.

## Co było nie tak

Polityka prywatności mówi: „Ponowna zgoda nie odsłania tego, co było przed jej cofnięciem”. Dla zgody na treningi i plan to była prawda. Dla zakresów zdrowotnych nie: zawodnik cofał trenerowi sam zakres, nadawał go znowu, a trener znów widział dane sprzed cofnięcia. Klaudiusz III wykrył to przy bólu i przygotował cztery reprodukcje. Dotyczyło odczuć, tętna, żywienia i bólu. Regeneracji trener nie czyta żadną drogą. Do tego nowy trener z zakresem żywienia dostawał posiłki z czasu poprzedniego trenera, a pierwsze nadanie każdego zakresu odsłaniało całą wcześniejszą historię.

## Jedna reguła, istniejący mechanizm

Genesis już prowadził okresy zgody dla planu i treningów (`genesis/most-one.mjs`, numer ostatniej decyzji na zakres). Ten sam mechanizm obejmuje teraz zakresy zdrowotne: z tej samej historii decyzji Genesis liczy **początek bieżącego okresu** każdego zakresu z listy `ZDROWIE` (`poczatkiZakresow`).

Trener dostaje dane zakresu zdrowotnego tylko wtedy, gdy zostały zapisane **od początku bieżącego okresu tego zakresu**:

- zakres nadany pierwszy raz: początek to chwila nadania,
- zakres cofnięty: okresu nie ma,
- zakres nadany ponownie: początek to chwila ponownego nadania, a dane zapisane w tej samej milisekundzie liczą się jeszcze jako dawne,
- kolejny trener: liczą się tylko decyzje wobec niego, więc każdy zakres zaczyna od jego własnego nadania i niczego nie dziedziczy.

One pyta o to jedną funkcją, `p.poczatekZakresu(sesja,konto,zakres)` (`platforma.mjs`). Pyta trener i pyta zawodnik, żeby ekran zawodnika mówił to samo, co zobaczy trener. Brama AI pyta tą samą funkcją Genesis (`poczatekZGenesis`).

Nowy zakres zdrowotny dostaje regułę z samego wpisania do `ZDROWIE`. Autor nowej drogi odczytu musi zapytać o `poczatekZakresu` w miejscu, w którym wydaje dane trenerowi.

## Per zakres

| Zakres | Co trener widzi | Jak zawodnik świadomie pokazuje wcześniejszą rzecz |
|---|---|---|
| odczucia | oceny i notatki zapisane od nadania | zapisuje ocenę jeszcze raz z zaznaczeniem „dla trenera” |
| ból | wersje zgłoszeń zapisane od nadania, bez wcześniejszej historii zgłoszenia | zapisuje zgłoszenie jeszcze raz z zaznaczeniem „dla trenera” |
| tętno | tętno okrążeń zapisanych w One od nadania (liczy się chwila importu, nie dzień biegu) | importuje plik biegu ponownie; osobnego przycisku nie ma |
| żywienie | posiłki zapisane po nadaniu, co do milisekundy, także dopisane za wcześniejsze dni. Poprawiony dawny posiłek pozostaje dawny | nie ma takiej drogi. Edycja celowo nią nie jest |
| regeneracja | nic: trener nie ma drogi odczytu | — |

## Treningi po ponownej zgodzie (RC15-04)

Dla treningów decyduje chwila zapisu, a nie dzień biegu. Bieg sprzed ponownej zgody, dopisany po niej, trafia do trenera. Czy tak ma być, rozstrzyga Dyrektor razem z treścią zgody. Od 1.4.6 zawodnik widzi przy wpisie jedno z dwóch zdań: że trener go widzi, choć jest sprzed ponownej zgody, albo że trener go nie dostał. Trener tych oznaczeń nie dostaje.

## Gdzie reguła jest zastosowana

| Plik | Co |
|---|---|
| `genesis/most-one.mjs` | `poczatkiZakresow`: początek okresu każdego zakresu z historii decyzji |
| `platforma.mjs` | `poczatekZakresu`; przenosi początki przy każdej zmianie w Genesis |
| `convergence/tozsamosc.mjs` | początki, tak jak numery okresów, nie wychodzą do trenera w profilu osoby |
| `rozmowa-treningu.mjs` | ocena i notatka pod treningiem, odpowiedzi trenera, „czekają na odpowiedź”. Stąd biorą dane sygnały formy, analiza i raport okresu |
| `pomiar-biegu.mjs` | ocena przy biegu z planu (okrążenia zostają, ocena pusta) i tętno okrążeń |
| `historia-serii.mjs` | ocena serii mobilności |
| `bol.mjs` | zgłoszenia, ich historia, licznik nowych, sygnał w Zespole, potwierdzenie przeczytania |
| `klub.mjs`, `dziennik-jedzenia.mjs` | chwila pierwszego zapisu posiłku (`zdarzenia.zapisano`), filtr w odczycie dnia trenera, pole `widoczneOd` z chwilą i dniem początku okresu |
| `zespol-trenera.mjs` | znacznik pamięci panelu zawiera początek zakresów odczuć i bólu |
| `brama-ai.mjs` | trener nie przekaże modelowi rekordów zdrowotnych sprzed dnia nadania zakresu (`dane-sprzed-zgody`) |
| `widok-treningow.mjs` | ekran zawodnika nie obiecuje, że notatka sprzed zgody dojdzie do trenera sama |

## Sprawdzone

- `zakres-ponowny.test.mjs`: cztery reprodukcje Klaudiusza III, bez zmiany treści prób, w stałym zestawie.
- `privacy-odbior.test.mjs`, odbiór 15: pięć zakresów po kolei, cofnięcie, ponowne nadanie, otwarta strona trenera, restart, raporty pochodne, pamięć panelu, ekran zawodnika, świadome ponowne pokazanie, kopia danych, zmiana trenera, były trener.
- odbiór 15b: tętno nowego i dawnego biegu po ponownym nadaniu.
- odbiór 15c: pierwsze nadanie wszystkich zakresów naraz nie odsłania wcześniejszej historii; nowe dane w każdym zakresie są widoczne od razu.
- `zgody-osoby.test.mjs`: początki liczone w Genesis, krok po kroku.
- `brama-ai.test.mjs`: dwie próby okresu zakresu.
- Próba Chromium `dziennik`: notatka sprzed zgody zostaje zakryta, ekran zawodnika mówi „Ten wpis widzisz tylko Ty”, po ponownym zapisaniu trener ją widzi; wczorajszy posiłek zakryty, posiłek po zgodzie widoczny.
- Mutacje: 17 wzorców cyklu w `convergence/mutacje-zgod.mjs` (cały zestaw 99 z 99) i cztery ręczne w bramie AI. Wyniki i to, co przeżyło po drodze: `ODBIOR-PRYWATNOSC.md`.

## Ograniczenia

1. **Żywienie, granica co do chwili: zamknięte 25.12.2026.** Szczegóły w ostatnim rozdziale.
2. **Świadome udostępnienie wybranych elementów** istnieje dla ocen i zgłoszeń bólu (ponowny zapis). Dla tętna wymaga ponownego importu pliku. Dla posiłków nie istnieje. Osobny ekran „pokaż trenerowi wcześniejszą historię” byłby nową funkcją i nie powstał.
3. **Ekran biegu z planu.** Jedno zaznaczenie pokazuje trenerowi okrążenia i ocenę. Ocena sprzed zgody na odczucia jest dla trenera zakryta, a ekran zawodnika tego nie rozróżnia. Ekrany dziennika treningów i bólu rozróżniają.
4. **Ekran trenera przy żywieniu** dostaje `widoczneOd`, ale `widok-zywienia.mjs` go nie pokazuje. Trener widzi puste dni bez wyjaśnienia.
5. **Oceny serii mobilności** mają regułę w kodzie, bez własnej próby i mutacji.
6. **Brama AI pilnuje granicy co do dnia**, bo zna tylko dzień rekordu. Dokładnej granicy pilnuje moduł, który ma czytać dane tą samą drogą co trener (kontrakt, rozdział o okresie zakresu). Brama nie jest podłączona do produktu.
7. **Zegar.** Reguła porównuje czas decyzji w Genesis z czasem zapisu w One. Oba pochodzą z zegara serwera. Cofnięcie zegara mogłoby odsłonić albo zakryć dane z okolic zmiany.
8. **Dane z migracji i z laboratorium.** Zgoda przeniesiona ze starej aplikacji ma w Genesis chwilę przeniesienia. Dane zdrowotne przeniesione przed tą chwilą trener zobaczy dopiero po ponownym zapisie. Dotyczy tylko zakresów zdrowotnych, których migracja nie przenosi (przenosi plan i treningi), więc dziś nie ma takich danych.

## Czego nie zmieniłem

Tekstów zgód, polityki prywatności, regulaminu. Projekty zgód pozostają nieaktywne. Proponowane zdanie dla zawodnika o nowej zasadzie jest w `PROJEKT-ZGODY-FAZA2.md`.

## Uzupełnienie ze wspólnego wydania (25.12.2026, Klaudiusz I)

Reguła bez zmian. Zmieniło się to, co ją otacza. Próby: `pierwsze-nadanie.test.mjs`, `zdrowie` i `dziennik` w Chrome.

| Czego dotyczy | Stan we wspólnym wydaniu |
|---|---|
| Żywienie, posiłki | granica co do chwili zapisu, rozdział niżej |
| Żywienie, cele | trener nie dostaje celów kalorycznych ani makro z dni sprzed zgody. Cel obowiązujący od dnia zgody widzi, także ustawiony wcześniej, bo dotyczy nowych posiłków |
| Ograniczenie 3, ekran biegu z planu | zamknięte. Zawodnik czyta, że trener widzi bieg, ale nie dawną ocenę, i że pokaże ją ponowny zapis |
| Ograniczenie 4, ekran trenera przy żywieniu | zamknięte. Ekran podaje chwilę, od której trener widzi posiłki, i mówi, czego pusty dzień nie znaczy |
| Ograniczenie 5, oceny serii mobilności | zamknięte. Mają własną próbę i dwie usterki |
| Moje konto | zakładki „Dane o zdrowiu” i „Zgody” mówią, że zgoda obejmuje nowe dane |

Sprostowanie do tabeli „Per zakres”: ponowny import tego samego pliku z tym samym przypisaniem okrążeń One uznaje za powtórzenie, więc tętno zostaje zakryte. Odsłania je dopiero import z innym przypisaniem i ponowne udostępnienie. Prostej drogi do pokazania dawnego tętna i dawnych posiłków dziś nie ma.

## Żywienie: dokładna granica zgody (25.12.2026, Klaudiusz III)

Mechanizm zgód bez zmian. Granicę dalej podaje Genesis przez `p.poczatekZakresu`, a posiłek dostał brakującą połowę porównania.

| Sytuacja | Co się dzieje |
|---|---|
| Nowy posiłek, z dowolnego ekranu | serwer zapisuje chwilę w `zdarzenia.zapisano`. Klient jej nie podaje i nie może jej podać |
| Pierwsze i ponowne nadanie | trener dostaje posiłek tylko, gdy `zapisano > początek`. Dzień posiłku nie ma znaczenia |
| Wpis wsteczny | posiłek za wczoraj, zapisany po zgodzie, to nowa dana i trener go widzi |
| Edycja | chwila pierwszego zapisu się nie zmienia. Dawny posiłek pozostaje zakryty, widoczny pozostaje widoczny |
| Ponowienie tego samego zapisu | niczego nie zmienia |
| Usunięcie i wpisanie od nowa | nowy wpis, z nową chwilą. To osobna decyzja zawodnika, a nie skutek poprawki |
| Baza sprzed tej zmiany | kolumna powstaje przy starcie, dawne posiłki mają w niej pustą wartość. Nieznana chwila oznacza „zakryty”, także po edycji. Zawodnik widzi wszystko |
| Sumy, tydzień, składniki | liczą tylko to, co trener widzi. Dnia zgody i dni przed nią nie porównujemy z celem, bo trener może je znać częściowo |

`widoczneOd` w odpowiedzi `zywienie` to teraz `{chwila,dzien}` zamiast samego dnia. Dodatkowy skutek: trener, który miał zgodę przed aktualizacją, przestaje widzieć posiłki zapisane przed nią. W Becie wgląd w żywienie i tak jest zamknięty treścią zgody.

Pytanie do Klaudiusza II: czy zawodnik ma mieć przycisk „pokaż ten dawny posiłek trenerowi”. Nie powstał, bo byłby nową funkcją.
