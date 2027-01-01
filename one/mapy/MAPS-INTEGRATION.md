# Every Run Tells a Story • przekazanie do One

**Gotowe do integracji laboratoryjnej.** Po podłączeniu właściciel otwiera FIT, GPX lub TCX w „Analiza treningu z pliku FIT, GPX lub TCX” w profilu Beta. Widzi przebieg na siatce, oznaczenia kilometrów, start i metę tam, gdzie jest pomiar, postoje, kierunek, luki i dostępne warstwy. Może przejść z wykresu do trasy i odwrotnie oraz odtworzyć trening. Po samym zakończeniu biegu na telefonie obecny serwer nadal otrzymuje najwyżej podsumowanie. Automatyczny Replay telefonu wymaga podłączenia lokalnego mostu. Wydanie wspólne pozostaje bez zmian.

## Pochodzenie

| Gałąź | Sprawdzona rewizja | Stan |
|---|---|---|
| codex/claudius-stabilizacja-133 | 8b58834c0e6cd18e6b85353b2407f4fb77a940d7 | Podstawa tej dostawy po aktualizacji z 37a8c607. STAN.md określa 1.4.7 jako robocze. One udostępnia czytnik, analizę i prosty szkic SVG w widoku beta. |
| claude-cloud/my-running-story | a4d8bfd107495da6823d6b99736b499783c7888c | Odzyskane geometria, Canvas, adaptery, strefy, generator i zegar. Galeria, gotowe narracje i karty sportowe pozostają w źródle. |
| claude-cloud/maps-and-sports-intelligence | 438744a0ccdc5ced32cf337c0734f46836eca45f | Wcześniejszy podkład internetowy pozostaje wyłączony. Zamiast historycznego jednostronnego dopasowania śladu jest porównanie kolejności w obu kierunkach. |
| claude-cloud/every-second-counts | af880a7a22a4c0a8ebcd47dbfed29c566ff6335a | Wykorzystano działające w One obliczenia przebiegu i okrążeń. Bez drugiej ścieżki rekordów. |
| claude-cloud/NR-01-running-engine | 75f29d39f3dd4c1b55adb482c32bf8623d225dd8 | Wcześniejszy silnik. Do próby użyto wzorca v1 z dostawy integracyjnej. |
| codex/native-run-integration | 0be0bd7a34913ba983884926fdb7792cb758d357 | Dziennik i wzorzec działają w teście. synchro-1 ogranicza wysyłkę do podsumowania. most-lab.js jest atrapą. APK poza odbiorem. |
| claude-cloud/science-of-running | 802c4da9aadb45baa4d3115af1077995fde1a441 | Regionalne PMTiles i OPFS pozostają w laboratorium. Bez kopii binariów. Reguły sportowe pozostają w One. |

Zrezygnowano tutaj z przenoszenia dawnego eksportera surowego GPX i równoległej analizy treningowej. Poprzednie gałęzie zachowane. Brak dowodu formalnego porzucenia całych modułów. Zakres określają PRZYDZIALY.md, MIEJSCA-INTEGRACJI.md, DECYZJE-SPORTOWE.md, wskazania Dyrektora i kontrakt Native Run v1.

## Kolejność dla Klaudiusza I

1. W osobnej kopii integracyjnej pobrać commit tej gałęzi, sprawdzić bazę i przenieść wyłącznie one/mapy. Ze źródła repozytorium wykonać `git apply --check one/mapy/integracja.patch`. Konflikt oznacza konieczność oceny zmian, bez zastępowania plików.
2. Po akceptacji wykonać `git apply one/mapy/integracja.patch` na gałęzi integracyjnej. To propozycja wpisów na jawnej liście plików serwera, stylu w index.html oraz wpięcia szczegoly do widok-przebiegu.mjs dla lokalnego pliku. Zachować warunek data-beta. Sprawdzić typy MIME i odświeżanie pamięci PWA. Nie serwować całego katalogu, testów ani dowodów. Nie włączać historii zbiorczej bez właściciela i źródła danych.
3. Astra II sprawdza motywy, wykresy i dotyk według [Replay](REPLAY.md). Astra III otrzymuje trasy-probne.mjs, podroz.test.mjs i generatory One w swiat-przebieg.mjs. Wystarczy doFit(trasaProbna([{s:1800,v:3}])). Sprawdzić również GPS wyłączony, pętlę i tunel. [Jakość GPS](GPS-QUALITY.md).
4. Klaudiusz I wiąże przebieg({sesja}) lokalnie z właścicielem, według [kontraktu](ROUTE-CONTRACT.md) i [zasad prywatności](LOCATION-PRIVACY.md). Cloud II weryfikuje źródła, kwalifikację wyników i progi. Prywatną historię i ekran zbiorczy włączyć później, po podaniu autoryzowanych rewizji, odrębnej rejestracji zasobów zbior.mjs, historia.mjs oraz sport-science/jednostki.mjs i kontroli zgód. Cloud III otrzymuje tylko dozwolone fakty według [historii](RUNNING-STORY.md).
5. Powrót przez odwrócenie osobnego commitu podłączenia w kopii integratora. Dla niezmienionej łatki najpierw git apply -R --check, następnie git apply -R z tą samą ścieżką. Przywrócić poprzedni zestaw zasobów i sprawdzić szkic SVG. Bez migracji bazy i kasowania dzienników.

## Odtworzenie testów

Node 24.12.0, Git, Python z Playwright, chromium w PATH. W katalogu głównym kopii zawierającej dostawę i obiekt wzorca uruchomić poniższe polecenia. Przy braku wzorca pobrać gałąź codex/native-run-integration i sprawdzić dostępność dokładnego obiektu. Bez SILNIK próba jest pominięta.

```sh
set -eu
d=$(mktemp -d)
git archive 0be0bd7a34913ba983884926fdb7792cb758d357 native-run/wzorzec native-run/kontrakt | tar -xC "$d"
git apply --check one/mapy/integracja.patch
cd one/mapy
SILNIK="$d/native-run/wzorzec/silnik.mjs" node --test --test-reporter=spec podroz.test.mjs ../fit-wiarygodnosc.test.mjs
node --expose-gc pomiar.mjs
python3 chromium.py
```

**Własne testy składnika.** [Node](dowody/node.txt) 25/25, w tym 2 istniejące testy One. [Chromium](dowody/chromium.txt) 156, bez GPU, 360 i 1024 px, brak przepełnienia kontenera. Test nakłada łatkę w tymczasowej kopii trzech plików. Ładuje faktyczny moduł ekranu i wykresy przez lokalne przechwytywanie żądań. Pomocniki formularza i API zastępuje otoczenie próby. To nie jest uruchomienie całego serwera. Sprawdzono FIT, wskazanie w obie strony, zmianę warstw, odtwarzanie 50×, pauzę, wznowienie, filtr roku 2024 i usunięcie prywatnego widoku. W 2,21 s uzyskano 133 wywołania requestAnimationFrame, 41–42 zmiany suwaka lub 10 oszczędnie. To krótkie okno, bez dowodu stałego FPS GPU. Pierwsze i pośrednie przebiegi w dowody/ są osobne.

[Pomiar](dowody/pomiar.txt) obejmuje 1,5 km, 5 km, 10 km, półmaraton, maraton, 100 km, 8 godzin oraz 365 i 1825 wpisów. Jeden przebieg na rozmiar. Czas od znormalizowanych próbek do indeksu, bez dekodowania pliku. Ponowne otwarcie uwzględnia parsowanie JSON. 100 km to 33 335 próbek, 969 punktów indeksu, 60,41 ms i 62,30 ms przy ponownym otwarciu. Zmiana heapUsed po obliczeniu zależy od odśmiecania, nie mierzy szczytu ani pamięci GPU. Agregacja pięciu lat używa powtórzonych syntetycznych tras z różnymi dniami i identyfikatorami. Montaż 1825 tras w Chromium 36–41,2 ms, bez czasu przygotowania indeksów i bez oczekiwania na prezentację klatki.

**M12 • NOT TESTED.** Na laboratoryjnym Galaxy M12 zapisać numer buildu, wersję WebView, dostępne miejsce i tryb baterii. Z wyłączoną siecią otworzyć mały FIT i ultra. Zmierzyć otwarcie, powtórkę, pamięć i liczbę długich klatek przez 10 minut. Zmienić orientację, powiększyć trasę, wybrać przejścia przez jedno miejsce, zatrzymać i wznowić, schować aplikację, wrócić i zmienić konto. Wymagać braku cudzych punktów, wycieku do logów i sieci, awarii, zmiany dystansu oraz ruchu przez luki. Po restarcie wymagać ponownego wyboru pliku lub autoryzacji lokalnej sesji.

## Licencje i koszt

- Teraz własny Canvas 2D i lokalne dane syntetyczne. Zero zapytań o kafelki, brak płatnego API, dodatkowy koszt usług **0 zł**.
- [OpenFreeMap](https://github.com/hyperknot/openfreemap#readme) deklaruje bezpłatną instancję publiczną bez klucza i limitu żądań oraz oferuje osobne zrzuty. Nie oznacza to gwarancji usługi ani prawa do hurtowego kopiowania kafelków. Przed włączeniem konieczna akceptacja ujawniania okolicy, ponowna kontrola zasad dostawcy i atrybucji. Nie wykorzystujemy publicznego serwera kafelków OSM.
- [OSM](https://www.openstreetmap.org/copyright) wymaga atrybucji © OpenStreetMap contributors i dostępu do informacji o ODbL. Dla dystrybucji zmodyfikowanych baz ocenić obowiązek udostępnienia na tej samej licencji. [OpenMapTiles](https://github.com/openmaptiles/openmaptiles/blob/master/LICENSE.md) rozdziela kod BSD-3 i projekt kartograficzny CC BY 4.0. Utrzymać oznaczenia źródeł i zmian, także offline.
- Własny hosting w przyszłości z legalnego eksportu, osobną kontrolą licencji glifów, ikon i stylów oraz rozliczeniem transferu, miejsca i aktualizacji. [MapLibre GL JS 5.24.0](https://github.com/maplibre/maplibre-gl-js/blob/v5.24.0/LICENSE.txt) i [implementacja PMTiles](https://github.com/protomaps/PMTiles/blob/main/LICENSE) wymagają zachowania właściwych not licencyjnych BSD i licencji składników. Specyfikacja PMTiles jest publiczna/CC0, dane mają odrębne warunki. Zacząć od ograniczonego regionu, sum kontrolnych i prywatnego magazynu z usunięciem na żądanie.
- Zweryfikowano źródłowe README, licencje i treść OSM z GitHuba. Bezpośrednie strony zasad zwracały w tym środowisku również HTTP 403. Pełne prawa do trwałego cache, redystrybucji konkretnych paczek, wszystkich fontów i stylów pozostają niepotwierdzone. Podkłady sieciowe i pakiety regionalne pozostają poza dostawą.

🔵 ASTRA CLOUD I — MAPS, ROUTES, GPS & REPLAY
