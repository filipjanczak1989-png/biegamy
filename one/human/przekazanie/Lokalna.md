# Astra Lokalna • test na Windows

Użyj osobnej kopii gałęzi z Node 24.12.0. Z katalogu repozytorium w PowerShell, na profilu syntetycznym i z nieużywaną nazwą katalogu.

```powershell
node one/instaluj.mjs
$env:BM_ZYWE = Join-Path $env:TEMP ("one-glos-" + [guid]::NewGuid().ToString())
$env:BM_WIESLAW_WARSZTAT = "1"
node --import ./one/product-first/para.mjs one/zywe/start.mjs --director
```

Otwórz wydrukowany adres 127.0.0.1 w Chrome w osobnej karcie. Nie wystawiaj portu w sieci. Po próbie zakończ Ctrl+C. Zapisz SHA, wersję Windows i Chrome oraz wynik każdego etapu, bez nagrań, nazwisk i prywatnych tekstów.

1. W systemie wybierz wyjście, odtwórz dźwięk testowy. Sprawdź mikser Chrome, wyciszenie karty, właściwy profil Bluetooth i głośność. Ustaw lokalny polski głos w Windows, sprawdź odczyt systemowy. W Wiesławie wybierz Ustawienia rozmowy → Głos → Sprawdź odczyt. Zapisz osobno czy dźwięk rzeczywiście słychać. Głos może być widoczny w systemie i niedostępny w Chrome.
2. Przygotuj pakiet offline PL w Chrome. Pobieranie tylko po świadomym potwierdzeniu. Sprawdź uprawnienie mikrofonu karty i Windows. Wyłącz dostęp do internetu przy działającym loopbacku. Pytanie tekstowe powinno pozostać ciche. Naciśnij mikrofon i zapytaj „Co mam jutro w planie?”. Oczekuj jednego pytania, jednej zgodnej z planem odpowiedzi i faktycznego dźwięku. Po wypowiedzi wejście musi się wyłączyć.
3. Przerwij odczyt mikrofonem. Powtórz z wyłączonym czytaniem. Sprawdź utratę urządzenia i niepełny zapis. Szkic trzeba móc poprawić. Rozmowa swobodna wymaga osobnego świadomego uruchomienia. Zrób trzy tury na głośnikach i trzy na słuchawkach. Sprawdź czy Wiesław nie nagrywa własnego głosu. Po wyjściu, zminimalizowaniu, stopie i odmowie mikrofon nie może sam wrócić.
4. Powtórz w zainstalowanym oknie i na drugim koncie. Sprawdź czas zimnego startu oraz zużycie CPU i RAM na UHD 605. Zgłoś odrębnie ostatni widoczny etap i faktyczny odsłuch.

## Interpretacja

W ustawieniach głosu i przez eksport stanProby() z mowa.mjs dostępne są czasy narastające od rozpoczęcia próby. Bez audio i treści. Brak etapu nie potwierdza jego wykonania. Pakiet, zgoda, mikrofon, start, audio, sygnal, mowa, fragment i transkrypcja pochodzą z różnych API. Chrome może pominąć część zdarzeń. Fragment bez final nie jest wysyłany. zwolniono dotyczy wejścia, klik przycisku, pytanie przekazania do widoku. W trybie warsztatowym intencja i kontekst zależą od śladu silnika. To obecność odczytów, nie ocena ich poprawności. serwer to czas serwera. odpowiedz i wyswietlono oznaczają dostarczenie do widoku i zbudowanie dymku, nie pomiar wyświetlacza.

Jeśli jest odpowiedź bez wyborPL, sprawdź odczyt i lokalny głos. Po wymowa i zleconoTTS szukaj stanu tts-not-allowed, błędu silnika lub limitu czasu. synteza i koniecTTS są zdarzeniami API. Nawet przy obu zdarzeniach bez dźwięku sprawdź urządzenie i mikser. Przeglądarka nie potwierdza fizycznego odsłuchu. Pole odsluch pozostaje niepotwierdzone. Nie zbieraj próbek mowy.
