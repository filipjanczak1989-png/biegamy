# Rozpoznanie: mapy, Intervals.icu i dane sportowe

Stan na bazie `277c9c2f51330092a27adbdbd421142354cfafcf`. „Działa” znaczy: jest w kodzie i ma testy albo jest podpięte. Nie sprawdzałem żywej bazy, wdrożonych funkcji ani prawdziwych kont.

## Macierz

| Obszar | Stare BiegaMy | One przed tym modułem | Ten moduł | Wymaga urządzenia albo konta |
| --- | --- | --- | --- | --- |
| Intervals: logowanie, pobieranie podsumowań, webhook | działa | działa na sztucznym serwerze | nie dotyka | prawdziwe konto i zegarek |
| Intervals: strumienie próbek | częściowo: uśrednione do 200 kubełków, bez osi czasu | brak | adapter `zIntervals` gotowy, pobieranie nie | prawdziwe konto |
| Intervals: ślad GPS | częściowo: do 400 punktów, bez czasu | brak (tylko „jest albo nie ma”) | adapter gotowy | prawdziwe konto |
| Intervals: okrążenia i interwały | brak | brak | adapter czyta interwały | prawdziwe konto |
| Pliki FIT, GPX, TCX do próbek | brak (tylko projekt) | działa (`przebieg.mjs`) | używa bez zmian | pliki z prawdziwych zegarków |
| Mapa interaktywna | działa: MapLibre 5.24, kafle OpenFreeMap, tylko ciemna | brak (kształt SVG) | działa, bez podkładu | telefon: gesty dwoma palcami |
| Start, meta | działa | częściowo (start) | działa | |
| Znaczniki kilometrów, barwienie, podświetlanie odcinków | brak | brak | działa | |
| Tryb jasny i ciemny | brak (ciemny) | nie dotyczy | działa | |
| Mapa sprzężona z wykresami | brak | częściowo (punkt na kształcie) | działa w obie strony | |
| Luki GPS | częściowo (przerwa w linii, bez opisu) | brak (linia przez lukę) | działa | prawdziwe luki z zegarka i telefonu |
| Postoje | brak | działa w liczbach | działa także na mapie | |
| Czas ruchu i całkowity, kilometry, kadencja, przewyższenia | częściowo (z Intervals, kilometry z postojami) | działa | używa | |
| Strefy tętna | działa (czasy z Intervals) | częściowo (granice od wywołującego) | działa z jawnym źródłem granic | tętno maksymalne w profilu |
| Tempo skorygowane o nachylenie | działa (liczba z Intervals) | brak | działa (własny model) | porównanie z zegarkiem |
| Najlepsze odcinki | brak | działa | używa | |
| Plan a wykonanie | częściowo (domknięcie planu) | działa dla interwałów | dochodzi plan native-run-v1 | |
| Porównanie treningów | brak (tylko osoby) | częściowo (fragmenty, serie) | działa | |
| Natywny GPS | brak | laboratorium i emulator | adapter dziennika | telefon: dokładność i luki |
| Ukrywanie domu | częściowo: 400–500 m od startu i mety | brak | działa: strefy, każde przejście | |
| Miniatura, udostępnienie, eksport | działa (kształt, RPC ze zgodą) | brak śladu w eksporcie i kartach | funkcje gotowe, bez zapisu | |
| Mapy bez sieci | brak | nie dotyczy | działa (nie ma czego pobierać) | |

## Stare BiegaMy a One

| | Stare BiegaMy | One |
| --- | --- | --- |
| Skąd ślad | Intervals na żądanie, nigdy do bazy; do `trasy_mapa` trafia ucięta linia do 200 punktów | plik czytany w przeglądarce; serwer śladu nie dostaje (polityka prywatności, pkt o trasach) |
| Biblioteka | MapLibre GL z jsDelivr, ładowana po dotknięciu „Pokaż mapę” | żadna |
| Podkład | OpenFreeMap, wymieniony w `privacy.html` | żaden; każdy host poza listą `DOSTAWCY` zatrzymuje test |
| Polityka treści | brak nagłówka w kodzie | `default-src 'self'`: blokuje kafle, style w atrybutach i robotnika `blob:` |
| Prywatność | zgoda `trasy_publiczne`, wyzwalacz kasuje linie po cofnięciu | trasa nie wychodzi z urządzenia; ujawnienie Intervals obiecuje brak tras |
| Analiza | liczby z Intervals, wykres Chart.js, `spanGaps:true` | własne silniki, brak pomiaru jawny |

Wniosek: w starym BiegaMy integracja Intervals jest zrobiona i działa na produkcji. W One jest zrobione logowanie i podsumowania aktywności, ale nie ma pobierania strumieni ani śladu, a obecne ujawnienie zgody tego nie obejmuje. Nie przepisywałem niczego z tych mechanizmów.

Do ponownego użycia ze starej aplikacji, gdy zapadnie decyzja: `zapytajIntervals` (limity i martwy żeton), kodek linii, styl `mapa-noc.json`.

## MapLibre, Leaflet, własne płótno

Wersje i licencje z rejestru npm w dniu pracy. Rozmiary to rozmiary paczek, nie plików dla przeglądarki.

| | MapLibre GL 6.23.1 | Leaflet 1.9.4 | Własne płótno (ten moduł) |
| --- | --- | --- | --- |
| Licencja | BSD-3-Clause | BSD-2-Clause | kod One |
| Koszt | 0 | 0 | 0 |
| Kafle | wektorowe i rastrowe | rastrowe (wektorowe przez dodatki) | rastrowe przez wtyczkę `podklad`, domyślnie żadne |
| Polityka treści One | wymaga `worker-src blob:` i `connect-src` dla kafli | wymaga `img-src` dla kafli | działa bez zmian |
| Test `DOSTAWCY` | adresy w kodzie biblioteki i stylu zatrzymają test | adres kafli zatrzyma test | przechodzi |
| Długa trasa | bardzo dobrze (WebGL) | słabiej przy dziesiątkach tysięcy punktów bez upraszczania | 36 tys. próbek rysowane z uproszczeniem na poziom przybliżenia |
| Barwienie odcinkami, luki, zaznaczenie | do napisania na warstwach | do napisania | jest |
| Praca bez sieci | tylko z własnymi kaflami | tylko z własnymi kaflami | zawsze |

Rekomendacja: zostać przy własnym płótnie dla trasy i wszystkiego, co o niej mówimy. Jeżeli Dyrektor zdecyduje o podkładzie, dołożyć go pod spód przez `podklad` (raster) albo wymienić samą warstwę tła na MapLibre. Żadna z tych dróg nie wymaga zmiany danych, analizy ani prywatności.

## Źródła map

Poniższe warunki znam z dokumentacji dostawców według wiedzy do połowy 2026 r. Z tego kontenera nie mam do nich dostępu, więc przed decyzją trzeba je przeczytać jeszcze raz.

| Źródło | Koszt | Licencja danych | Prywatność | Bez sieci | Ocena |
| --- | --- | --- | --- | --- | --- |
| Brak podkładu (stan dostarczony) | 0 | nie dotyczy | nikt nie widzi, gdzie biegasz | tak | bezpieczny punkt wyjścia |
| OpenFreeMap | 0, bez klucza, utrzymywany z darowizn, bez gwarancji | OpenStreetMap (ODbL), wymagany podpis | dostawca widzi adres IP i kafle, czyli okolicę trasy | nie | jedyny kandydat zgodny z „bez zobowiązań”; już użyty w starej aplikacji |
| Kafle openstreetmap.org | 0 | ODbL | jak wyżej | nie; zasady zabraniają masowego pobierania | nie dla aplikacji |
| Własne kafle PMTiles (Protomaps) | 0 za dane; miejsce i transfer na własnym hostingu | ODbL | zapytania zostają u nas | tak, da się spakować region | najlepsze dla prywatności, ale plik dla Polski liczy się w gigabajtach: GitHub Pages tego nie udźwignie, więc to nowy hosting |
| MapTiler, Mapbox, Stadia, Thunderforest | darmowe progi z kluczem, potem płatne | różne | dostawca widzi ruch i klucz | nie | odrzucone: klucz i ryzyko opłat |

Każdy zewnętrzny podkład oznacza: wpis na listę `DOSTAWCY`, zdanie w polityce prywatności, zgodę „pokaż podkład mapy” (domyślnie wyłączoną) i zmianę polityki treści. To decyzja o danych, nie o wyglądzie.

## Przegląd prywatności tras

Przeczytane w kodzie, bez żywej bazy.

| Miejsce | Stare BiegaMy | One | Ten moduł |
| --- | --- | --- | --- |
| Domyślna widoczność | `athletes.trasy_publiczne` domyślnie fałsz | trasa nie opuszcza przeglądarki | `doUdostepnienia` bez zgody oddaje stan `prywatna` i zero punktów |
| Okolica domu | cięcie 400–500 m wokół startu i mety; przejście obok domu w środku trasy zostaje widoczne, jeśli bieg zaczął się gdzie indziej | brak mechanizmu | strefa wskazana przez osobę, ukryte każde przejście, końce nie leżą na okręgu |
| Miniatury | `trasy.ksztalt` i `ksztalt_pub`: kształt 0–1000 bez współrzędnych | brak | `miniatura`: kształt 0–1000 z uciętego śladu |
| Udostępnianie | `trasy_mapa` tylko przez RPC, które za każdym razem sprawdza zgodę; cofnięcie zgody kasuje linie | karta bez mapy i miejsca | postać bez czasu, wysokości i strefy, do 200 punktów |
| Eksport | brak eksportu śladu | CSV z podsumowaniami, bez śladu | `eksportGpx` domyślnie bez stref; pełny tylko z `pelny:true` |
| Pamięć podręczna | Service Worker nie przechwytuje kafli ani funkcji; styl mapy z tego samego hosta jest buforowany | HTML i JSON `no-store` | moduł niczego nie przechowuje; demonstrator oddaje wszystko `no-store` |
| Inni użytkownicy | właściciel i trener; pozostali przez RPC ze zgodą; tętno tylko z `hr_public` | brak dostępu do śladu | role zostają po stronie One |
| Dostawca kafli | OpenFreeMap widzi okolicę oglądanej trasy | brak | brak, dopóki ktoś nie poda `podklad` |

Dwie rzeczy w starej aplikacji warte poprawy, gdy ktoś do niej wróci: przejście obok domu w środku trasy oraz promień cięcia zmienny między treningami, który przy wielu trasach z jednego domu pomaga go namierzyć.
