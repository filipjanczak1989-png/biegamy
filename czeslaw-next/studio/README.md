# Przysiady z Czesławem | instrukcja próby

Wersja do przeglądu w odizolowanym worktree. Przed decyzją o wdrożeniu potrzebny jest test na komputerze docelowym.

## Uruchomienie na komputerze w studiu

1. Otwórz PowerShell w katalogu głównym gałęzi `codex/czeslaw-next-1.0`. Przy wyłączonym łańcuchu, wolnym porcie 8080 i zainstalowanych Node oraz curl wykonaj `node czeslaw-next/studio/proba.cjs`. Poczekaj na adres. Proces pobiera manifest i trzy części wag po HTTPS, sprawdza ich sumy SHA-256 i trzyma pliki tylko w pamięci. Zmiana wydania zatrzyma start. Serwer nasłuchuje wyłącznie na 127.0.0.1. Biblioteki nadal wymagają sieci.
2. Otwórz [panel testowy z lokalnymi wagami](http://127.0.0.1:8080/czeslaw-next/studio/?diag=1&wagi=lokalne) w oknie Chromium bez wcześniej zarejestrowanego service workera. Parametr `diag=1` pokazuje diagnostykę. Bez `wagi=lokalne` przeglądarka pobiera model bezpośrednio z TF Hub. Jeśli przygotowanie wag się nie uda, do próby ręcznej można uruchomić `python -m http.server 8080 --bind 127.0.0.1` i otworzyć [demo](http://127.0.0.1:8080/czeslaw-next/studio/). Nie otwieraj pliku bezpośrednio z dysku.
3. Wybierz **Rozpocznij sesję**, **Przysiady** i po przeczytaniu informacji **Włącz kamerę**. Wymagany jest tryb 640 × 480. Nie potrzebujesz konta ani mikrofonu. Model i biblioteki wymagają sieci. Po odmowie lub braku modelu wybierz **Ćwicz bez kamery**. Dodawaj wykonane powtórzenia ręcznie. Wyniki ręczne i wykryte są rozdzielone.
4. Ustaw jedną osobę bokiem. Zostaw w kadrze głowę i stopy. Poczekaj na kalibrację oraz wyprost. Sprawdź pełny przysiad, samą połowę ruchu i serię. Użyj **Pauza**, **Wznów**, ponownie się ustaw. **Stop** pokazuje podsumowanie i zwalnia urządzenia. **Wróć do recepcji** usuwa wynik. Na koniec zamknij kartę i zatrzymaj serwer klawiszami Ctrl+C.

## Co sprawdzić przed kamerą

- [ ] Przed kliknięciem wskaźnik kamery jest zgaszony. W diagnostyce początkowo zero zasobów. Po odmowie dostępna jest seria ręczna.
- [ ] Podgląd pojawia się niezależnie od pobierania modelu. Zanotuj stany kamery, backendu, modelu i rozpoznawania oddzielnie. Przy kłódce porównaj osłonę, uprawnienia, sterownik i systemowy podgląd. Sam błąd WebGL nie rozstrzyga przyczyny.
- [ ] Wypróbuj wolne ładowanie przez 30 do 60 sekund oraz Stop w trakcie pytania o zgodę, uruchamiania kamery i pobierania wag. Spóźniona zgoda nie może ponownie otworzyć podglądu.
- [ ] Porównaj z ręcznym liczeniem trenera 10 pełnych i 5 płytkich ruchów, powolny i szybki rytm, obie strony i różne oświetlenie. Zanotuj osobno pominięcia i fałszywe zaliczenia.
- [ ] Zasłoń kolano, wyjdź z kadru w trakcie ruchu i wprowadź drugą osobę. Liczenie ma być przerwane. Sprawdź powrót do wyprostu po przerwie i brak zaliczenia starego ruchu.
- [ ] Sprawdź głos polski i napisy, przerwanie, przycisk bólu, pauzę, odłączenie kamery, ukrycie karty oraz kolejną osobę. Pauza zostawia tor do wznowienia, ukrycie karty kończy sesję.
- [ ] Powtórz sesję co najmniej 10 razy. Po Stop oczekuj zgaszenia lampki, zera zasobów i pustej kolejki. Po powrocie do recepcji nie może zostać wynik poprzedniej osoby.
- [ ] Zmierz w dłuższej próbie pamięć procesu, CPU, FPS i czas klatki po rozgrzaniu oraz po 15, 30 i 60 minutach. Sprawdź komputer docelowy z domyślną konfiguracją i bez WebGL. Zapisuj jedynie zbiorcze liczby i kody błędów. Bez zdjęć, punktów i danych uczestników.

## Interpretacja

- Vision odpowiada za kalibrację, kąty, filtr i jedyny automatyczny licznik. Adapter wysyła zatwierdzone zdarzenia widoku, fazy, strony, jakości i powtórzenia. Core przyjmuje wynik bez przeliczania, sprawdza poprzednią fazę i ciągłość. Ruch przerwany utratą wiarygodności przepada. Przysiad jest symetryczny, więc bez określonej strony wartość pozostaje pusta.
- Nowa warstwa sesji używa rdzenia rundy 4 do sterowania treningiem, priorytetami i głosem. Zegar symulatora biegu pozostaje odłączony. Wskazówki dotyczące kadru to zamknięta lista napisów. Brak wejścia dla modeli tekstowych i dowolnych instrukcji. Ćwiczenie nie służy do diagnozy.
- Model MoveNet MultiPose Lightning v1 pracuje lokalnie w osobnym wątku. Jeden wątek i najwyżej jedna klatka w locie. WebGL, następnie WASM, ostatecznie CPU. Wymiar wejściowy sieci do 256 pikseli na WebGL i 160 na WASM i CPU. Zmniejszenie może utrudnić wykrycie dalszej osoby. Limity 15, 15 i 5 klatek na sekundę. [Konfiguracja modelu](https://raw.githubusercontent.com/tensorflow/tfjs-models/master/pose-detection/src/movenet/constants.ts). Źródła plików to cdn.jsdelivr.net, tfhub.dev, www.kaggle.com i storage.googleapis.com. Nie ma wysyłania obrazu, zapisu ani telemetrii. Zależności zewnętrzne pozostają ryzykiem dostępności i wymagają przeglądu przed produkcją.
- Robocze progi dla wykrytej osoby wynoszą 0,18 przy wyszukiwaniu dodatkowej sylwetki i 0,35 przy kwalifikacji pojedynczej. Każda druga wykryta osoba unieważnia ruch. Model może przeoczyć osobę albo staw. Pewne punkty to odsetek punktów w kadrze spełniających próg 0,55. To nie jest prawdopodobieństwo prawidłowej techniki.
- Limity są oddzielne. Na zgodę przewidziano 45 s, na start podglądu 8 s, na każdy backend 20 s, na załadowanie modelu 75 s, na odpowiedź wątku 4 s. Po 15 s bez kalibracji pojawia się dodatkowa wskazówka. Kontrola ciągłości wideo działa niezależnie co 500 ms. Brak postępu przez ponad 2 s oznacza blokadę. Pomiar starszy niż 250 ms nie zalicza ruchu. Powolny sprzęt może nie zapewnić ciągłości.
- FPS to odwrotność odstępu między rzeczywistymi wynikami, czas klatki obejmuje transfer i analizę. Reakcja głosu jest mierzona od polecenia do zdarzenia startu syntezy, a napisy mają oddzielny pomiar. Nie jest to pomiar akustyczny. Zasoby to zarejestrowane uchwyty sesji, w tym tory, wątek, zegary, nasłuchy i zajęty kanał. Stałe elementy recepcji i systemowy monit o zgodę nie należą do tej liczby.

## Odtwarzanie testów

```powershell
node --test tests/czeslaw-next-studio.test.js
node --test --test-concurrency=1 "tests/*czeslaw*.test.js" "tests/blizna-634*.test.js"
$env:BM_PROBA_STUDIO = '1'
node --expose-gc tests/czeslaw-next-studio.test.js
Remove-Item Env:BM_PROBA_STUDIO
```

Długa próba wykorzystuje wirtualny zegar i punkty sztuczne. Obserwacja sterty Node po wymuszonym odśmiecaniu nie zastępuje testu przeglądarki z fizyczną kamerą, wagami modelu i pamięcią GPU.


## Wyniki rundy 5

- Automatycznie sprawdzono 26 przypadków Studio, w tym 100 startów i zatrzymań. Podczas godziny symulowanej uzyskano 1500 powtórzeń i stałe 8 zasobów, po Stop zero. W próbie z 12 odczytami po odśmiecaniu rozrzut sterty po pierwszych trzech próbkach wyniósł 183736 B.
- W Chromium z wirtualną kamerą i syntetycznym detektorem licznik przeszedł od zera do dwóch. Zniknięcie i druga osoba unieważniły rozpoczęte ruchy. Sprawdzono pauzę, wznowienie, podsumowanie, zero zasobów i powrót do recepcji.
- W Chromium bez WebGL, z kamerą testową i prawdziwymi wagami, bezpośrednie ładowanie sieciowe nie powiodło się. Dlatego do próby zalecamy lokalne wagi. Z nimi WASM wykonał dwuminutowy test. W 12 próbkach odczytano od 0,6 do 4,3 FPS i od 206,3 do 1553,5 ms. W 11 próbkach zadziałała ochrona przed przeciążeniem. Osiem zasobów, po Stop zero. Sterta JS głównej strony po odśmiecaniu wzrosła z 938812 do 949880 B, maksymalnie 961752 B. Te pomiary nie obejmują wątku detektora ani całej pamięci procesu.
- Po wymuszonym pominięciu WASM CPU załadował model, ale analiza zakończyła się błędem bez odczytu FPS. Tor został zwolniony, dostępny pozostał wybór trybu ręcznego.
- Nie sprawdzono sprzętu docelowego, skuteczności wykrywania ludzi przez model, poprawności głosu słyszanej przez użytkownika ani godzinnego obciążenia fizycznego stanowiska. Nie potwierdzono przyczyny wcześniejszej kłódki. Wymagany test z listy powyżej.

## Mutacje

Każdą zmianę wykonano oddzielnie na pierwszym wystąpieniu w kopii pliku. Zestaw 26 testów Studio zakończył się kodem 1 dla każdej z 42 zmian.

| Nr | Plik | Oryginał | Mutacja | Testy z błędem |
|---|---|---|---|---:|
| 1 | bramka.mjs | `e.sesja !== sesja` | `false` | 1 |
| 2 | bramka.mjs | `e.nr <= ostatni` | `e.nr < ostatni` | 1 |
| 3 | bramka.mjs | `!liczba(e.nr)` | `false` | 1 |
| 4 | bramka.mjs | `e.jakosc < 29` | `e.jakosc < 20` | 1 |
| 5 | bramka.mjs | `e.jakosc > 100` | `false` | 1 |
| 6 | bramka.mjs | `!strony.has(e.strona)` | `false` | 1 |
| 7 | bramka.mjs | `!Number.isSafeInteger(e.licznik)` | `false` | 1 |
| 8 | bramka.mjs | `Reflect.ownKeys(e).length === wszystkie.length` | `true` | 1 |
| 9 | adapter.mjs | `t <= ostatnio` | `t < ostatnio` | 1 |
| 10 | seria.mjs | `faza !== 'dol'` | `false` | 1 |
| 11 | seria.mjs | `e.licznik !== wynik + 1` | `false` | 1 |
| 12 | seria.mjs | `e.licznik !== wynik)` | `false)` | 1 |
| 13 | seria.mjs | `sposob === 'recznie' && ekran` | `true && ekran` | 2 |
| 14 | seria.mjs | `!s.pauza) {` | `true) {` | 1 |
| 15 | seria.mjs | `wstrzymaj(e.typ === 'pauza');` | `void 0;` | 2 |
| 16 | seria.mjs | `panel('zamknij');` | `void 0;` | 6 |
| 17 | kamera.mjs | `strumien.getTracks()) t.stop();` | `strumien.getTracks()) void t;` | 2 |
| 18 | kamera.mjs | `zas.dodaj(() => t.stop())` | `zas.dodaj(() => {})` | 3 |
| 19 | kamera.mjs | `watek.terminate();` | `void 0;` | 18 |
| 20 | kamera.mjs | `if (ms > 250)` | `if (ms > 700)` | 1 |
| 21 | kamera.mjs | `tor.muted || teraz() - ostatniaKlatka > 2000` | `tor.muted` | 1 |
| 22 | kamera.mjs | `wideo.currentTime !== kontrolaWideo` | `false` | 4 |
| 23 | kamera.mjs | `logika.odstep(backend, ile)` | `logika.odstep('cpu', ile)` | 2 |
| 24 | kamera.mjs | `znacznik === generacja` | `true` | 1 |
| 25 | stanowisko.mjs | `system.document.hidden) ukryj()` | `false) ukryj()` | 1 |
| 26 | zasoby.mjs | `cel.removeEventListener(typ, fn)` | `void 0` | 21 |
| 27 | zasoby.mjs | `system.clearTimeout(id)` | `void 0` | 20 |
| 28 | kamera.mjs | `zgoda: 45000` | `zgoda: 47000` | 1 |
| 29 | kamera.mjs | `podglad: 8000` | `podglad: 9000` | 1 |
| 30 | kamera.mjs | `backend: 20000` | `backend: 22000` | 1 |
| 31 | kamera.mjs | `model: 75000` | `model: 30000` | 2 |
| 32 | kamera.mjs | `kalibracja: 15000` | `kalibracja: 16000` | 1 |
| 33 | kamera.mjs | `osoby.length > 1` | `osoby.length > 2` | 1 |
| 34 | kamera.mjs | `ocena < 0.35` | `ocena < 0.25` | 1 |
| 35 | kamera.mjs | `wideo.srcObject = null;` | `void 0;` | 19 |
| 36 | kamera.mjs | `pomiar.probka([], teraz());` | `void 0;` | 1 |
| 37 | stanowisko.mjs | `typReakcji = audio.backend().startsWith('Lokalny')` | `typReakcji = true` | 1 |
| 38 | stanowisko.mjs | `odrzucone++;` | `void 0;` | 1 |
| 39 | kamera.mjs | `klatka: 4000` | `klatka: 4100` | 1 |
| 40 | seria.mjs | `e.faza === 'dol' &&` | `false &&` | 1 |
| 41 | seria.mjs | `e.faza === 'zejscie' &&` | `false &&` | 1 |
| 42 | kamera.mjs | `=== 'lokalne'` | `!== 'lokalne'` | 1 |
