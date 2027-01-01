# Przed i po — analiza biegu w One

Porównanie dotyczy `ff9cbce1` bez łatki i z łatką 17. Wszystkie dane są zmyślone.

## Co widzi zawodnik

| Chwila | Przed | Po |
|---|---|---|
| Wgranie pliku | trening zapisany, trasa i wykresy wymagały osobnego otwarcia | trasa, wykresy i powtórka otwierają się same |
| Otwarcie biegu później | trzeba było jeszcze raz wskazać plik | w tej samej karcie przeglądarki plik jest pamiętany; po zamknięciu karty trzeba go wskazać |
| „Co sądzisz o tym biegu?” | nie było; zostawała rozmowa z Wiesławem, który wybierał bieg ze słów | przycisk przy biegu, odpowiedź od razu, bez pytania o dystans i datę |
| Skąd jest liczba | nie było widać | lista źródeł pod odpowiedzią |
| „Gdzie zwolniłem?” | trzeba było szukać na wykresie | odpowiedź i przycisk, który pokazuje miejsce |
| Powtórzenia i plan | plan oceniany po dystansie i czasie | ile powtórzeń wykonano, z jakim tempem i przerwą |
| Pusta kadencja | kafelek „Kadencja 0” | nie ma kafelka |

## Błędy znalezione po drodze

| Gdzie | Co było źle | Stan |
|---|---|---|
| mój silnik | przerwa z planu w metrach liczona jak sekundy | poprawione, test |
| mój silnik | zera w kadencji jako pomiar | poprawione, test |
| mój silnik | bieg z krótkimi postojami brany za interwały (znalazł wzorzec w Pythonie) | poprawione, test |
| mój silnik | 86 z 1128 własnych odpowiedzi odrzucała kontrola liczb | poprawione, teraz 0 |
| mój silnik | „Progresja” przypuszczana za często | poprawione |
| mój silnik | niepełny miesiąc historii podawany jak pełny | poprawione, test |
| mój silnik | pytanie o bieg bez pliku mówiło, że „nie ma zapisu z zegarka” | poprawione |
| moja łatka | trasa nie otwierała się sama po wgraniu | poprawione, próba w przeglądarce |
| mój silnik | „odcinek 5” bez długości odcinka | poprawione |
| mój silnik | mała różnica tętna brzmiała jak wniosek | poprawione, test |
| wzorzec w Pythonie | własne zaokrąglenia i niepełny kilometr | poprawione we wzorcu |
| mój pierwszy kontrakt mapy | nazwy pól inne niż w kodzie | poprawione przed wydaniem |
| One | kafelek „Kadencja 0” | poprawione w łatce 17 |
| One | „Czas ruchu” przy zgubionym wznowieniu stopera | **otwarte**, wspólny plik |
| One | „GPS myli się zwykle o 1–2%” bez źródła | **otwarte**, propozycja zdania |

## Niezależne sprawdzenie

Wzorzec w Pythonie liczy od zera z surowych próbek i nie czyta kodu One.

| | Pełny przebieg | Powtórka po poprawkach |
|---|---|---|
| zgodne | 31 559 | 18 088 |
| różne | 6 | 4 |
| silnik nie podaje, wzorzec podaje | 1 231 | 697 |
| bez niezależnego sprawdzenia | 3 765 | 2 166 |

Wszystkie cztery różnice w powtórce to suma zejść inna o 2 m, na samym progu. Nie poprawiałem wzorca, żeby je ukryć. Serie: 96 na 96 wykrytych, 2 przypadki niejednoznaczne.

Celowo zepsułem wyniki na 21 sposobów. Kontrola złapała 18. Trzech nie złapie z założenia: wymyślonej przyczyny bez liczby, złej oceny przy prawdziwej liczbie i pominiętej uwagi o pomiarze.

## Testy

- Moduł: 20 plików testów, wszystkie zaliczone. Nowe testy tej operacji: 89.
- Całe One z łatką 17: 320 plików, 307 zaliczonych za pierwszym razem. Trzynaście padło. Jedenaście przeszło po uzupełnieniu brakujących plików w moim środowisku albo po powtórzeniu: siedem w pierwszej powtórce, a potem `czeslaw-rekomendacje`, `imie`, `universe-podstawy` (trzeba go uruchomić z głównego katalogu) i `hosting-diagnostyka` (raz przekroczył czas, także bez łatki).
- **Dwa pliki nadal padają: `convergence-duchy` i `hosting-kopie`.** Padają tak samo na `ff9cbce1` bez łatki, więc nie są skutkiem tej zmiany. Przyczyny u mnie nie ustaliłem. Sprawdź je w swoim środowisku.
- Prawdziwy serwer testowy One z łatką, w przeglądarce: 17 z 17.
- Demonstrator: 24 biegi, 60 porównań z tym, co włożono, 0 niezgodnych.
- Telefonu nie sprawdzałem.
