# Mission Control · Board of Directors

**BiegaMy One 1.4.7 · sekwencja 24 · 1 stycznia 2027**

[Otwórz tablicę na GitHubie](Odbior.md) · [Pobierz panel HTML](https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/wicedyrektor/board-of-directors/laboratorium/wicedyrektor/board-147/Panel.html) · [CSV](Odbior.csv) · [Formularz raportu](Raport.md)

Panel jest migawką. Pobierz Panel.html i otwórz go w przeglądarce. Jeżeli GitHub wyświetli kod, użyj „Download raw file”. Panel działa bez serwera i nie pobiera danych w tle. Linki do dowodów prowadzą do konkretnych commitów. Druk obejmuje wybrany widok, CSV wszystkie wiersze.

[![Podgląd wspólnego odbioru](Podglad.jpg)](Odbior.md)

## Kto wpisuje wynik

1. Autor publikuje bezpieczny [raport](Raport.md) na swojej gałęzi. Podaje pełny SHA One i link do utrwalonego wyniku. Prywatne banki, surowe rozmowy, dane użytkowników i lokalizacje zostają poza GitHubem.
2. Wicedyrektor porównuje zakres i wersję z dowodem. CZEKAMY oznacza brak potwierdzonego raportu w tej migawce. Licznik zlicza stanowiska z raportem, w tym nominację autora. Nie mierzy procentowej gotowości produktu. Wynik RC XL dotyczy wyłącznie badanych scenariuszy.
3. Architekt prowadzi [oficjalny rejestr](https://github.com/filipjanczak1989-png/biegamy/blob/codex/claudius-master-integration/one/koordynacja/ODBIOR.md). Ocena jakości należy do Janusza. Wynik pomocnika B zmienia ocenę podstawy A tylko przy wykazanym wpływie na One.

## Aktualizacja tablicy

W klonie z obiektami Git wymienionymi w stan.json pobierz brakujące rewizje przez git fetch. W polu reports dodaj parę np. `"astra3": ["Raport Astry III", "<pełny SHA raportu>", "laboratorium/sciezka/README.md"]`. W wierszu team podaj status, nowe podsumowanie i klucz raportu jako ostatnie pole. Zaktualizuj datę, odpowiednie obszary i decyzje. Zachowaj historię w Git. Uruchom `python3 build.py` w tym katalogu i odśwież podgląd po zmianach.

Generator sprawdza przypięty rejestr, manifest Native Run, obecność numeru One w raporcie i pięć rund RC XL. Ocena treści dowodu pozostaje pracą recenzenta. Statusy obszarów są ustalane ręcznie. Przy następnej nominacji załóż osobny katalog i ponownie zweryfikuj źródła, sekcję dowodów i komunikaty w szablonie.

Kontrola tej wersji obejmowała Chromium offline z HTML wczytanym do pamięci, pięć widoków, szerokości 320, 360, 768 i 1366 px, filtrowanie i zgodność eksportu z CSV. Polityka środowiska nie pozwoliła otworzyć adresu file://. Nie wykonano próby na fizycznym telefonie ani Windows.
