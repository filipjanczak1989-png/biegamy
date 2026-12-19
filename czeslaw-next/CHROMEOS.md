# BiegaMy Studio • Chromebook i Linux

## Pokaz bez instalowania oprogramowania

1. W aplikacji Pliki otwórz archiwum. Skopiuj jego zawartość do nowego folderu w Moich plikach. Otwórz **czeslaw-next.html** w Chrome. Jeśli wyświetli się kod, przeciągnij plik do nowej karty przeglądarki.
2. Wybierz **Zobacz prezentację**. Wyłącz Wi-Fi i uruchom plik jeszcze raz. Pokaz, ćwiczenia, instrukcje i syntetyczne raporty działają bez konta. Przycisk **Stop** przerywa pokaz.
3. Na ekranie **Studio** wybierz **Przykład A**, jeden przysiad i **Ćwicz bez kamery**. Po pokazie potwierdź ruch strzałką w prawo. W podsumowaniu użyj **Zapisz wynik testowy**. Tylko ta sesja ma do niego dostęp. Po powrocie do recepcji poprzedni wynik znika. Nie ma połączenia z kontem zawodnika.
4. W **Więcej → Głos** sprawdź dostępność polskiego głosu lokalnego. Brak głosu pozostawia napisy. W **Ustawieniach** wybierz tryb oszczędny, jeżeli animacje przycinają. Wyłącz go po zakończeniu próby, jeśli chcesz wrócić do pełnej animacji.
5. Przy drugim monitorze rozszerz pulpit i obróć tylko ekran treningowy w ustawieniach ekranów. Przenieś na niego okno, wybierz **Lustro**, układ i **Pełny ekran**. Sprawdź widoczność przycisku Stop, całych stóp na animacji i kolejnego ćwiczenia. Strzałka w lewo przełącza pauzę. Utrata widoczności karty zamyka sesję. Nie przełączaj kart podczas treningu.

## Opcjonalny koordynator lokalny

Pokaz z pliku działa bez Linuksa. Jeżeli środowisko jest dostępne i dozwolone przez właściciela, skorzystaj z [instrukcji Google dotyczącej Linuksa](https://support.google.com/chromebook/answer/9145439?hl=PL). Nie zmieniaj zasad urządzenia zarządzanego. Skopiuj rozpakowany katalog jako **studio** do Plików systemu Linux. W terminalu Debiana lub na samodzielnym Linuksie z Node 24 wykonaj z katalogu domowego poniższe polecenia.

```sh
cd ~/studio
node --version
env -u BM_SIEC node czeslaw-next/strefy/serwer.mjs
```

Otwórz http://localhost:8177/ekrany w dwóch osobnych oknach. Wybierz Reception i Mirror, a następnie przepisz odpowiednie kody z terminala. Trzecie okno może pełnić rolę Control. Kody są ważne pięć minut. Nie publikuj ich. Jeżeli Chrome nie przekazuje połączenia do kontenera, sprawdź http://127.0.0.1:8177/ekrany w przeglądarce w tym samym Linuksie lub wróć do pokazu z pliku. Nie otwieraj portów na routerze. Ctrl+C zatrzymuje koordynator.

## Kwalifikacja HP 8 GB

**Stan próbny.** Brak testu na fizycznym Chromebooku. Sam rozmiar pamięci nie kwalifikuje procesora, GPU ani kamery. Do prób z czujnikami potrzebna osobna zgoda. Pokaz z pliku nie korzysta z kamery.

Po zgodzie na pobranie lokalnych zasobów uruchom w katalogu studio poniższe polecenia. Pierwsze wymaga sieci i curl. Drugie korzysta z plików po weryfikacji sum.

```sh
node czeslaw-next/produkt/serwer.cjs --przygotuj
node czeslaw-next/produkt/serwer.cjs --kamera
```

Otwórz http://localhost:8080/czeslaw-next.html?wagi=lokalne&diag=1. Jeżeli host nie jest osiągalny, zastosuj wariant z przeglądarką wewnątrz Linuksa tylko do sprawdzenia strony. Dostęp kamery do kontenera nie jest gwarantowany. W Chrome sprawdź [uprawnienia kamery](https://support.google.com/chrome/answer/2693767?hl=pl). Nie udostępniaj mikrofonu. Wybierz najpierw odmowę. Powrót do ręcznych ćwiczeń musi pozostać możliwy.

- Zapisz wersję systemu i Chrome, skalę interfejsu oraz dostępność WebGL, WebGPU i WASM w Diagnostyce. Obecność interfejsu nie dowodzi akceleracji.
- Porównaj zimny i ciepły start. Powtórz z jednym oraz kilkoma oknami przez 1, 10 i 60 minut. Odczytaj FPS, p50, p95, opóźnienie wyniku, odrzucone klatki, CPU i pamięć. Sprawdź zmniejszenie dostępnej pamięci przy zwykłym obciążeniu. Nie wymuszaj awarii systemu.
- Przy zgodzie na próbę fizyczną sprawdź pusty kadr, pełną postać, przesłonięcie, dwie osoby i przerwanie serii. Porównuj z niezależnym ręcznym liczeniem. Nie zapisuj obrazu, punktów ani identyfikatorów. Po Stop sprawdź zgaśnięcie kontrolki kamery i brak aktywnych zadań.
- Porównaj czytelność z 2 i 4 metrów przy oświetleniu studia. Sprawdź pilot, dotyk, klawiaturę, odmowę pełnego ekranu, brak głosu i powrót do recepcji.
- Cel wynosi 15 do 30 FPS i p95 opóźnienia wyniku poniżej 150 ms. To kryterium wydajności nie potwierdza poprawności ćwiczeń. Liczenie pozostaje ręczne do kwalifikacji i audytu.
