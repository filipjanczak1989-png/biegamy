# Próby lokalne | 30.12.2026

Wszystkie dane testowe syntetyczne. Repozytorium i zależności pobrano na stanowisko budowy. Próby funkcjonalne odbyły się na localhost z testowym wydawcą logowania. Nie użyto M3, płatnego API, produkcyjnego Auth ani DNS.

| Próba | 1.4.5 / 9ed3b0cb | 1.4.6 LAB / 56fd47a8 |
|---|---|---|
| Czysta instalacja, Node 24.12.0, one/instaluj.mjs | 42 składniki, 0 błędów | 42 składniki, 0 błędów |
| Aktualizacja, powrót kodu, ponowna aktualizacja przez proba-wydan.mjs | z e7702923, 5/5 etapów | z 9ed3b0cb, 5/5 etapów |
| Własny pakiet Caddy i rozpakowana aplikacja | PASS | PASS |
| ARM64 pod QEMU na x86-64, aplikacja w trybie proba | HTTP 200, pięć baz i poprawna kopia | HTTP 200, pięć baz i poprawna kopia |
| Pamięć rozmów, prywatność, retencja, kasowanie i eksport w czeslaw.test.mjs | 1/1 | 1/1 |
| Pozostałe zestawy | 64/64 hosting i komunikacja, 20/20 brama AI, 28/28 modele i preferencje | 58/58 kopie, brama, modele i preferencje |

Obie aktualizacje zachowały trening sprzed zmiany oraz późniejszy zapis. Po drugim przejściu konsultacja i zajęcia były w kalendarzu. Nie jest to dowód zgodności dowolnej przyszłej migracji.

**Dodatkowo 1.4.5.** one/hosting/proba.mjs 13/13, testowy Caddy ograniczony do loopback. Prawdziwe age i rsync do odrębnego lokalnego katalogu, atrapa świadka. Odtworzenie po utracie baz, kontrola starszego rejestru, potwierdzenie, że konto nie wraca. proba-niezawodnosci.mjs z ziarnem 7, 237 czynności, 5 przerw, 42 urwane połączenia. Bez utraty i podwójnego zapisu potwierdzonych operacji, zgodność kopii po ruchu.

**Dla obu pakietów.** Rzeczywisty Caddy z tymczasowymi certyfikatami i nazwami hostów, podstawiony loopback, porty, ścieżki i testowy adres dozwolony. Poprawne HTTPS, odmowa drugiemu adresowi mimo nagłówka X-Forwarded-For, zły Origin odrzucony, CSP, brak dostępu do diagnostyki z zewnątrz, odmowa zapisu na APK, kontrola MIME syntetycznego pliku. Odmowa podmienionego archiwum i powtórnej inicjalizacji. Dwa procesy testowe Node z ograniczeniami systemu plików nie mogły odczytać ani nadpisać atrap wyników i radia. Testy rozliczeń obejmują równoległe żądania, wyłącznik, cztery limity i niepełny pomiar bez wywołania Haiku.

**Granice dowodu.** Emulator uruchomił binarny Node ARM64 i kod aplikacji. Próby aktualizacji, odtwarzania i prywatnego proxy wykonano na Linux x86-64. systemd-analyze w trybie user sprawdzał kopie definicji z atrapami ExecStart. Nie potwierdzono realnego rootfs, cgroup, VPN, SSH do drugiej lokalizacji, TLS z publicznego CA, Androida ani prawdziwego API. Na współdzielonym hoście wymagana jest weryfikacja poza M3 zgodnie z MASZYNA3.md. Nie używać instalatora VPS z globalną zaporą i zastępowaniem proxy.
