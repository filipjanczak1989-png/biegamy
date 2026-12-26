# Wiesław · granice inteligencji w laboratoryjnym One

> Stan z dostawy `f3cbb679`. Co zmieniło się przy włączeniu do wspólnego wydania: [PO-INTEGRACJI.md](PO-INTEGRACJI.md).

## Od pytania do ekranu

1. widok-czeslawa.mjs wysyła tekst, miejsce, opcjonalny cel oraz powierzchnię. Własne okno wysyła tylkoRozmowa. Pole nie przyznaje prawa zapisu. Alternatywą wejścia jest glos.mjs.
2. serwer.mjs udostępnia most wyłącznie w trybie tożsamości laboratoryjnej. czeslaw-most.mjs waliduje pola, sesję, kontekst i dozwoloną powierzchnię. Osobowość wynika z roli.
3. silnik.mjs sprawdza pytanie o konkretną osobę z zespołu. Identyfikacja używa własnej listy rozmów trenera. Niejednoznaczność zatrzymuje wybór. Wątek ma osobny klucz z organizacją, kontem, osobowością i celem.
4. jezyk.mjs normalizuje zdanie, rozmowa.mjs i watek.mjs dopełniają krótkie nawiązania. kryzys.mjs ma pierwszeństwo, objawy wyprzedzają propozycje, humor i sport. Po ostrzeżeniu ograniczamy żarty i chronimy dopytanie o wysiłek. granice.mjs i wprost.mjs obsługują granice kompetencji. Preferencje i bieżący ton rozstrzyga wieslaw.mjs.
5. Wiedza ogólna korzysta z wiedza.mjs. Pytanie osobiste korzysta z kontekst.mjs, autoryzowanego daj i mapowań narzedzia.mjs. Dla każdej operacji ponownie obowiązuje sesja pytającego. Dostęp trenera do celu wymaga odczytu z cel, listy osobowości i akceptacji serwera. Diagnoza ani identyfikatory kont nie są częścią interfejsu atrapy.
6. sport.mjs, sport-pro.mjs, trening.mjs, zespol.mjs i lokalne.mjs obliczają i opisują wyniki. wariant.mjs przechowuje roboczą zmianę. dzialania.mjs i propozycje.mjs oddzielają przygotowanie od zaakceptowania, odrzucenia i wykonania. Ścieżka zatwierdzenia nie przebiega przez adapter.
7. Zweryfikowany fakt renderuje sprawdz. Pozostałe wypowiedzi budują dotychczasowe reguły. Koperta przechodzi przez kontrakty.mjs i filtr powierzchni. Własny ekran dostaje też dozwolone dodatki, w tym źródła wiedzy. W laboratorium warsztatowym diagnostyka powstaje z metadanych w WeakMap. Nie trafia do historii ani na wspólny ekran.
8. Prezentacja i stany postaci trafiają do widoku. Historia, stan wątku, preferencje i propozycje mają odrębne mechanizmy przechowywania. Odprawa i sugestie proaktywne korzystają z odrębnych ścieżek lokalnych.

## Podział odpowiedzialności

| Klasa | Właściciel i zakres |
|---|---|
| Trwały produkt | Tożsamość Genesis, sesja, osobowości, narzędzia, interfejs danych, wiedza z wersją, kontrakty ekranów, źródła, historia, dostępność i emocje. |
| Deterministyczne | Kalendarz warszawski, odległości, czasy, tempo, zakresy, agregaty, obciążenie, porównania, brak danych, symulacja, wersja planu, reguły wejścia i format liczb. |
| Człowiek | Zgody, retencja, wybór osoby przy konflikcie, zatwierdzenie i cofnięcie propozycji, zmiana zapisu, ocena zdrowia przez specjalistę, decyzja o dostawcy i budżecie. |
| Przyszły model | Rozumienie parafraz, wieloznaczności, relacji między pytaniami i elips, podsumowania oparte na faktach, elastyczny dialog, humor i dobór właściwego poziomu edukacji. |
| Przejściowe | Dopasowania fraz, próg punktowy tematów, gotowe puenty i reguły krótkich kontynuacji. Zastępować etapami, przy zachowaniu deterministycznych ograniczeń. |
| Niezależne zabezpieczenia | Ochrona w kryzysie, zgody na każdy odczyt, kontrola danych wrażliwych, ograniczenie retencji, izolacja organizacji i roli, polityka powierzchni, kontrola dowodów, zatwierdzenie, odporność na powtórzenie i odcięcie awaryjne. |

## Ocena routera Klaudiusza II

routerInteligencji pozostaje jedynym planistą warstw. Dotychczasowy routerModeli służy zgodności wstecznej. Kolejność reguły, analityka, model lokalny, chmura pozwala zakończyć pytanie bez modelu. Router respektuje politykę chmury i eskalacji, limity minutowe i dzienne, koszt, średni czas, awarie i przerwę. Rejestr odrzuca prawdziwego dostawcę. Nie przyznaje uprawnień do źródeł.

Ograniczenia przed wdrożeniem obejmują rezerwowanie budżetu przy równoległych wywołaniach, uzgodnienie zasad opłat za awarie, wspólny licznik wielu procesów, definicję doby, pomiar ogona opóźnień i anulowanie operacji po przekroczeniu czasu. Sama średnia nie gwarantuje terminu. Lokalny model i własny serwer reprezentuje dziś ta sama warstwa. Granica transmisji musi być osobną decyzją polityki. Symulacja w atrapy.mjs wykonuje kolejność routera bez rejestracji produkcyjnej. W czacie One wyłączona jest dawna ścieżka dowolnego tekstu modelu. Zachowano testy zgodności pozostałych wejść bez podłączania dostawcy.

## Zakres minimalizacji

Kontekst osobisty składa się wewnątrz żądania. Dla odpowiedzi liczbowej pobieramy jedną projekcję, z której do atrapy może trafić tylko czteropolowy fakt. Lokalne reguły zawodnika pobierają sekcje dopiero przy odwołaniu do pola. Plan, cel, wpisy, ostatni i poprzedni bieg, regularność, obciążenie, start, rekordy, liczność grupy, wolne miejsca i World mają ograniczone projekcje. Pomiary oraz preferencje pozostają w autoryzowanych regułach serwera. Wątek przenosi m.in. kod pojęcia i nazwy poprzednich źródeł. Powrót rekonstruuje pytanie tematu, nigdy historyczne polecenie zmiany.

Istniejące odczyty mogą zwrócić większy fragment niż pojedyncza liczba, np. 10 ostatnich aktywności. Niektóre reguły analizują kilka sekcji i strony dziennika. Odprawa i ogólne odpowiedzi trenera oraz studia nadal używają zestawów danej roli. Nie ma eksportu całej historii do atrapy. Diagnostyka pokazuje wywołania daj w turze i udane odczyty, nie obejmuje autoryzacji, poprzedzającego wyszukania członka zespołu, odczytów preferencji ani wszystkich technicznych operacji serwera. Czas mierzony jest od wejścia do silnika do uzyskania odpowiedzi.
