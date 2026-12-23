# Odbiór Windows • Real Athlete III – Tydzień

Aplikacja codex/ra3-tydzien 827e8972903b868a3112d0ba1c2743fa49c2d5d1. Kopia ra3-tydzien obok centrum-ii, bez zmian kodu. Centrum II na bazie f960279321d7c45ba219a5477ba0d2149bcf056f. SHA dostawy podaje git log -1 -- one/delivery/TYDZIEN.md.

Windows 10 19045, Node 24.12.0, Chrome 159. Dane syntetyczne. Odbiór funkcjonalny w natywnym Chrome sterowanym przez CDP, bez ręcznego odbioru przez właściciela. Wersja laboratoryjna.

## Jak sprawdzić

Na pulpicie otwórz BiegaMy Centrum II. Jeśli okno jest sprzed zmiany, otwórz skrót ponownie. Wybierz Uruchom tydzień przy 827e8972. Wróć do tygodnia sprowadza istniejące okno. Osobny profil ra3-tydzien-chrome, własna baza i blokada, losowy port lokalny, bez zegarka. Stary skrót pozostał przy wcześniejszej dostawie.

1. W kontekście trenera wybierz zawodnika, zaplanuj od poniedziałku bieg 5 km, rower 35 min, regenerację, siłę 35 min, wolne, długi bieg i wolne. Sprawdź i zatwierdź tydzień. Zmień opis roweru i dodaj siłę w poniedziałek. Sprawdź historię i dwa wpisy.
2. W kontekście zawodnika zapisz ręcznie 5 km w 25 min. Po zamknięciu i ponownym otwarciu sprawdź jeden wpis w historii. Własny profil konta demo jest odrębny od jego podopiecznych. Powiązany przebieg trenera i zawodniczki wykonano na osobnych kontach w izolowanym teście.
3. Zaimportuj próbny GPX bez planu dwukrotnie. Po restarcie sprawdź listę „Moje wpisy FIT i GPX” i dziennik. Oczekuj pojedynczego biegu i oznaczenia szacunku.

## Wyniki i ograniczenia

- Przygotowanie 27/27. Pełna kopia odbiorowa, 36/36 w części Node skryptu odbior-windows.py. Pierwsze uruchomienie z częściowego drzewa przerwał brak pliku blokady npm. Z pełnego drzewa skrypt zakończył się błędem w proba-fit.py, brak Playwright w Pythonie 3.14. Nie instalowano pakietów. Brak wyniku pełnej bramki FIT.
- ra3-tydzien, tydzien, rc3-wspolne razem 7 pozytywnych, 5 pominiętych z braku PostgreSQL. Brak kwalifikacji serwera Linux.
- gpxWeek 1/1 RA3-WIN-01 po restarcie. Dwa importy, jeden wpis 1001 m, 210 s, brak czasu ruchu pozostał brakiem.
- weekUi 1/1. Dwa tygodnie 14–27.12.2026, 4 dni wolne, siła i bieg tego samego dnia, zmiana roweru z poprzednią treścią w historii. Po restarcie jeden ręczny bieg 5000 m w 1500 s i jedno wykonanie. Sprawdzono kalendarz i widok mobilny Chrome. Pierwsza próba e2 nie uwzględniła zmiany wielkości liter przez CSS. Ponowiono z kontrolą treści DOM.
- Dodatkowa próba dwa 0/2. Automatyczne rozróżnienie dwóch spokojnych biegów 5 i 10 km po dystansie nie działa. Zgodnie z supabase/functions/_shared/domknij-plan.mjs przy niejednoznaczności brak przypisania. Osobna próba niejednoznaczne 2/2 potwierdza zachowanie obu zapisów i obu pustych powiązań przy stałych godzinach i odwrotnej kolejności wprowadzania. Nie potwierdzono ręcznego rozstrzygnięcia tej kolizji.
- Centrum II po zmianie 4/4, test uruchomienia tydzien 1/1 z kontrolą dostępu, SHA i ról. panelWeek 1/1 kliknięcie i powrót w Chrome. Starsze wydania pozostawione na miejscu, bez uruchamiania na ich bazach. Nie wykonywano pełnej regresji wszystkich wydań.

## Powtórzenie na tym stanowisku

Z katalogu centrum-ii w PowerShell. Dowody i skrypty są w sąsiednim odbior-827e8972, w tym centrum.png, gpx.png, historia.png, kalendarz.png, reczny.png, tydzien.png oraz logi o nazwach skryptów. Przed ponowieniem zachowaj zrzuty, ponieważ testy zapisują je pod tymi samymi nazwami.

~~~powershell
$env:BM_CHROMIUM="$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
$env:TZ='Europe/Warsaw'
git -C ../ra3-tydzien rev-parse HEAD
git -C ../ra3-tydzien status --porcelain
node --test one/delivery/centrum.test.mjs
node --test --test-name-pattern=tydzien one/delivery/rc2.test.mjs
node ../odbior-827e8972/panelWeek.mjs
node ../odbior-827e8972/gpxWeek.mjs
node ../odbior-827e8972/weekUi.mjs
node ../odbior-827e8972/niejednoznaczne.mjs
Set-Location ../odbior-827e8972/pelny/kod
node --test --test-concurrency=1 one/ra3-tydzien.test.mjs one/tydzien.test.mjs one/rc3-wspolne.test.mjs
~~~
