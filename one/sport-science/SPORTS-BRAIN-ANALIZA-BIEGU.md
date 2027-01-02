# Sports Brain — analiza jednego biegu

Zawodnik wgrywa trening raz. Na tym samym ekranie ma podsumowanie, mapę, wykresy, międzyczasy, powtórkę i przycisk **„Co sądzisz o tym biegu?”**. Odpowiedź liczy przeglądarka. Nic nie wychodzi z telefonu i nie jest potrzebne AI.

- Do obejrzenia: `DEMONSTRATOR.html` (jeden plik, działa bez internetu, 24 zmyślone biegi).
- Jest już w One (łatka 17). Rozszerzenie: `RUNNING-SCIENTIST.md`.
- Przykłady z wynikami: `PRZYKLADY-ANALIZ.md`.

## Z czego się składa

| Plik | Co robi |
|---|---|
| `fakty-biegu.mjs` | umowy liczbowe, zapis liczb, budowa jednego faktu ze źródłem |
| `analiza-biegu.mjs` | podstawy, tempo, tętno, kadencja, trasa, momenty, jakość |
| `powtorzenia-biegu.mjs`, `plan-powtorzen.mjs` | znajduje powtórzenia i przerwy |
| `plan-biegu.mjs` | plan z chwili biegu kontra wykonanie |
| `historia-biegu.mjs` | podobne biegi, okresy, rekordy |
| `charakter-biegu.mjs` | rodzaj biegu albo uczciwe „nie wiem” |
| `calosc-biegu.mjs` | składa powyższe w jeden raport |
| `pytania-biegu.mjs` | rozumie pytanie po polsku |
| `odpowiedzi-biegu.mjs` | odpowiedź szablonowa, bez AI |
| `pakiet-biegu.mjs`, `walidator-biegu.mjs` | minimalny pakiet dla Wiesława i kontrola jego liczb |
| `zakresy-biegu.mjs` | pamięć policzonych zakresów i odcisk danych |
| `fragmenty-biegu.mjs` | części treningu, strata czasu, wysiłek na podbiegach, przerwy, najszybsze odcinki |
| `porownanie-biegow.mjs` | co lepiej, słabiej i inaczej niż poprzednio |
| `kontekst-biegu.mjs` | o którym biegu mowa i czy analiza jest aktualna |
| `panel-biegu.mjs` | przycisk i odpowiedź na ekranie treningu |

Plik czyta nadal `przebieg.mjs`, okrążenia `lapy.mjs`, ten sam bieg z dwóch zegarków `ten-sam-bieg.mjs`, rekordy `rekordy.mjs`. Nie powstał drugi czytnik, mapa ani druga statystyka. Nowe jest to, czego One nie miało: momenty, przerwy powtórzeń, charakter, porównanie z planem po powtórzeniach i odpowiedź z podanym źródłem.

## Skąd są dane

`tak` — źródło to zapisuje i One to czyta. `bywa` — zależy od urządzenia. `—` — nie ma i nie udajemy, że jest.

| Dane | FIT | GPX | TCX | telefon (Native Run) | Intervals.icu | wpis ręczny |
|---|---|---|---|---|---|---|
| start i koniec | tak | tak | tak | tak | tak | dzień |
| strefa czasowa | UTC | UTC, bywa bez strefy | UTC | UTC | UTC | dzień osoby |
| dystans | tak, urządzenie | ze śladu | tak, urządzenie | ze śladu | tak | tak, osoba |
| czas całkowity | tak | tak | tak | tak | tak | tak |
| czas ruchu i postoje | tak | z ruchu | z ruchu | pauzy i ruch | z ruchu | — |
| tempo w trakcie | tak | ze śladu | tak | ze śladu | tak | — |
| tętno | bywa | bywa | bywa | — | bywa | — |
| kadencja | bywa | bywa | bywa | — | bywa | — |
| wysokość | bywa | bywa | bywa | bywa | bywa | — |
| moc | bywa | bywa | bywa | — | bywa | — |
| temperatura | bywa | bywa | — | — | bywa | — |
| długość kroku, oscylacja, kontakt | bywa | — | — | — | — | — |
| ślad GPS | bywa | tak | bywa | tak | bywa | — |
| okrążenia | tak | — | tak | ręczne | bywa | — |
| ręczne od automatycznych | tak | — | tak | tak | — | — |
| kroki treningu z zegarka | bywa | — | tylko przerwy | — | — | — |

Osobno od źródła: **plan** ma wersje w One, **rodzaj biegu i poprawka dystansu** pochodzą od osoby, **ocena wysiłku, samopoczucie i komentarze** są w One, ale analiza ich nie czyta. Nie ma na to uzgodnionej zgody.

| Szczególny przypadek | Co robi analiza |
|---|---|
| bieżnia | dystans z urządzenia, bez mapy i profilu; mówi, że to bieżnia |
| bez GPS | tempo z urządzenia, przycisk mapy znika |
| bez internetu | działa tak samo, gdy plik jest już otwarty; brakuje historii i planu, jeśli nie zostały wczytane |
| po poprawce | liczy się liczba osoby, liczba urządzenia zostaje obok |
| kilka urządzeń | rozstrzyga `ten-sam-bieg.mjs`, analiza dostaje jeden bieg |
| dawny dziennik | tylko dystans i czas, więc odpowiedź kończy się na podstawach |

Pełna lista 104 rodzajów liczb z jednostką, metodą, kategorią i zgodą jest w `KONTRAKT-ANALIZA-TRENINGU.json`. Brak pomiaru to `null` z powodem. Nigdy nie jest to zero.

## Metoda

Te definicje ma też niezależny wzorzec `egzamin/biegi-wzorzec.py`.

| Wielkość | Definicja |
|---|---|
| dystans | liczba z dziennika; licznik urządzenia i suma śladu są obok, pod własnymi nazwami |
| czas ruchu | czas całkowity bez postojów; postój to stop stopera albo brak ruchu |
| średnie tempo | czas ruchu podzielony przez dystans |
| odcinek | 1 km, a w krótkim biegu 500 m; czas na granicy z prostej między próbkami |
| połowy | czas ruchu do połowy dystansu i od niej |
| zwolnienie | punkt podziału, po którym odcinki są trwale wolniejsze o co najmniej 3% |
| równość | odchylenie standardowe tempa pełnych odcinków podzielone przez średnią |
| średnie tętno | średnia ważona czasem, tylko tam, gdzie był pomiar; poniżej 90% czasu ma znak „niepewna” |
| dryf tętna | zmiana stosunku prędkości do tętna między połowami; od 40 minut po rozgrzewce, równe tempo, mało postojów, płasko |
| przewyższenie | suma zmian po wygładzeniu, próg jak w `przebieg.mjs` |
| podbieg | co najmniej 150 m, średnio co najmniej 2%, co najmniej 5 m w górę |
| powtórzenia | kroki zegarka; gdy ich nie ma, okrążenia; gdy i ich nie ma, szybsze odcinki o podobnej długości |
| podobny bieg | dystans ±15%, podobne podejścia na kilometr i ten sam rodzaj, gdy jest znany |

## Jak odpowiada

Każde zdanie ma kategorię: fakt z pomiaru, wynik obliczenia, porównanie, hipoteza albo brak danych. Lista „Skąd te liczby” pokazuje źródło każdej liczby. Rodzaj biegu najpierw bierze z planu, potem ze słów osoby, a dopiero potem przypuszcza. Gdy nie ma podstaw, mówi: „Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu.”

Plan: ocenia go wersja, która obowiązywała, gdy bieg się zaczął. Późniejsza zmiana planu nie zmienia oceny.

## Czego nie robi

- nie mówi o zdrowiu, chorobie, odwodnieniu ani przetrenowaniu;
- nie zgaduje przyczyny zwolnienia;
- nie podaje „spokojny” ani „tempowy” z samego pliku, gdy nie zna tempa osoby;
- w widoku trenera działa po łatce 21, bez tętna; kilometry dopiero z pliku, który przekaże zawodnik;
- nie zmienia dziennika, rekordów, klasyfikacji ani odznak.
