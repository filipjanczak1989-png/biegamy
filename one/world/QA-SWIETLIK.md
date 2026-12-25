# Odbiór techniczny · Jezioro Świetlik

## Chromium i SwiftShader

Chromium 156.0.8078.79 headless na Linux, ANGLE Vulkan SwiftShader Subzero. Okno 1024 × 640, DPR 1. Brak pomiaru sprzętowego GPU. Poniżej pięć krótkich prób na początku pętli, bieg z symulatorem 150 spm, wspólny proces, kolejność tabeli. Po 1,7 s rozgrzewki próbka przez 12 s. N oznacza liczbę wywołań fenceSync po renderze w stanie gry. Statystyki liczone z N−1 odstępów. FPS to 1000 podzielone przez medianę odstępu w ms. 1% low to 1000 podzielone przez średnią z najwolniejszego 1% odstępów, liczebność zaokrąglona w górę. P95 według najbliższej rangi. Są to odstępy wysyłania klatek, bez pomiaru fizycznej prezentacji monitora. Liczniki Three.js, aktywny bufor po adaptacji i sterta JS w MB pochodzą z końca próby. Nie mierzono VRAM ani całej pamięci procesu.

| Profil | N | FPS | 1% low | mediana / P95 ms | bufor | wywołania | trójkąty | JS MB |
|---|---:|---:|---:|---:|---|---:|---:|---:|
| Potato | 165 | 14,09 | 6,78 | 70,95 / 100,5 | 491×307 | 89 | 45 020 | 27,31 |
| Low | 146 | 12,25 | 7,98 | 81,6 / 102,1 | 522×326 | 231 | 80 112 | 27,51 |
| Medium | 84 | 7,25 | 5,14 | 138 / 170,1 | 655×409 | 242 | 94 764 | 28,04 |
| High | 62 | 5,24 | 3,96 | 191 / 234,5 | 655×409 | 246 | 107 886 | 19,84 |
| Ultra* | 16 | 3,42 | 2,57 | 292,1 / 389,5 | 655×409 | 252 | 125 752 | 19,52 |

*Ultra zatrzymała pauza bezpieczeństwa przy 21 m. Końcowa przerwa nie ma kolejnego znacznika. Wynik szczątkowy. Dla N poniżej 101 wartość 1% low wynika z jednej klatki. Do porównań produkcyjnych potrzeba dłuższych serii. Żaden profil nie osiągnął na tym procesorze celu sprzętowego. Low i Potato różnią się liczbą postaci oraz detalami, a Medium i wyższe włączają mapy cieni. Materiały menu w katalogu QA pokazują także ostatni stan po zatrzymaniu, więc kadry nie zawsze przedstawiają ten sam metr trasy.

## Pełna pętla

Checkpoint b0d80337db5c0c9ecbb4fbbddb78c3728c1d7e88 przed korektą gałęzi drzew i kamery. Symulator roweru 80 rpm, Low, 800 m, 129,87 s, 4 bramki, 12 obręczy, 320 pkt. Bez wznowień i wyjątków strony. 1328 znaczników, mediana 11,05 FPS, 1% low 4,72 FPS. Odstępy 90,5 ms mediana, 161,2 ms P95, 338,5 ms maksimum. Próbki JS od 19,31 do 33,05 MB, na końcu 20,54 MB. Kadr podsumowania po zatrzymaniu 248 wywołań, 75 130 trójkątów, 337 geometrii, 17 tekstur. Zasoby są inicjalizowane wraz z pojawianiem się kolejnych odcinków. Jedna pętla nie potwierdza stabilności wielogodzinnej.

## Regresja i ograniczenia

- Dwa cykle Iten → Góry → Wybrzeże → Miasto → Stadion → Polska z menu. Oba powroty do Polski w Low miały 86 geometrii, 6 tekstur i 11 programów w kadrze startowym. Nie ma w tej wersji przejścia między sektorami w trakcie biegu.
- Przy aktywnym biegu sprawdzono 7 kamer, zmiany Low → Potato → Low, pogodę, tryb Obok, pauzę ręczną i wznowienie. Wymuszona blokada wątku 660 ms dała pauzę „klatka”. Test importu gra.mjs w Chromium dał „utrata” przy 251 ms bez próbki. Osobne wywołanie kroku z brakującą prędkością dało „przerwa” i stan „pauza” bez przyrostu drogi. To dwie próby modułu. W dostępnym start.mjs symulator ruchu podaje 0 przy utracie i resetuje kalibrację. Nie potwierdzono pauzy po fizycznym rozłączeniu urządzenia. Ta ścieżka wymaga weryfikacji właściciela Universe 3. Nie zmieniano jej.
- Sprawdzono okna 390×844, 720×1280 i 1280×720. Przy pionowym Studio poprawiono odstęp między suwakiem i portretem. Ponowny test DOM przy 720×1280 przeszedł. Brak fizycznego telefonu. Po pomiarach profilowych skorygowano jeszcze kadr Panorama, kolor kałuż i odstępy interfejsu. Pakiet lokalny uruchomiono w Chromium na Linux. Plik CMD wymaga odbioru na Windows.
- Kontrola integralności 30 składników, 30 testów Node w trzech zestawach. Pełny przejazd trwał około dwóch minut. Pozostaje próba długotrwała, testy na fizycznych GPU, telefonie, ocena komfortu bieżni i akceptacja artystyczna.

## Windows · Astra lokalna

1. Do samego pokazu wypakuj Swietlik.zip, pozostaw strukturę katalogów, zainstaluj Node.js 24.12.0 i uruchom START.cmd. Pozostaw okno terminala otwarte. Adres na 127.0.0.1 można wkleić do Chrome. W PowerShell można również uruchomić `node demo.mjs`. Ctrl+C kończy serwer. Niczego nie instaluj przez npm wewnątrz paczki pokazu.
2. Do regresji użyj pełnego, odrębnego klonu wskazanej gałęzi, z historią potrzebną do pobrania przypiętego Next. Z katalogu głównego uruchom poniższe polecenia. Potrzebne są Node 24.12.0, Git, Python z Playwright oraz Chrome. Dostosuj ścieżkę Chrome do lokalnej instalacji.

```powershell
node one/instaluj.mjs
node one/przygotuj.mjs
node --test one/world/test.mjs one/wyniki-world.test.mjs audyt-universe/universe.test.mjs
$env:BM_CHROMIUM = "C:\Program Files\Google\Chrome\Application\chrome.exe"
python one/world/qa/swietlik.py "$env:TEMP\BM-profile" 1024 640
python one/world/qa/swietlik.py "$env:TEMP\BM-sceny" 1024 640 sceny
```

3. Zapisz SHA, model CPU i GPU, wersję sterownika, tryb zasilania, Chrome, DPR, rozdzielczość i dane chrome://gpu. Porównaj z nazwą renderera w skrypcie. Oddziel SwiftShader od sprzętu. Powtórz profile trzy razy w 1920×1080 z osobnymi katalogami wyników. Odrzuć próby przerwane z agregacji, zachowaj ich logi. Cele to 30/30/45/60/60+ FPS.
4. W zwykłym Chrome zrób pełne 800 m biegu i roweru, powtarzaj przez minimum 30 minut. Co pięć minut zanotuj pamięć procesu, GPU i JS po GC. Porównuj te same miejsca i ten sam profil. Obserwuj rozjazd stóp, klikanie ustawień, zakręty, przejście mostka, nachylenie, metę i ducha drugiego okrążenia. Sprawdź zmianę karty, P i wznawianie. Nie obniżaj progu pauzy. Na właściwym adapterze testowym Universe zweryfikuj utratę sygnału i brak naliczania dystansu do jawnego wznowienia.
5. Na telefonie w lokalnym środowisku testowym One sprawdź oba obroty, dotyk, suwaki i powrót z tła. Nie wystawiaj serwera demonstracyjnego do sieci. Na pionowym ekranie studia sprawdź czytelność z 3 m, szczególnie komunikatów i pauzy. Dołącz wyniki z oznaczeniem sprzętu.
