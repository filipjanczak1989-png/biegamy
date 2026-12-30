# One • audyt techniczny TEST, 30.12.2026

**BLOCK na uruchomienie dla osób.** Środowisko testowe tylko z fikcyjną historią i bez rzeczywistych danych zdrowotnych. Wyniki infrastruktury nie zastępują odbioru produktu.

## Co sprawdzono

|Źródło Git|Wynik|
|---|---|
|wydanie/one-1.4.4, e770292384c13fb8a69a72b2d4702ec649bf8480|Baza gałęzi infrastruktury. W nowym one/koordynacja/ODBIOR.md wynik wspólny BLOCK.|
|codex/claudius-stabilizacja-133, 720dde0df83a1b2f1a6e801fcd4dc4860571f931|1.4.5 SAFETY & INTEGRITY, sekwencja 22. Próbna rewizja w tym raporcie. Wprowadza ponowienia czyszczenia kopii po błędzie. W chwili odczytu brak osobnego zdalnego wydanie/one-1.4.5.|
|codex/claudius-master-integration, d1b98c9f1bd17f5d1c2e18cb0ed9e45cf9751600|Nominacja 1.4.0. STAN.md i REJESTR-WYDAN.json na 720dde0d nadal wskazują kandydata 67ac501016b0b6adc14a75a888d15707eaa6a471 i bieżące 6dc69308bc083f9a7c6237d6fa47b196776a35fe z wyjątkiem GC2-01.|
|main, 13e0ae07174c6005f5bb66aed90b5f3e225a3784|Pierwsze BiegaMy, osobny audyt kosztów.|
|wydanie/native-run-baza-4, 8a5342b3cf68cd697191dd15c31be3d0682db7b8|Źródło kontraktu APK. Numer Androida jest niezależny od One.|

## Ścieżka od procesu do danych

* one/.node-version i srodowisko.mjs wymagają dokładnie Node 24.12.0. instaluj.mjs pobiera obiekty Git 08ee2340… i 1b1c0a40…, instaluje Three.js 0.180.0 i opcjonalnie OCR Tesseract. przygotuj.mjs sprawdza przypięcia i odtwarza Next. Sam ZIP infrastruktury nie zawiera produktu. Konieczny dostęp do GitHub, npm i dystrybucji Node. Przed wystawieniem sprawdzić aktualizacje bezpieczeństwa przypiętej wersji z integratorem.
* one/hosting/vps/biegamy-one dobiera linux-arm64 dla aarch64 lub x64, sprawdza podpis sum Node i SHA-256. Linux, systemd, git, Python 3 z PIL do obróbki zdjęć, age, rsync, SSH, Caddy. node:sqlite jest częścią Node. Brak dowodu z ARM64, szczególnie dla PIL, OCR i opcjonalnego głosu.
* one/serwer.mjs:629 sam nasłuchuje na loopback 8191 i nie tworzy pełnego gospodarza. Kod zakłada lokalny Host i Origin. Nie wystawiać serwera demo, trybu proba, katalogu repo ani portów Node. one/hosting/start.mjs + gospodarz.mjs w trybie test wiążą 127.0.0.1:8291 i :8292 według vps/obsluga.mjs. Kontrolują logowanie przed startem, podpis kopii i rejestr usunięć. Tryb beta pozostaje wyłączony w hosting/decyzje.mjs.
* Supabase Auth dostarcza tożsamość. genesis/uwierzytelnienie.mjs prowadzi sesje w pamięci, z osobnym wyborem roli i organizacji. Aplikacja używa m.in. sesji i rewizji w JSON /v1. Po restarcie liczyć się z odtworzeniem sesji lub logowaniem. Operator tworzy dwa konta, wydaje dwa zaproszenia, weryfikuje TOTP dla ról uprzywilejowanych. Limit gospodarza 20 miejsc poza operatorami nie jest listą dwóch dozwolonych osób.
* hosting/kopie.mjs obejmuje pięć baz SQLite (genesis, klub, proba, serie, heritage). Na trwałym lokalnym dysku trzymać cały katalog baz z plikami pomocniczymi. Zdjęcia w bazach powiększają każdą kopię. Zabezpieczyć osobno szkice.klucz z alpha/mobile/klucz.mjs. Nie zakładać, że przywrócenie serwera odtworzy szkice z urządzenia. Pliki FIT tylko syntetyczne. Prywatne pliki i diagnostyka poza webroot.
* BIEGAMY_ONE_KONFIGURACJA wskazuje konfigurację systemd. BIEGAMY_ONE_GALAZ wybiera wyłącznie zatwierdzoną linię wydania. BIEGAMY_ONE_KLUCZ_KOPII przekazują narzędzia obsługi. Nie ustawiać flag laboratoryjnych BM_ONE_ALPHA, BM_POSTAC, BM_PIPER, BM_OCR_LAB. Opcjonalne BM_ALPHA_DRAFT_SECRET wskazuje plik. Nie ustawiać ręcznie przy standardowym układzie.
* convergence/PWA.md opisuje baner aktualizacji i ręczne odświeżenie. Offline działa ekran zastępczy i opcjonalny lokalny odczyt dwóch tygodni planu. Brak gwarancji zapisów bez sieci. Podczas testu nie włączać planu offline na współdzielonym urządzeniu. PWA z localhost nie przenosi pamięci na nowy origin.
* /v1/bieg-z-telefonu wymaga JSON bez Origin, parowania kodem i kolejnych żądań Bearer. Domyślne przepisywanie Origin dla każdego POST w hosting/Caddyfile jest tu niezgodne z serwer.mjs:319. Osobna reguła w pakiecie. Intervals.icu wymaga OAuth, zegarek.json i osiągalnego webhooka. W TEST webhook zamknięty. Brama AI wymaga osobnego adaptera, zgód, budżetu i kontroli dziennika. Nie podłączono płatnych API.

Wyniki i zakres powtórki są w [DEPLOY.md](DEPLOY.md).
