# Astra Lokalna · test nadzorowany

Dopiero po usunięciu blokad zgody i obecności oraz ponownym odbiorze. Najpierw Windows Chrome, później oddzielnie M12 Chrome i zainstalowana PWA, jeżeli dostępna. Tylko zatwierdzony prywatny HTTPS na telefonie, symulator bez klucza, testowy profil, fikcyjne zdania. Brak lokalnego PL oznacza BLOKADĘ. Nie nagrywaj dźwięku.

| Próba | Oczekiwany wynik |
|---|---|
| Odbierz uprawnienie mikrofonu. Wpisz pytanie w pisze i pisze-glos | Tekst w obu, odczyt tylko w drugim. Ani jednej prośby o dostęp |
| Wycofaj zgodę podczas czytania, potem osobno w trakcie nasłuchu | Natychmiastowa cisza i zgaszona kontrolka. Brak wznowienia przez 30 s i po końcu TTS. Niedostępna kontrolka zgody to FAIL |
| Dwie karty jednego profilu, STOP 10 razy przy utracie transportu pierwszej | Jeden mikrofon, jedno żądanie STOP, druga karta nie potwierdza obecności pierwszej. Brak starego zdania w następnej turze |
| Zmiana profilu, blokada ekranu, odłączenie słuchawek, każde osobno | Cisza, brak odczytu przez głośnik, ruchu ust i powrotu nasłuchu |
| Jedna wypowiedź, potem przerwanie lektora | Jedna odpowiedź, bez echa. Powrót tylko w aktywnej rozmowie ze zgodą |
| Lokalny Intervals, częściowy zapis, restart, konflikt 5/19 km | Weryfikuj opis i liczebność w obu kalendarzach. Brak zgodności wymaga ostrzeżenia |

Przerwij każdą nieudaną próbę. Zablokuj mikrofon w systemie, wycisz wyjście, zamknij wszystkie karty, zatrzymaj serwer testowy, sprawdź kontrolkę. Raportuj SHA, urządzenie, wersje systemu i przeglądarki, tryb, czas zdarzenia, liczbę wywołań, wynik oczekiwany i rzeczywisty oraz PASS / FAIL / BLOKADA. Bez audio, kluczy i treści użytkowników.

ASTRA CLOUD III
