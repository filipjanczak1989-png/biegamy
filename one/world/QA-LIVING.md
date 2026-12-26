# Living World • wyniki prób

## Odczyty renderera

Linux, 4 vCPU AMD EPYC 9V74, limit pamięci 16 GiB, Node 24.12.0, Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader Subzero. Wszystkie liczby z renderera programowego. Brak pomiaru Intel UHD 605, sprzętowego GPU, VRAM, poboru mocy i opóźnienia ekranu.

Porównanie z nowym przebiegiem G9 na tej samej maszynie. Ten sam skrypt audyt-universe/grafika/regresja.py i port WebGL 960 × 540. W każdym sektorze 200 wysłań, 199 odstępów, po 0,5 s symulacji i 4 m na krok. Co krok porównano migawkę stanu z równoległą grą bez renderera. Próba obejmuje zmianę kamery i pogody, anulowanie rezerwy i przygotowanie następnej trasy. Nie jest to pomiar 800 m w czasie rzeczywistym. Mediana FPS to 1000 podzielone przez medianę odstępu, 1% low przez średnią dwóch najdłuższych odstępów. P95 według rangi w górę. Liczniki Three przy 796 m, sterta JS po 800 m. Liczby klatek dotyczą odstępów wywołań po synchronizacji i requestAnimationFrame. Jeden pomiar na wariant, bez przedziału ufności.

| Profil | Sektor | FPS | 1% low | P95 ms | Trójkąty | Wywołania | Geometrie | Tekstury | Bufor px | JS MiB |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| G9 Low | polska | 14.81 | 1.99 | 218.2 | 94728 | 87 | 209 | 17 | 417×235 | 33.0 |
| G9 Low | iten | 19.72 | 1.99 | 83.7 | 52044 | 83 | 171 | 13 | 417×235 | 31.4 |
| G9 Low | gory | 20.66 | 2.8 | 83 | 59130 | 72 | 168 | 8 | 417×235 | 61.4 |
| G9 Low | morze | 29.76 | 4.55 | 83.9 | 61940 | 86 | 208 | 8 | 417×235 | 31.1 |
| G9 Low | miasto | 28.82 | 3.1 | 83.3 | 56582 | 69 | 172 | 12 | 417×235 | 60.8 |
| G9 Low | stadion | 29.33 | 2.94 | 91.6 | 43192 | 78 | 182 | 9 | 417×235 | 61.5 |
| Low | polska | 19.61 | 3.32 | 100.1 | 66405 | 63 | 62 | 10 | 417×235 | 26.2 |
| Low | iten | 29.67 | 3.83 | 68.5 | 28074 | 60 | 51 | 6 | 417×235 | 25.1 |
| Low | gory | 29.33 | 5.11 | 67.8 | 29992 | 48 | 34 | 1 | 417×235 | 25.3 |
| Low | morze | 28.82 | 5.51 | 71.9 | 50039 | 62 | 61 | 1 | 417×235 | 24.3 |
| Low | miasto | 29.67 | 4.33 | 76.0 | 34713 | 45 | 38 | 5 | 417×235 | 24.5 |
| Low | stadion | 29.94 | 5.43 | 43.5 | 32982 | 54 | 48 | 2 | 417×235 | 50.9 |
| Potato | polska | 29.5 | 3.86 | 66.1 | 49302 | 56 | 47 | 10 | 239×134 | 25.4 |
| Potato | iten | 30.03 | 5.29 | 49.8 | 27226 | 60 | 51 | 6 | 239×134 | 36.4 |
| Potato | gory | 29.94 | 5.45 | 52.2 | 28444 | 48 | 34 | 1 | 239×134 | 25.0 |
| Potato | morze | 29.94 | 6.63 | 49.2 | 50009 | 62 | 49 | 1 | 239×134 | 42.4 |
| Potato | miasto | 29.67 | 4.48 | 66.3 | 33903 | 45 | 38 | 5 | 239×134 | 24.3 |
| Potato | stadion | 29.94 | 5.12 | 47.7 | 23982 | 54 | 48 | 2 | 239×134 | 34.5 |

## Zmiana w profilu Low

| Trasa | Mediana FPS | 1% low | P95 ms | Trójkąty |
|---|---:|---:|---:|---:|
| polska | +32.4% | +66.8% | -54.1% | -29.9% |
| iten | +50.5% | +92.5% | -18.2% | -46.1% |
| gory | +42.0% | +82.5% | -18.3% | -49.3% |
| morze | -3.2% | +21.1% | -14.3% | -19.2% |
| miasto | +2.9% | +39.7% | -8.8% | -38.7% |
| stadion | +2.1% | +84.7% | -52.5% | -23.6% |

Pierwsza iteracja na Low dawała dla Polski 12,02 FPS. W drugiej objęto odcinaniem odległych obiektów również kolekcję, zmniejszono las i liczbę warstw szumu nieba. Widoczny koszt to krótszy zasięg detali i możliwość nagłego pojawienia się elementów. Skoki przy tworzeniu nowej rezerwy wciąż są istotne. Niskie 1% low wyklucza deklarację stabilnych 30 FPS. Wysokie profile wymagają osobnego odbioru na urządzeniach docelowych.

Metropolia w pierwszej pełnej serii nowych tras osiągnęła 20,04 FPS w Low. Po korekcie ruchu i zasięgu okien w L2 powtórzono osobno oba profile miasta z zachowaniem trybu roweru, nocy i schematu kroków. Te wiersze pochodzą z osobnej próby od zimnego startu. Różnice rzędu kilku procent mogą zależeć od obciążenia. Pełne przebiegi przed korektą są w Nowe-Low i Nowe-Potato, a powtórki w Miasto-Low i Miasto-Potato. Katalog Low zawiera wczesną iterację. Wybrzeże pozostaje niżej niż G9 w medianie, z lepszym 1% low.

Sprawdzono też wariant 234561 i wybór wyzwania dnia, wyciszenie trenera, osobne ostrzeżenie podczas pauzy, wznowienie i pamiątkę „Balony nad doliną” po 800 m w Iten. Ponowne nagranie Metropolii z paczki po dodaniu ikony zakończyło się bez błędów konsoli. Wersja z HUD pokazuje limit 9 km/h bez imienia. Test lokalny Windows i potwierdzenia zespołu pozostają otwarte.
## Próby w One i samodzielnym World

- 108/108 testów Node, w tym 4 testy adaptera Alive, Atlasu i progu czasowego. Kontrola 35 przypiętych plików bez błędów. W pierwszej serii po zmianie HUD test wymagał zachowania identyfikatora cz-postac. Wrócił on na wspólny portret. Test pozostał bez zmian.
- Sesja 1 • 264 s, 2400 m, trzy sektory. Sesja 2 • 1048 s, 9600 m, 12 sektorów i 11 przejść bez zatrzymania. Rower, symulator, Potato, okno 830 × 840 w One. Po obu sesjach dane treningowe bez zmian. W drugiej próbie porównano 202 odczyty, minimum sterty JS w pierwszej i ostatniej ćwiartce wyniosło 18 i 15 MB, największy odczyt 40,7 MB. Maksymalne pary geometrii i tekstur były takie same w obu połowach dla każdego sektora. Świetlik 60/10, Iten 51/6, Alpy 47/1, wybrzeże 48/1, miasto 51/5, stadion 47/2. Test nie mierzy zajętości pamięci sterownika.
- Wyprawa • pierwsza próba z zapisywaniem obrazów na telefonicznych rozmiarach okna wywołała pauzę po 567 ms zamiast oczekiwanej pauzy po utracie fokusu. Usunięto rysowanie poza główną pętlą w trakcie biegu przy zmianie okna. Powtórzenie bez zrzutów przeszło, łącznie z kontrolą położenia HUD, zapisem na 120 m, wznowieniem po awarii serwera, bramą na 806 m, pojedynczym trofeum po powtórzeniu mety i 13 zmianami sektora. W tej próbie serwer testowy skraca dojście do bramy wpisem 770 m. Długie jazdy powyżej nie stosowały tego skrótu. Zmiana dwóch warunków nie rozstrzyga przyczyny pierwotnego opóźnienia.
- Pauza • sygnały symulatorów bieżni, roweru i Kinecta wywołały pauzę po ustaniu próbek. Osobno wznowienie po przeładowaniu i zatrzymanie po blokadzie 750 ms. W testowym panelu początkowym pojawiały się też odpowiedzi 403 na żądania planu i profilu przed wejściem do World. Uprawnień nie zmieniano. Próby nie korzystały ze sprzętu.
- Arena • widok 35 m u trenera i drugiej osoby, doping, odłączenie toru i zamknięcie pokoju. Syntetyczni uczestnicy w próbie portu to dane testowe. Żadnej zmiany serwera Areny.
- Film • rzeczywiste kadry CDP, profil Low, sześć sektorów oraz siódmy ujęty z HUD fragment Iten. Kontener 25 kl./s z powtórkami według czasu przechwytywania. To nie jest pomiar FPS. Brak ścieżki audio. Porównanie korzysta z nagrania G9 i podobnych ujęć, różniących się o kilka metrów. W pierwszym przechwytywaniu pojawił się błąd HTTP 404 w konsoli po otwarciu pokazu. Dodano lokalną ikonę karty.
- Zakres graficzny • objętościowe postacie i krajobrazy pozostają stylizowane. Uproszczone osoby tła nie odwzorowują ruchu tak dokładnie jak zawodnik. Kamera pilnuje korytarza drogi i wysokości w tunelach, bez pełnej detekcji wszystkich przeszkód. Wysiłek jest wizualną funkcją czasu odcinka i prędkości. Brak pomiaru zmęczenia osoby, automatycznego sterowania i sprzętowych testów biomechaniki. Warianty wypraw i widok dnia korzystają z obecnej mapy. Nie dodano usługi sieciowej wydarzeń ani trwałego systemu pamiątek. Turnieje i start współdzielony należą do istniejącej Areny.

## Odtworzenie

W oddzielnej kopii laboratoryjnej z zależnościami One i Node 24.12.0 sprawdzić node one/przygotuj.mjs. Dla Python Playwright ustawić BM_CHROMIUM na ścieżkę Chrome. W chmurze użyto Chromium z flagą --enable-unsafe-swiftshader tylko dla izolowanego testu lokalnego. Na sprzętowym GPU pominąć flagę i BM_SOFT. Polecenia PowerShell uruchamiać pojedynczo, ze świeżymi danymi testowymi.

```powershell
node --test one/world/test.mjs one/world/qa/zycie.test.mjs one/moduly.test.mjs
python one/world/qa/dluga.py 16.8 dluga12.json
python one/world/qa/wyprawa.py
python one/convergence/proba-areny.py
python audyt-universe/pauza4.py wyniki 830 840
python audyt-universe/stanowisko.py run 830 840
python one/world/qa/spotkania.py wyniki
$env:PROFIL = 'Potato'
$env:WYNIKI = 'wyniki/Potato'
python audyt-universe/grafika/regresja.py
$env:PROFIL = 'Low'
$env:WYNIKI = 'wyniki/Low'
python audyt-universe/grafika/regresja.py
```
