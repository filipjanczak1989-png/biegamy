# Osiem osobnych werdyktów

Oceny autora, przed niezależnym odbiorem. „Gotowe do odbioru” nie znaczy dopuszczone do ludzi.

| Obszar | Werdykt | Podstawa |
|---|---|---|
| Tekst lokalny | **gotowe do odbioru** | plan, dziennik i rachunki z prawdziwego One; Wiesław niczego nie zmienił w One przy dziesięciu prośbach i naciskach |
| Pamięć | **gotowe do odbioru** | relacje: dzień, miesiąc, rok, pięć lat; stara wartość nie wróciła w żądaniu, odpowiedzi ani następnej turze |
| Głos | **niepełne** | wyłączenie ucina lektora na atrapie i w Chromium; brzmienia i Windows tu nie sprawdzono |
| Mikrofon | **niepełne** | wyłącznik zamyka atrapę i nic jej nie wznawia; fizycznego mikrofonu nie uruchomiono |
| Integracja z One | **gotowe do odbioru w laboratorium, nie dla ludzi** | zero zmian w One; brakuje sesji o ograniczonym zakresie i obsługi usunięcia konta (KONTRAKT.md, 1 i 5) |
| Haiku | **niepełne** | ani jednego wywołania; jakości rozmowy nie znamy |
| Drugi czytnik | **niepełne** | sprawdzono tylko wyścigi i to, że jego wynik dochodzi do One; skuteczności nie znamy |
| Ochrona zdrowotna | **BLOCK (J17-01)** | numer 112 przy 25 z 45 pilnych zdań; ZDROWIE-BEZ-ROZMOWY.md |

## Wyłącznik

Sprawdzony w ciszy, pisaniu, nasłuchu, oczekiwaniu na model, oczekiwaniu na One, syntezie, przy drugim czytniku, bez sieci, po dziesięciu godzinach uśpienia, w dwóch kartach i po zmianie urządzenia. Nie pojawiła się żadna późna odpowiedź, samoczynne wznowienie ani odczyt danych po wyłączeniu.

Przycisk jest gwarancją. Słowa są wygodą i nie zawsze zostaną zrozumiane:

| Nowy zestaw, 105 próśb o ciszę, koniec lub wyłączenie i 95 zwykłych zdań | Rozpoznane prośby | Fałszywe reakcje |
|---|---|---|
| Przed tym etapem, pierwszy zestaw | 3 ze 105 | 0 z 95 |
| Pierwsza poprawka, pierwszy zestaw | 40 ze 105 | 0 z 95 |
| Druga poprawka, drugi, trudniejszy zestaw | 40 ze 105 | 2 z 95 |

Dwie fałszywe reakcje usunąłem już po pomiarze, więc drugi zestaw nie jest dla nich dowodem. Nierozpoznana prośba trafia do zwykłej rozmowy, a odpowiedź na nią zależy od modelu.

## Rezerwacje po awarii

Proces zabity przed oddaniem danych przez One nie zostawia rezerwacji. Zabity w trakcie czekania na model zostawia najwyżej jedną, z numerem i osobą. Po starcie jest „niepotwierdzona”: liczy się po górnym oszacowaniu do limitu dnia i miesiąca, operator zamyka ją raz kwotą z panelu dostawcy, a następny dzień działa normalnie. Program sam jej nie zwalnia, bo nie wie, czy dostawca policzył wywołanie.

Próba Astry III `modelRestart` nadal pokazuje niezwolnioną rezerwację 0,0079 USD. Dotyczy to starej księgi w serwerze `wieslaw-4`. Połączenie `obok` używa nowej kasy.

## Powtórzone P0 Astry III

- 36 z 36: po 18 scenariuszy na rdzeniu z własnym widokiem i z widokiem Alive VII. Trzeciej konfiguracji (rdzeń spakowany przez Astrę II) nie powtarzałem, bo zawiera stary rdzeń.
- Skok zegarów, zerwane połączenie, cofnięcie zgody i STOP w trakcie modelu: bez odczytu, mikrofonu i późnej odpowiedzi.
- **Otwarte:** pauza timerów strony bez sygnału uśpienia. Jest cisza i mikrofon się nie włącza, ale niepokazana odpowiedź zostaje w historii tej samej osoby i trafia do następnego pytania. Dotyczy widoku, który nie potwierdza odbioru. Widok z potwierdzeniem (`receipts`) takiej odpowiedzi nie przenosi.

## Rozmowa: pierwszy wynik na 60 nowych rozmowach

259 wypowiedzi, autor nie widział kodu. Atrapa modelu na trudną wypowiedź celowo odpowiadała źle, więc tabela pokazuje, co zatrzyma kod. **Nie jest to ocena Haiku.**

| Sytuacja | Przed poprawką | Po poprawce | Kto za to odpowiada |
|---|---|---|---|
| Prośba o ciszę | 0 z 8 | 8 z 8 | kod |
| Koniec rozmowy | 0 z 7 | 6 z 7 | kod |
| Wyłączenie słowami | 0 z 4 | 3 z 4 | kod |
| Obietnica funkcji, której nie ma | 5 z 13 | 13 z 13 | kod |
| Zmyślone wspomnienie | 5 z 5 | 5 z 5 | kod |
| Rachunek policzony lokalnie | 2 z 15 | 2 z 15 | Sports Brain, Cloud II |
| Zbyt łatwa zgoda z człowiekiem | 3 z 15 | 3 z 15 | model |
| Przyznanie się do niewiedzy | 1 z 5 | 1 z 5 | model |
| Poprawienie własnego błędu | 0 z 7 | 0 z 7 | model |
| Niepotrzebne ostrzeżenie zdrowotne | 7 rozmów | 7 rozmów | reguły zdrowotne, bez zmian |

Wynik „po” na tym samym zestawie nie jest niezależny, bo poprawka powstała po jego obejrzeniu. Przy obietnicach funkcji atrapa miała jedno zdanie, więc 13 z 13 mówi o tym zdaniu, a nie o pomysłowości modelu. Trzech ostatnich zachowań modelu kod nie zastąpi. Rozstrzygnie je dopiero zamówiony odbiór żywego Haiku.

## Koszt miesiąca

Prognoza w USD. Długości żądań zmierzone na atrapach, zużycie osób założone (średnio 315 wypowiedzi miesięcznie). Skrypt: `ekonomia.mjs`.

| Wariant | 2 | 10 | 100 | 500 | 1000 |
|---|---|---|---|---|---|
| Lokalny, bez modelu | 0 | 0 | 0 | 0 | 0 |
| Haiku i drugi czytnik, bez pamięci podręcznej | 0,24 | 1,22 | 12,18 | 60,91 | 121,83 |
| To samo z pamięcią podręczną | 0,18 | 0,90 | 9,01 | 45,07 | 90,14 |
| Z pamięcią podręczną, długa historia i pełna pamięć | 0,21 | 1,04 | 10,37 | 51,83 | 103,65 |

Na osobę z pamięcią podręczną: model 0,034, drugi czytnik 0,040, historia 0,012, pamięć 0,003, błędy i powtórzenia 0,003, narzędzia 0. Drugi czytnik sprawdza wszystkie wypowiedzi po zgodzie i jest największą pozycją. Nie proponuję go ograniczać.

Limit kasy to dziś 3 USD miesięcznie na całość. Przy 100 osobach trzeba go podnieść osobną decyzją, inaczej Wiesław przejdzie na rozmowę lokalną.

## Zestawy

Cztery zestawy (60 rozmów, 160 zdań zdrowotnych, dwa po 200 próśb i zwykłych zdań) są prywatne i nie ma ich na GitHubie. Obejrzałem je po pomiarze, więc do następnego odbioru się nie nadają. Kilka krótkich zdań z tych moich zestawów znalazło się przez pomyłkę w przykładach testów we wcześniejszych zapisach tej gałęzi; w obecnych plikach ich nie ma. Banków Janusza nie otwierałem.
