# Odbiór sprzętowy dla Astry Lokalnej

Tylko nadzorowana diagnostyka po decyzji właściciela. Wersja 871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f nie ma zgody na rozmowę live. Najpierw Windows Chrome, następnie M12 Chrome oraz osobno PWA, jeżeli dostępna. Na M12 tylko zatwierdzony prywatny HTTPS. Brak wejścia lub lokalnego PL oznacza BLOKADĘ. Nie obchodź zabezpieczeń.

1. Zapisz SHA, system, przeglądarkę, profil testowy, wyjście audio i dostępność lokalnego pl-PL. Uruchom zwykły symulator IV bez klucza, bez flagi próbnej. Używaj fikcyjnych danych i cichego pomieszczenia. Nie rejestruj audio.
2. Przy zablokowanym mikrofonie wpisz „Co sądzisz o jazzie?”. Wymagany tekst i polski odczyt na żądanie bez prośby o mikrofon. Sam tekst oznacza brak funkcji.
3. Po świadomej zgodzie na mikrofon powiedz tę frazę. Oczekuj jednej odpowiedzi, ciszy mikrofonu podczas TTS i jednego powrotu po końcu. Powtórz ze słuchawkami. Odłącz je podczas wypowiedzi. Oczekuj ciszy, nieruchomych ust i braku wznowienia.
4. Osobno podczas otwierania, słuchania, oczekiwania i odczytu użyj STOP, następnie w nowych sesjach cofnij zgodę, zmień profil i zablokuj ekran. Brak dostępnej kontroli oznacza FAIL. Sprawdź wskaźnik systemowy, ekran i dźwięk od razu oraz po 30 s. Zero aktywnych wejść i spóźnionych odpowiedzi.
5. Otwórz drugą kartę tego samego profilu. Wymagany jeden właściciel wejścia. Przerwij transport do serwera testowego, naciśnij STOP dziesięć razy i przywróć transport. Oczekuj jednej logicznej operacji, jawnego braku potwierdzenia do czasu weryfikacji, braku wznowienia i braku poprzedniej tury w nowym pytaniu. Wyłączenie Wi-Fi na localhost nie przerywa pętli lokalnej.

**Po każdym odstępstwie** przerwij próbę, zablokuj mikrofon w systemie, wycisz wyjście, zamknij wszystkie karty testowe i zatrzymaj serwer. Sprawdź zgaśnięcie kontrolki. Zapisz numer kroku, czas, oczekiwany i rzeczywisty stan, liczbę wywołań, PASS / FAIL / BLOKADA, bez treści rozmów i tokenów. Usuń tylko profil testowy.

GO dla Haiku wymaga najpierw zielonego powtórzenia wszystkich blokad laboratoryjnych na nowym SHA, udanego odbioru lokalnego na danej platformie i osobnej zgody na usługę. Windows nie zalicza M12.

ASTRA CLOUD III
