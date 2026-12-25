# World U4 • G9 • odbiór rozwojowy

**Decyzja dla Klaudiusza I** • przekazać do prób laboratoryjnych. Wstrzymać ocenę płynności i odbiór sprzętowy do pomiaru na docelowych urządzeniach. Testy dotyczą gałęzi graficznej na RC4, bez weryfikacji wspólnego wydania po scaleniu.

## Pomiary w Chromium

Linux, AMD EPYC 9V74, limit 4 vCPU i 16 GiB, Node 24.12.0, Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader Subzero. **Wyłącznie renderowanie programowe.** Brak wyników sprzętowego GPU, pomiaru VRAM, fizycznego telefonu, Windows i odsłuchu.

Profil Low, okno 960 × 540. Na sektor przypada 200 wysłań WebGL i 199 odstępów, w tym zmiany kamery, śnieg oraz rezerwacja sceny. Pomiar między zakończeniami wywołań rysowania po kontroli gotowości oraz requestAnimationFrame. FPS to 1000 podzielone przez medianę odstępu, 1% low przez średnią dwóch najdłuższych odstępów, P95 według rangi zaokrąglonej w górę. To przepustowość scenariusza, bez pomiaru czasu wyświetlenia na monitorze. Liczniki Three i bufor na 796 m, sterta JS na końcu. Osobny odczyt na 400 m w audyt-universe/grafika/G9.json.

|Trasa|FPS|1% low|P95 ms|Trójkąty|Wywołania|Tekstury|Geometrie|Bufor px|JS MiB|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|polska|14.88|2.41|123.2|94728|87|17|209|417×235|32.8|
|iten|29.85|3.22|57.0|52044|83|13|171|417×235|31.7|
|gory|21.51|4.77|85.0|59130|72|8|168|417×235|62.4|
|morze|29.59|3.45|76.4|61940|86|8|208|417×235|31.0|
|miasto|20.62|4.23|69.1|56582|69|12|172|417×235|60.6|
|stadion|29.94|3.98|42.2|43192|78|9|182|417×235|31.4|

Świetlik pozostaje najdroższy. G0 miał prostsze sceny i krótszą próbę. Różne bufory i procedury wykluczają bezpośrednie porównanie z wynikami pierwszego Świetlika. Priorytetem są koszt lasu, kompilacja przy wejściu i porcjowanie przygotowania kolejnego sektora. Obecne requestIdleCallback wykonuje budowę na głównym wątku. Rezerwa obejmuje geometrię jednej sceny, przełączenie jest cięciem. Pomiary pamięci nie wykluczają wycieku w długiej sesji.

## Próby i uwagi

- 62/62 testów Node w uruchomionym zestawie, w tym syntetyczne grupy do 60 osób i opóźnione pakiety. Osobny zestaw etapowy World i v4 liczy 28 testów. Nie sumować powtarzanych przypadków.
- G9 • każdy sektor 800 m, 4 bramy i koniec, naprzemiennie bieg i rower. Stały krok 0,5 s przy 8 m/s, 1200 porównań całego stanu gry z identycznym przebiegiem bez obrazu. Dodatkowe 12 wyborów, syntetyczny widok 60 pozycji wejściowych, tłumienie kamery i zatrzymanie przy 501 ms. Zrzut pokazuje uczestników w zasięgu kamery.
- G6 • oddzielna wyprawa w panelu w czasie rzeczywistym, Potato, 830 × 840, 2648 m po 287,9 s. Polska → Iten → góry → morze. Pauza po utracie fokusu. G8 • RC4, pięć rozmiarów okna, restart, utrata sygnału symulatorów bieżni, roweru i Kinecta. Brak podłączenia sprzętu.
- Pod obciążeniem równoległymi próbami po wznowieniu dystans pozostał na 12 m przez 1,4 s. Test nie przeszedł. Powtórzenie osobno bez modyfikacji testu przeszło z 11 do 17 m po odświeżeniu i zatrzymało trening po blokadzie 733 ms. Przyczyna pierwszego niepowodzenia pozostaje niepotwierdzona. Zachować kontrolę 500 ms.
- Galeria • otworzyć audyt-universe/grafika/galeria/index.html. Osiem ujęć High na lokalizację i pięć profili na tym samym metrze. Tryb galerii jawnie dopuszcza wyższe profile na CPU do zdjęć. W treningu działa ograniczenie CPU. Film to sześć fragmentów z symulatora w Low, bez dźwięku.

## Otwarte prace

- Światy są stylizowane. Polska współdzieli trasę ze Świetlikiem. Nie ma pełnego zestawu lokalnych scen rodzajowych, gatunków zwierząt, przejść podziemnych ani pełnej ceremonii. Pozostaje przegląd przenikania modeli i kamery na całej trasie. Pasy stadionu 1,22 m i wirtualny skok toru U4 1,63 m nie pokrywają się.
- Proceduralne stawy i kontakt stopy wymagają dalszej oceny przy zmianie prędkości. Gesty Czesława nie obejmują całej rozgrzewki ani fizycznego wręczania medalu. Bez automatycznej powtórki.
- Obserwator korzysta z istniejącej tablicy. Podłączenie uprawnionych wyborów wyposażenia Heritage do opcje.ubior i weryfikacja projekcji torów w docelowym panelu pozostają po stronie integracji. Brak nowych odblokowań. HUD nie pobiera tętna ani brakujących pomiarów. Audio syntetyczne wymaga oceny na głośnikach.
- Zgłoszenie przez GitHub. Brak potwierdzenia Klaudiusza I i odbioru przez pozostałych właścicieli.

## Procedura lokalna • Windows

1. Rozpakować World-U4.zip, sprawdzić node --version (24.12.0), uruchomić START.cmd i otworzyć podany lokalny adres w Chrome lub Edge. Do testów panelu używać odrębnej kopii laboratoryjnej RC4 z zależnościami według audyt-universe/RC4.md, pustą bazą testową i wyłącznie symulatorami. Nigdy nie korzystać z danych produkcyjnych.
2. Zapisać model GPU, sterownik, procesor, RAM, wersję systemu, ekran, skalę i wynik chrome://gpu. Rozdzielić ANGLE ze sprzętową akceleracją od SwiftShadera. Na każdym profilu wykonać po rozgrzewce trzy przejścia tej samej trasy. Porównać aktywny bufor, medianę, 1% low, P95, zajętość GPU i pamięć po 12 przełączeniach. Cele w INTEGRACJA-WORLD-U4.md.
3. Dla każdej trasy uruchomić Bieżnia • symulator, następnie rower. Sprawdzić cztery bramy i metę przy 800 m. Przejść wszystkie kamery, pory dnia, pogodę, ustawienia Czesława, stabilizację, audio i wyciszenie. Odczytać HUD z miejsca zawodnika na telefonie, monitorze, ekranie pionowym, projektorze i TV.
4. W panelu zmienić wybór po 600 m i potwierdzić ciągłość wyprawy. Sprawdzić pauzę po utracie sygnału, zmianie karty i przeciążeniu, ręczne wznowienie po przeładowaniu i ponowny start. Powtórzyć pod obciążeniem. Przy braku reakcji zapisać data-pauza, data-opoznienie i ślad Performance. Sprawdzić Arenę z opóźnionymi próbkami, odłączeniem i powrotem. Nie akceptować zmiany wyniku, odsłonięcia danych lub ominięcia pauzy.
5. Z katalogu repozytorium po przygotowaniu zależności uruchomić poniższe polecenia w PowerShell z Pythonem i Playwright. Ustawić BM_CHROMIUM na ścieżkę chrome.exe. Skrypt regresja.py mierzy Low. Do próby programowej ustawić BM_SOFT=1 i zweryfikować nazwę urządzenia w logu. Galeria to test statyczny.

```powershell
$env:BM_CHROMIUM = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
$env:WYNIKI = "$env:TEMP\world-u4-qa"
node one/przygotuj.mjs
node --test one/world/test.mjs audyt-universe/v4.test.mjs
python audyt-universe/grafika/regresja.py
python audyt-universe/grafika/galeria.py
python audyt-universe/stanowisko.py run 830 840
python audyt-universe/pauza4.py $env:WYNIKI 830 840
```
