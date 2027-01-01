# B. Powtórka fragmentu do kolejnego wydania

**Status INCOMPLETE dla wspólnej aplikacji.** Produkt 1.4.7 nie zawiera tych zmian. Katalog uruchamia lokalny demonstrator, a łatka łączy prywatny widok z jedną roboczą wersją dziennika. [Wszystkie źródłowe SHA](dowody/zrodla.txt). Część rozwojowa jest nad Mapami II 4f58b290 i zmianą języka 485cbf68. Nie scalać całych gałęzi z 1.4.8.

## Punkt wyjścia i odpowiedzialność

| Źródło i kod | Co faktycznie wnosi |
|---|---|
| Master 4c26fbf6, PLAN-MAPY.md, dostawy d0034efb i 4f58b290 | Mapa, luki, strefy, odtwarzanie. Osobny wybór pliku do wykresów i importu okrążeń w starej ścieżce. Wspólny dekoder w przeglądarce nie oznacza wspólnego zapisu w One. |
| Robocze ff9cbce1, widok-przebiegu.mjs, serwer.mjs, bramka-fit.mjs | Po zapisie można przekazać gotowy plik bez kolejnego okna. Wewnątrz wczytaj nadal powstają bajty, skrót i przebieg. Dziennik i FIT mogą wcześniej czytać plik osobno. Łatka otrzymuje gotowe p, nie uruchamia kolejnego parsera. |
| Native Run 9ff22dfc, a66a1561, Trasa.kt i Podsumowanie.kt | Pierwsza linia obsługuje podsumowanie i odrębny dziennik. Nowszy telefon może zapisać osobny plik z próbkami. W ff9cbce1 port plik oczekuje wyłącznie biegamy-podsumowanie. Nie wkładać śladu do tego żądania. |
| Cloud II f4bc22a4, MAPA-SILNIKA-SPORTOWEGO.md | Podział odpowiedzialności za metry, tempo i okrążenia. Brak podłączenia dostawcy interpretacji do tych wskazań. |
| Cloud III 484fec87, obok/KONTRAKT.md | Wiesław obok ma zamkniętą listę operacji. Nie rozszerzono jej. Wyłącznie lokalny konsument zapytania. |
| Astra II b180a861, laboratorium/beautiful oraz Astra III 7bc5269c, obok147 | Oddzielna dostawa wyglądu i kontrola zakresu odpowiedzi. Przyjęty mechanizm dostępnego pliku i odtworzony kontrakt fragment.py. |
| Wicedyrektor 758b8a85 i RC XXVII, XXXII, XXXIX, XL | Tablica zespołu nie nominuje produktu. Różne źródła, historia decyzji, zmiana zegara i odtwarzanie wymagają związania z wersją, właścicielem i wybranym źródłem. Bez ponawiania obciążeń. |

## Główny Architekt · instalacja i powrót

Wymagany Git, Python 3, Node 24, Chromium i Playwright do powtórzenia. Polecenia z katalogu opowiesc. Nowy katalog docelowy musi być odłączoną, czystą kopią.

```sh
git worktree add --detach /tmp/one-lab ff9cbce1dd59786f9cfadcd83802fadee67cdf19
python3 polacz.py /tmp/one-lab
(cd /tmp/one-lab && node one/instaluj.mjs)
python3 integracja.py /tmp/one-lab
```

[most.patch](most.patch) oraz pięć źródeł kopiowanych przez polacz.py. Tylko serwer zasobów, wejście do analizy oraz geometria zaznaczenia. Przełącznik sesji laboratoryjnej `sessionStorage.setItem('opowiesc','1')` przed otwarciem pliku. Odświeżenie po usunięciu klucza przywraca zwykłą analizę. W razie problemu porzuć kopię laboratoryjną i uruchom poprzednie czyste wydanie z jego osobnymi danymi. Nie ma migracji ani zapisu. Brak koordynatów w adresie. Próba z parametrem URL odrzucona przez serwer, log one1. W one5 przeszło osiem wejść z prawdziwego dziennika w tym zgodność początku z suwakiem One. Wersja 1.4.8 nadal ma własny wybór pliku, polski moduł trzeba odrębnie uzgodnić z Astrą II.

Docelowy port po otwarciu treningu ma wywołać otworz(host, przebieg, ref, opcje) dokładnie raz na sesję widoku. Przekazać model źródłowy, godzinę UTC, strefę, identyfikatory źródła, wersji i sesji oraz zweryfikowane osobno prawa. Własny szkic mostu używa losowej tożsamości jednego otwarcia lokalnego pliku. Nie wolno go traktować jak uwierzytelnionego dostępu do archiwum. Podczas zmiany wersji, konta, relacji, roli, zgody lub usunięcia One musi natychmiast wywołać abort i usunąć referencje do próbek. Bez tego widok wykrywa zmianę przy następnej operacji, klatce lub odzyskaniu fokusu. Dla archiwum proponujemy jeden lokalny, szyfrowany magazyn za zgodą, z kluczem profilu w magazynie systemowym. Indeks właściciel + źródło + wersja + skrót, atomowe potwierdzenie, usuwanie klucza i miniatur po wycofaniu. Przeglądarka może usunąć pamięć. Dzisiaj tylko pamięć karty.

## Oś i synchronizacja

[Przykład zdarzenia](KONTRAKT-ZDARZENIA.json) i [minimalny kontekst](KONTRAKT-ZAZNACZENIA.json) generuje kontrakt.mjs. Kod w os.mjs. Czas od początku i ruch w sekundach, zegar UTC w ms, dystanse w metrach. Pierwsza próbka na granicy lub po niej. Brak interpolacji odczytu. Błąd może wynieść odstęp między próbkami. Czas ruchu wyklucza jawne pauzy, przy nieznanym odcinku lub luce ponad 10 s oś jest niedostępna. Bez wiarygodnej ciągłości GPS nie używamy jego długości jako zamiennika. Kolejność osi dla opisu to jawna pełna seria korekty, licznik, dostępna seria GPS. Sama poprawka końcowej sumy nie przesuwa śladu. Po zmianie licznika lub jego cofnięciu nie zszywamy urządzeń. Równe czasy zachowane u źródła, pierwsza próbka na osi, odwołanie do następnej z identycznym czasem odrzucane. Odrzucony rekord nie zastępuje wartości zerami. GPX bez czasu odrzucony. Brak trybu czysto przestrzennego.

Siódmy kilometr to [6000,7000) m. Punkt końcowy jest wspólną wizualną granicą, 7000 m otwiera kilometr ósmy, meta należy do ostatniego kilometra. 7300 m jest punktem, po(7000) prowadzi od tej granicy do końca. Na odcinku bez dokładnej próbki używamy pierwszej późniejszej, np. 7301 → 7304 m. Wskazanie chwili w luce jest odrzucane. Ostatni częściowy kilometr oznaczony. Mapa przy wyborze miejsca oferuje wizyty według czasu, nie szuka tylko najbliższej pary współrzędnych. Dopasowanie do krzyżówki osobno od dopasowania biegu historycznego.

Zaznaczenie nie uruchamia powtórki. Czas od performance.now, kontekst 0/10/20/30 sekund, ograniczenie do danych. Do wyboru 1, 2, 5, 10, 20, 50×. Widoczna lista obejmuje przekroczone początki zdarzeń nawet między klatkami, pasek ostatnich zdarzeń mieści 300 znaków. Ukrycie karty wstrzymuje. Przebieg źródłowy jest tylko czytany. W nowym widoku ten sam indeks obsługuje mapę, suwak, wszystkie wykresy i międzyczasy. W dotychczasowym wykresie One znacznik wskazuje najbliższy kubełek prezentacji i nadal obowiązuje minimum 5 s dla zakresu. Nie gwarantujemy dokładności jednej próbki w starym wykresie.

## Cloud II · Sports Brain i dopasowania

Przekazywać zdarzenia o v=1, klucze sesji i aktywności, os, od, do, typ, id, nazwa, pochodzenie, jakosc oraz wyłącznie nieprywatne identyfikatory obliczeń. Osie probka, czas, ruch, zegar, urzadzenie, gps, korekta. Okrążenia pochodzą z przebiegu, powtórzenia z opcji. Podbieg, zwolnienie i finisz w przykładach są etykietami scenariusza. Nie wyprowadzamy samodzielnie obciążeń, diagnoz ani rekordów.

Dwa odcinki w jednym pliku można wyrównać według upływu sekund, dystansu albo procentu czasu. Pomarańczowa linia ciągła to A, turkusowa przerywana to B. Historia używa 201 uporządkowanych punktów długości GPS. Dopuszczalne przesunięcie do 40 pozycji w obu kierunkach, próg 35 m, co najmniej 185 bliskich par dla silnego podobieństwa, 135 dla częściowego. Brak zgody na porównanie przy luce i rozbieżności. Wynik to hipoteza, nie dowód tożsamości. Tryb równoległy w przykładzie 2 tylko przy zgodnej osi, różnicy końca poniżej 5 m, silnym bezpośrednim dopasowaniu i zerowym przesunięciu. Tryb miejsca szuka w oknie 40 próbek od oczekiwanego przejścia. Nie gwarantuje prawidłowej wizyty dla różnych schematów okrążeń. Dwie zgodne próbki przebiegów, odwrotny kierunek wykryty. Próby z ucięciem, przestawieniem początku i dodatkową pętlą są konserwatywnie odrzucane, bo syntetyczny zapis wprowadza skok lub rozbieżność. Nie dowodzi to obsługi wszystkich modyfikacji trasy. Wyszukiwanie dowolnego podbiegu w całym archiwum oczekuje integracji.

## Cloud III · rozmowa i prywatność

Przydział zdarzeń oraz tokenów tylko lokalnie przez zaufany host. Model dostaje co najwyżej listę nieprzezroczystych propozycji i wybiera spośród nich. Tekst nigdy nie trafia do innerHTML. Dozwolone działania pokaz, mapa, wykres, odtworz, kilometr, poprzedni, nastepny, porownaj, caly. Wywołanie pokaz(token) sprawdza aktualny dostęp i bieżący rejestr. Starej rozmowy nie wiążemy automatycznie po restarcie. Zakres nowego pytania zostaje przypięty w chwili pytania. Samo przewijanie nie zmienia pytania. Nowe zaznaczenie odrzuca spóźnioną odpowiedź. Brak sesji pomocnika, zgody lub aktywnego modułu wyłącza pytania. Mechanizm nie obsługuje interpretacji, nie przetwarza głosu i nie wywołuje modelu. Produkcyjny adapter musi sam potwierdzić zgodę na model i obowiązujące polityki One.

Bez dostawcy kafli, geokodowania, wysyłania śladu, utrwalania tokenu lub przyznawania dostępu po nazwie. Maskowanie przez ukryj przed geometrią, dopasowaniem i odtworzeniem, z dodatkowym marginesem na każde przejście. Pozostawia lokalne parametry sportowe. Położenie nie jest częścią obiektu zaznaczenia. Nie udostępniamy publicznych obrazów ani linków, które odkrywają położenie. Strefy wprowadza host. Lokalny demonstrator bez nich pokazuje ślad właściciela, przykład 15 ma strefę. Ukrycie fragmentu nie gwarantuje anonimowości. Przed publicznym udostępnianiem konieczne osobne uprawnienia, test miniatur i ponownej identyfikacji na wielu trasach. Nie wydawać zgody na podstawie tych prób.

## Astra II, Astra III, Astra Lokalna i Wicedyrektor

- Astra II. Oś czasu obsługuje klawiaturę, wykresy strzałki i Enter, na telefonie są alternatywne A/B. Pola pozostają natywne z nakładką językową z polskie-pola.mjs. Zachować ostrzeżenia, wyłącznik komentarzy i brak automatycznego odtwarzania. Czytnik fizyczny nieodebrany.
- Astra III. Lokalne dane z dziennika native-run-v1 przez istniejący wzorzec. telefon.mjs osobno czyta laboratoryjne biegamy-trening v1, sprawdza końcowy czas i metry z tolerancją zaokrąglenia 0,501. Samo podsumowanie nie tworzy trasy. Testy na syntetycznej strukturze z Trasa.kt, bez emulatora. Testować aktualizację, sprzeczne źródła, utratę odpowiedzi, wznowienie, usunięcie. [20 przypadków](dowody/fragment2.csv) według fragment.py 7bc5269c na lokalnym konsumencie w Chromium. Próbujemy unieważnienia sygnału, zmian danych i dwóch kart. Symulowane wyłączenie i cofanie zgód w pamięci, bez testu dystrybucji zdarzeń przez serwer.
- Astra Lokalna. Windows, Chrome en-US, klawiatura i NVDA, ślad testowy. Android M12 przez zatwierdzone lokalne HTTPS, oba kierunki ekranu, TalkBack, tryb ograniczenia ruchu, 24 godziny zapisu, uśpienie i zmiana treningu. Porównać stan po 20 cyklach, dostępność 112 poza modułem, zakończyć wylogowaniem. Nie wysyłać plików GPS.
- Wicedyrektor. Wspólna ocena możliwa po złożeniu portów na jednym SHA, odbiorze uprawnień, poprawnym wskazaniu w zewnętrznej rozmowie, kontroli na telefonie i potwierdzeniu trwałości. Zobacz [rzeczywiste próby i ograniczenia](RAPORT-BEFORE-AFTER.md). Brak wpływu na ocenę 1.4.7 i brak kosztów usług.
