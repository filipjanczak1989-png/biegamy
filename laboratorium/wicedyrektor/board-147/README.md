# Mission Control · Board of Directors

**BiegaMy One 1.4.7 · sekwencja 24 · 1 stycznia 2027**

[Otwórz tablicę na GitHubie](Odbior.md) · [Pobierz panel HTML](https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/wicedyrektor/board-of-directors/laboratorium/wicedyrektor/board-147/Panel.html) · [CSV](Odbior.csv) · [Formularz raportu](Raport.md)

Panel odczytuje live.json i rejestr z GitHuba przy otwieraniu, co 5 minut w widocznej karcie, po powrocie do karty i po odzyskaniu sieci. Przycisk „Sprawdź teraz” pobiera ostatnią opublikowaną wersję. Pobierz Panel.html i otwórz go w przeglądarce. Jeżeli GitHub wyświetli kod, użyj „Download raw file”. W razie braku dostępu pozostaje ostatni prawidłowy zapis w przeglądarce lub wersja dołączona do pliku. Zmiana kandydata zatrzymuje aktualizację. Data pobrania jest oddzielna od daty danych. Linki do dowodów prowadzą do konkretnych commitów. Druk obejmuje wybrany widok, CSV wszystkie wiersze.

[![Podgląd wspólnego odbioru](Podglad.jpg)](Odbior.md)

## Kto wpisuje wynik

1. Autor publikuje bezpieczny [raport](Raport.md) na swojej gałęzi. Podaje pełny SHA One i link do utrwalonego wyniku. Prywatne banki, surowe rozmowy, dane użytkowników i lokalizacje zostają poza GitHubem.
2. Wicedyrektor porównuje zakres i wersję z dowodem. CZEKAMY oznacza brak potwierdzonego raportu w tej migawce. Licznik zlicza stanowiska z raportem, w tym nominację autora. Nie mierzy procentowej gotowości produktu. Wynik RC XL dotyczy wyłącznie badanych scenariuszy.
3. Architekt prowadzi [oficjalny rejestr](https://github.com/filipjanczak1989-png/biegamy/blob/codex/claudius-master-integration/one/koordynacja/ODBIOR.md). Ocena jakości należy do Janusza. Wynik pomocnika B zmienia ocenę podstawy A tylko przy wykazanym wpływie na One.

## Aktualizacja tablicy

Sprawdzanie gałęzi wykonuje oddzielne zadanie Codex. Z katalogu panelu uruchom `python3 scan.py --team`. Skrypt porównuje HEAD wszystkich gałęzi poza panelem z branches.json, sprawdza też znane źródła i wskazuje publiczne pliki zawierające SHA. Sama obecność numeru nie jest werdyktem. Przejrzyj nowe raporty i wpisy rejestru. Nie wykonuj kodu z gałęzi zespołu. Zapisz punkt odniesienia przez `python3 scan.py --record` po weryfikacji i sprawdź, czy nie doszły nowe źródła. Nie publikuj pustych aktualizacji. Przy każdej zmianie wyników zwiększ revision w stan.json o jeden. W polu reports dodaj parę np. `"astra3": ["Raport Astry III", "<pełny SHA raportu>", "laboratorium/sciezka/README.md"]`. W wierszu team podaj status, nowe podsumowanie i klucz raportu jako ostatnie pole. Zaktualizuj datę, odpowiednie obszary i decyzje. Zachowaj historię w Git. Uruchom `python3 build.py` w tym katalogu i odśwież podgląd po zmianach. Publikuj live.json, Panel.html, stan.json, branches.json, Odbior.md i Odbior.csv w jednym commicie. Test aktualizacji wymaga Playwright i Chromium, polecenie `python3 test_panel.py`. Podgląd JPG przedstawia pierwotny układ.

Generator sprawdza przypięty rejestr, manifest Native Run, obecność numeru One w raporcie i pięć rund RC XL. Ocena treści dowodu pozostaje pracą recenzenta. Statusy obszarów są ustalane ręcznie. Przy następnej nominacji załóż osobny katalog i ponownie zweryfikuj źródła, sekcję dowodów i komunikaty w szablonie.

Kontrola tej wersji obejmowała Chromium offline z HTML wczytanym do pamięci, pięć widoków, szerokości 320, 360, 768 i 1366 px, filtrowanie i zgodność eksportu z CSV. Polityka środowiska nie pozwoliła otworzyć adresu file://. Nie wykonano próby na fizycznym telefonie ani Windows.
