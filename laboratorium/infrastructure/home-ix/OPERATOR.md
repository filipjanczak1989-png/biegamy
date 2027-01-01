# Astra Lokalna • One 1.4.7 w laboratorium

Źródło produktu z wydanie/one-1.4.7, SHA 4a26efa24c374c6832dfd71c248f0777e93240ae. To prywatne opakowanie testowe wydania. Nie jest instalatorem produkcyjnym. Drugie archiwum 37a8c607 jest poprzednim kandydatem z Mission Control VIII wyłącznie do próby zmiany kodu. Nie jest oficjalnym 1.4.6.

## Przed startem

Jednorazowy odizolowany Linux x86-64 albo ARM64 z glibc, zwykłe osobne konto, lokalny dysk z obsługą wykonywania programów i ponad 2 GiB wolnego również na pliki tymczasowe. Zalecam 2 GiB dostępnej pamięci przy próbie na komputerze z przeglądarką. Nie próbuj przy 92 MiB. Wymagane Bash, coreutils, /proc, pidfd, /usr/bin/python3 ≥3.12 z PIL.Image i cryptography oraz przeglądarka. Node 24.12.0 obu architektur w paczce. Bez npm i pobrań. Brak narzędzi systemowych oznacza STOP. Nie ma instalowania zależności na komputerze użytkownika. Nie używać sudo.

Przygotuj pusty katalog na niezależnym urządzeniu odłączonym od internetu, z działającą pętlą lokalną. Nie podłączaj katalogów osobistych. Lokalny wydawca logowania i aplikacja działają na tym samym komputerze, na losowych portach. Ogranicznik połączeń TCP Node jest dodatkowym zabezpieczeniem. Nie zastępuje odłączenia sieci. Flaga offline=false wyłącza zapasową stronę PWA. Nie włącza dostawcy. Bez AI, OCR, płatnych integracji i rzeczywistych kont.

Zweryfikuj SHA archiwum względem sumy przekazanej zaufanym kanałem. Manifest bez niezależnie znanej sumy nie dowodzi pochodzenia. Po rozpakowaniu wejdź do katalogu One-147-IX. Z tego katalogu wykonuj wszystkie polecenia.

```bash
sha256sum -c SHA256SUMS
bash pilot.sh first
bash pilot.sh login
```

first wykonuje kontrolę, inicjalizację, próby logowania, zamknięcie, kopię i start na 900 s. Do samej kontroli służy `bash pilot.sh preflight`. Nie ponawiaj first na istniejących danych. Otwórz adres origin z wyniku na tym samym sprzęcie. Polecenie login działa w lokalnym terminalu. Nie zapisuj wyniku, nie przesyłaj kodów. Dane dostępowe i klucze powstają lokalnie. Odśwież login, jeśli kod wygasł.

## Obsługa

```bash
bash pilot.sh status
bash pilot.sh restart 900
bash pilot.sh stop
bash pilot.sh restore
bash pilot.sh status
```

status aktualizuje one-ready-test/panel.html, wybierz „Pomiar”. Przy działaniu sprawdź health ok, http 200, accounts 2, właściwy SHA, ai false. pending podczas pracy oznacza niezamkniętą sesję. Po stop oczekuj active false, pending false i po restore tej samej generacji testu oraz kopii. Po automatycznym STOP wykonaj `bash pilot.sh backup`, następnie restore i status. Następna sesja przez `bash pilot.sh start 900` (10–3600 s). Nie wznawiaj po awarii lub HOLD. Panel statystyczny PANEL.html zawiera pomiary historyczne.

## Zmiana wydania i sprzątanie

W drugiej, świeżo rozpakowanej kopii użyj `bash pilot.sh trial`. Cykl inicjuje starszy kod, przechodzi na nominację, wraca do starszego kodu, ponownie aktualizuje i sprawdza odzysk w kwarantannie. Do ręcznego powtórzenia po trial służą rollback, check, update, check, restore, status z prefiksem bash pilot.sh. Przełączanie wymaga zatrzymania, czystej aktualnej kopii i zachowania obu wydań. Kod jest sprawdzany na klonie bieżących danych. Brak zgodności oznacza STOP, bez cofania danych. Samo first nie ma poprzednika.

Po zakończeniu i potwierdzeniu, że cały katalog próby ma zniknąć, zatrzymaj sesję i użyj `bash pilot.sh purge DELETE-TEST`. Usuwa wyłącznie oznaczone one-ready-test wraz z lokalnymi kopiami i kluczami. Nie umieszczaj tam innych plików. Nigdy nie publikuj ani nie przekazuj katalogu po uruchomieniu.
