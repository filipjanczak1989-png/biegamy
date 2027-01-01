# Raport B · Every Run Tells a Story II

Laboratorium na osobnej gałęzi astra-cloud-i/maps-replay-II. Baza 4a26efa24c374c6832dfd71c248f0777e93240ae. Moduły poprzedniej próby z d0034efb7d8634d014d35cf5ff6daceef87f49eb. Plan z 4c26fbf6400c8951b1f0af9cd1920b92803732d4. Wyniki B nie należą do nominacji. Wcześniejsze dokumenty, patch XI i katalog dowody opisują poprzedni stan. Nie stosować patcha ponownie.

## Wejście i kontrakt

Uruchom w czystej kopii gałęzi pod Node 24.12.0. Zainstaluj zależności przez `node one/instaluj.mjs`. Użyj świeżego katalogu BM_DIRECTOR_HOME i `node one/product-first/director.mjs`. Test automatyczny uruchamia lokalny serwer próbny. Zawodnik → Dziennik treningów → Analiza treningu z pliku → wybór prywatnego źródła → Mapa i odtwarzanie → Odtwórz → Początek i koniec fragmentu. Wybór kolejnego pliku pozwala porównać odcinki. Wyczyszczenie usuwa dane z widoku, oryginał na dysku pozostaje.

| Połączenie | Zakres i warunek integracji |
|---|---|
| M1 | W kopii One podłączone dynamicznie w jednym miejscu. FIT/GPX/TCX → próbki przebieg.mjs → wykresy, Replay i analiza na jednej osi sekund. Awaria importu widoku pozostawia analizę. Dla trenera brak nowego wejścia. Przed przyjęciem Astra II powinna sprawdzić cały układ aplikacji, w tym PWA. |
| M2 | Eksport jednej sesji po ostrzeżeniu wymaga decyzji i pracy w aplikacji Android. Bez rozpakowywania kopii konta. |
| M3 | Lokalny JSON w laboratorium to tablica zdarzeń native-run-v1 od start do zakoncz, jeden UUID, kolejne nr i niecofający się czas t w ms. Limit wejścia 25 MB i 250 tys. zdarzeń. Nie jest to obietnica formatu eksportu telefonu. Walidator (część bez CRC linii) i silnik pochodzą z 9ff22dfc83342cc5f27809fb4989ec464fb867cd. Przygotowanie odtwarza skrypt przygotuj.sh. |
| M4 | Na tę próbę ponowny wybór pliku. Brak trwałego wiązania wpisu z lokalizacją. Zapis komentarza w One nie zapisuje śladu. |
| M5 | telefon.mjs → replayTelefonu(host,{most,sesja,maDostep,signal}). Zaufany host sprawdza właściciela, wysyła {v:1,typ:'przebieg',sesja}, wymaga {ok:true,v:1,przebieg:{zdarzenia}}. Po wylogowaniu obowiązkowe abort. W Chromium sprawdzono kontrakt zastępczym transportem. Brakuje wiązania w APK i pomiaru M12. |
| M6 / M7 | Strumienie Intervals i udostępnienie trenerowi wyłączone. Wymagają osobnych zgód i oceny prawnej. |

Cloud II dostarcza rozstrzygnięte wyniki, metry, czas i pochodzenie. Indeks jest prywatną projekcją. Bez zapisu rekordów, kilometrów lub przyznań z Replay. Astra III udostępnia tylko dziennik wybranej sesji i sygnał odebrania dostępu. Astra II wiąże wykres i odcinek z osią sekund. Architekt odpowiada za listę zasobów, role i usuwanie. Dane GPS, indeks i czasy nie trafiają do telemetrii. Prywatny widok pokazuje także początek i koniec. Ewentualna publikacja wymaga zgody, maskowania stref i powrotów oraz odrębnego odbioru. Brak podkładu online. Nie łączyć przez luki. Zatrzymanie stopera i brak ruchu pozostają osobne. Z pliku bez znacznika nie rozstrzygamy, kto zatrzymał stoper.

## Odtworzenie prób z katalogu one/mapy

```sh
SILNIK=$PWD/silnik-v1.mjs node --test podroz.test.mjs polaczenia.test.mjs ../fit-wiarygodnosc.test.mjs
node --expose-gc pomiar.mjs
BM_CHROMIUM=/usr/bin/chromium python3 chromium.py
BM_CHROMIUM=/usr/bin/chromium python3 ../convergence/proba-przebiegu.py
```

Własne testy, Node 24 i Python Playwright, Linux. W dowody-II są logi oraz zrzuty syntetycznego FIT. Pierwsze 25/25, potem most 1/2. W 45. sekundzie luki pozostawało 116,8 m z wcześniejszej próbki. Replay teraz odcina wskazania od początku przerwy dłuższej niż 10 s. Ostateczny zestaw 27/27, w tym odwrócenie czasu, wysokość poza zakresem −500 do 9000 m w modelu Replay, stadion, zaniki, postój, zmiana właściciela i powroty w strefę prywatną. Nie weryfikowano wszystkich skoków wysokości w zakresie.

Chromium 156, 360 i 1024 px. Pięć źródeł na szerokość, w tym TCX bez GPS. Odcięty import mapy zostawił wykresy. Oryginalna próba One potwierdziła fragmenty, multisport, komentarz i brak wysyłki pomiarów. Wstrzyknięty prywatny indeks w tej samej przeglądarce obejmuje 1825 syntetycznych wpisów w pięciu latach z powieloną geometrią. Widok z gotowego indeksu 61,3 / 38,4 ms w chrome3.txt, 366 wpisów po filtrze 2024, abort usuwa płótno. Nie są to pomiary telefonu ani czas dekodowania 1825 plików. Oddzielny pomiar Node obejmuje 100 km i 86 400 s. Przed udostępnieniem trzeba sprawdzić fizyczny telefon, wydajność wielu różnych tras, odbiór APK i ochronę danych na urządzeniu współdzielonym.
