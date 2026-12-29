# JANUSZ IV 4.2.0-lab • REALITY CHECK II

Wyłącznie odizolowane laboratorium, lokalne profile syntetyczne. Użyj świeżego katalogu JANUSZ_IV_HOME z czystymi kopiami Git RC2 (One) i A4 (źródłowy BiegaMy z szablonem głosówki). Wyniki pozostają poza repozytorium. Środowisko referencyjne to Linux, Node 24.12.0, PostgreSQL 17 (BM_PG_BIN i PATH), Python 3.12, numpy 2.3.5, playwright 1.62.0 z ffmpeg Playwright, websockets 16, /usr/bin/chromium 156, systemowe ffmpeg i ffprobe. Dla próby kart potrzebny jest odizolowany Xvfb.

Z katalogu z janusz/ wykonaj po ustawieniu JANUSZ_IV_HOME na ścieżkę bezwzględną i przygotowaniu zależności.

```bash
(cd "$JANUSZ_IV_HOME/RC2" && node one/instaluj.mjs && BM_DIRECTOR_HOME="$JANUSZ_IV_HOME/seeds4/RC2" node one/product-first/director.mjs --przygotuj)
bash janusz/iv/run.sh rc2 Blink
```

Powtórka wymaga nowej nazwy zamiast Blink. Kod 1 oznacza alarm, 2 brak kompletnego pomiaru na etapie oceny. Przerwanie przygotowania również blokuje odbiór. Pliki 01–10 zawierają dane wejściowe i odczyty. Surowe INCOMPLETE przed oceną oznacza brak orzeczenia. Wyłącznie judge.py ustala wynik merytoryczny. Uruchom ponownie przez python judge.py "$JANUSZ_IV_HOME/Blink/cases". Kryteria 01, 03 i 08 sprawdzają odpowiednio rozróżnienie częściowej realizacji, wspólną podstawę rekordu i prognozy oraz skalowanie całej sumy. Wymagają uzgodnienia z właścicielem produktu.

## RC2-12

W każdej próbie oddzielny profil. Monitor zapisuje WebM, obraz początkowy i końcowy, zdarzenia DOM, nawigacji, żądań i konsoli. detect.py czyta katalog sesji. gate.py czyta katalog całego przebiegu. Użycie FFmpeg daje próbki 25 Hz, również powtórzone klatki. Zegar nagrania względem logów jest przybliżony. Nie wyklucza to zaniku między próbkami ani problemu fizycznego wyświetlacza. Wykrywanie opiera się na odchyleniu luminancji, krawędziach i środku obrazu. Sama ciemność jest dopuszczalna. Zanik treści DOM sprawdzany co 100 ms. Skok ≥120 px, 3 przebudowy w 15,5 s, 8 żądań jednej operacji w 3 s, 3 początki oczekiwania w 10 s lub ciągłe 10 s oczekiwania są alarmami do weryfikacji. Efekty nawigacji, fokusu, przewijania i zmian pól w czasie działań i 850 ms po nich mają osłonę przed fałszywym alarmem. Niezależnie badamy klatki i sprawdzamy wpisane wartości oraz fokus w punktach kontrolnych. Próg serii żądań może złapać krótki skok, a przeoczyć wolną pętlę. Sprawdź również periodic. Symulacja simulated.py generuje sztuczne zdarzenia widoczności. Jej wynik nie zastępuje zwykłej sesji.

## Obowiązkowa osobna próba kart przy odbiorze P1

Na prywatnym ekranie wirtualnym, w izolowanym kontenerze testowym, z katalogu rc2. Chromium uruchamia się bez własnego sandboxa w jednorazowym profilu. Nie używaj prawdziwych danych.

```bash
export PYTHONPATH="$PWD/../..:$PWD/..:${PYTHONPATH:-}"
Xvfb :97 -screen 0 1600x1000x24 -nolisten tcp &
pid=$!
DISPLAY=:97 python native.py RC2 Blink/native3
kill "$pid"
python recovery.py "$JANUSZ_IV_HOME/Blink/native3"
```

Zdarzenia away, back, capture, sample zawierają [ms, document.hidden, widoczność widoku, długość tekstu, klasa ukryte]. Przełącz kartę na 800 ms. W cyklach 1–3 zatrzymaj odpowiedzi /v1 do około 500 ms po powrocie i sprawdź nazwę operacji w pause. Skrajne cykle są kontrolami bez opóźnienia. Zanik nadal obserwowany po 100 ms blokuje. Jeżeli nie ma poprawnych przełączeń lub pauz, uznaj wynik za niekompletny. Nie odsłaniaj wcześniej prywatnej treści w ramach poprawki.

ASTRA CLOUD IV — JANUSZ, INDEPENDENT QUALITY DIRECTOR
