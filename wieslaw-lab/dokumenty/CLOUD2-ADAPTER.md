# Współpraca z Cloud II: adapter danych

Podział: Cloud II liczy, rysuje i buduje karty, mapy oraz prezentacje. Wiesław rozumie pytanie, wybiera potrzebne dane, wyjaśnia wynik zdaniem, prowadzi narrację i komentuje Replay.
`inteligencja/cloud2.mjs` nie zawiera żadnego kalkulatora ani wykresu.

## Czytane kształty (tylko odczyt, gałąź Cloud II `claude-cloud/my-running-story`)

| Kontrakt | Źródło | Do czego |
|---|---|---|
| `biegamy-prezentacja-v1` | `one/mapy/kontrakty.mjs` | plansze z faktami `{miara, wartosc, jednostka, zrodlo, kompletnosc}` |
| `biegamy-pokaz-v1` | `one/sports-story/prezentacje.mjs` | ekrany pokazu; komentarz Wiesława do 280 znaków na ekran |
| momenty | `one/sports-story/momenty.mjs` | `{momenty:[{id,tytul,opis,od,do}], brak:[]}` |

Inna wersja kontraktu jest odrzucana z nazwą oczekiwanej wersji; Wiesław wtedy nie komentuje.

## Funkcje

| Funkcja | Wynik |
|---|---|
| `potrzebneDane(pytanie)` | które gotowe dane poprosić (najmniejszy zestaw): prezentacja biegu, pokaz danego rodzaju, animacja i momenty |
| `komentarzePlansz(prezentacja)` | `{komentarze:{idPlanszy: zdanie}, braki:[…]}` |
| `komentarzePokazu(pokaz)` | komentarze gotowe do `zbuduj(rodzaj, dane, {komentarze})` |
| `narracja(prezentacja)` | frazy do odczytania po kolei |
| `komentarzReplay(momenty)` | kwestie w kolejności czasu biegu, z odstępem co najmniej 20 sekund |
| `odpowiedz(pytanie, {prezentacja})` | odpowiedź z gotowych danych albo zdanie, czego brakuje |
| `liczbySpozaDanych(tekst, dane)` | kontrola: liczby w zdaniu, których nie ma w danych |

## Zasady

1. Każda liczba w zdaniu pochodzi z faktu albo z ekranu. Test sprawdza to funkcją `liczbySpozaDanych` dla wszystkich komentarzy.
2. Niepełny pomiar jest zawsze nazwany („z 80% biegu”), a brak planszy jest brakiem, nie zerem.
3. Jednostki pochodzą z faktu; nieznana jednostka zostaje dosłownie.
4. Bez ocen formy i bez przyczyn („bo byłeś zmęczony”): takich wniosków nie ma w danych.

## Przykładowe dialogi (dane przykładowe)

> **Filip:** jak mi poszło?
> **Wiesław:** W skrócie: dystans 10,02 km, czas w ruchu 55:05, średnie tempo 5:30/km (z 80% biegu). Najszybszy był kilometr 3 (5:18/km), najwolniejszy kilometr 1 (5:41/km). Uwaga do pomiaru: postojów: 1. W tych miejscach liczby są mniej pewne.

> **Filip:** jakie miałem tętno w ostatnim biegu?
> **Wiesław:** W danych tego biegu nie ma tętna, więc nie będę zgadywać. Mogę powiedzieć tyle: Uwaga do pomiaru: postojów: 1. W tych miejscach liczby są mniej pewne.

> **Filip:** a interwały?
> **Wiesław:** Powtórzeń: 2. Najszybsze numer 2 (4:20/km), najwolniejsze numer 1 (4:25/km).

> **Filip:** zrób replay ostatniego biegu
> Wiesław prosi Cloud II o animację i momenty, a w trakcie mówi: „Postój: 0:30 w 1:40 biegu.”, potem „Najszybszy kilometr: 3. km w 5:18/km.”

## Ograniczenia

- Adapter był sprawdzany na przykładowych obiektach zbudowanych według kontraktów Cloud II, nie na wynikach prawdziwego silnika: gałąź Cloud II nie jest częścią tej gałęzi. Status: INCOMPLETE do wspólnej próby u integratora.
- Kształt pola `kompletnosc` przyjąłem ostrożnie (`stan`, `powod`, opcjonalny `udzial`); jeśli Cloud II podaje udział inaczej, zmienia się jedna funkcja.
- Adapter nie jest jeszcze wpięty w `tura` Wiesława: w rozmowie działa dotychczasowa ścieżka (`inteligencja/sport.mjs`), a adapter czeka na port z danymi Cloud II.
- Komentarze są rzeczowe i krótkie; swobodniejsza narracja to zadanie dla modelu przez bramę, z tą samą kontrolą liczb.
