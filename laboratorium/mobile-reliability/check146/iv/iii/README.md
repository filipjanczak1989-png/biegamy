# ONE BUTTON III • niezależny recheck dla Astry Lokalnej i Klaudiusza Cloud III

Badany commit `5a907db40aaf6aa55e4ce9df214033a46cc40292` z claude-cloud/your-running-companion. Punkt odniesienia `43db1d1b955964c495945271ef8777aa05f1949a`. Testy z laboratorium `a55345976862810a33afa450045dd2daef550542`. Linux, Node 24.12.0, Chromium 156.0.8078.79. Bez zmian produktu, płatnych wywołań i nagrań. Atrapy rozpoznawania, TTS, czytnika i modelu. Wynik RC XXII 34/36 pochodzi od Wicedyrektora, poza tą macierzą.

## Windows

**GO wyłącznie dla kontrolowanej próby fizycznego mikrofonu i lektora w trybie lokalnym na jednym profilu testowym. NO GO dla pełnego scenariusza z modelem, czytnikiem i przełączaniem profili.** Sprzęt pozostaje nieodebrany.

1. Na odizolowanym profilu Windows bez kluczy API uruchomić Start.cmd z wieslaw-lab/one-button-3 tej rewizji. Sprawdzić adres 127.0.0.1, symulację bez Haiku, lokalny polski pakiet i głos PL. Wyłączyć internet po przygotowaniu pakietu, pozostawić dostęp do localhost. Bez --live, --czytnik i --proba. Nie włączać przekazywania tekstu ani pamięci. Tylko fikcyjne zdania, bez zmiany profilu i bez treningu.
2. Przy pierwszym starcie wydać STOP jeszcze podczas sprawdzania dostępności. Po zakończeniu inicjalizacji sprawdzić wskaźnik mikrofonu Chrome i systemu. Wznowienie wyłącznie ręczne. Powtórzyć STOP przyciskiem podczas odczytu i głosem podczas nasłuchu. W demonstratorze oczekiwany brak potwierdzenia zakończenia treningu.
3. Najpierw test naprzemienny. Mikrofon ma gasnąć podczas mowy. Dopiero po podłączeniu słuchawek zaznaczyć ich opcję, przerwać odpowiedź i rozłączyć słuchawki. Oczekiwane wyciszenie, zamknięcie nasłuchu i odznaczenie opcji. Zdarzenie devicechange w laboratorium nie dowodzi wykrycia rzeczywistego odłączenia.
4. Przerwać przy pierwszym ponownym starcie bez zgody, aktywnym mikrofonie po STOP, echu lub niespodziewanym odczycie. Zamknąć kartę, zakończyć serwer, wycofać uprawnienie mikrofonu. Zapisać wersje, fazę, wskaźniki i wynik bez treści rozmowy.

## Co weszło

[Porównanie kodu](integration.txt) z osobną kopią 37a9e981 po zastosowaniu audio.patch. Testowany SHA pozostał nietknięty. Usta i rozmowa II są identyczne z wersją po łatce. Sterownik zachował poprawki i rozszerza je o ciszę oraz diagnostykę. Oddzielny rozmowa3.mjs zawiera obsługę słuchawek i utraty trasy. [Regresje sterownika](../logs/5a907db4-audio.log) 20/20 wobec 15/20. Poprawione B1, B2 tekst, B5, B6 i A8. A8 w starszym teście czyta ustawienia strony II, dlatego próba headphones dodatkowo sprawdza III.

[Macierz](matrix.csv) rozdziela poprzednią stronę II i stronę III na nowym SHA. W III uruchomiono widok, dusza w konfiguracji dluga, porty kalkulatora i trasę pamięci z serwera III. [HTTP](logs/5a907db4-http.log) 11/11. XXII-01 PASS dla poprawnie adresowanych poleceń. Cztery anulowania po wejściu do czytnika dały zero nowych wywołań modelu, brak starej odpowiedzi oraz brak znacznika w następnej turze. Spóźniony alarm zachował ochronę. W trakcie pracy modelu sprawdzono abort oraz odrzucenie wyniku mimo późnego zakończenia.

[Przeglądarka](logs/5a907db4-ui.log) 20/27 wobec 18/27. Pytanie wpisane w aktywnej sesji głosowej. Wszystkie cztery próby opóźnionego uruchomienia mikrofonu przeszły. Po STOP online i offline zero wywołań start. Przeszły też usunięcie rozmowy, przerwanie i spóźniony podwójny koniec lektora. [Lokalny serwer III bez flag](logs/5a907db4-local.log) 6/6 na tymczasowym profilu, bez zgody na model. Próby częściowo się pokrywają.

## Siedem otwartych przypadków

- **Zmiana konta × czytnik lub model.** Przytrzymać operację Filipa, wybrać Kasię, zwolnić operację. W obu przypadkach interrupt:kasia. W rozmowa3.mjs obsługa onchange wywołuje utrataTrasy już po zmianie wartości pola. Znacznik wracał w kontekście Filipa, bez dowodu ujawnienia Kasi. Po czytniku wystartowała stara tura. Wymagać anulowania pierwotnej sesji bez przerywania drugiej.
- **Cofnięcie zgody × czytnik lub model.** Po revoke i wyniku stale po 650 ms nadal stan przetwarzam i jeden aktywny odbiornik poleceń. Brak starej odpowiedzi i znacznika. Test wymaga zakończenia oczekiwania i ostrożnie wyłączenia odbiornika. Zgoda na model dotyczy tekstu, samo działanie lokalnego mikrofonu nie dowodzi wysłania danych.
- **Cofnięcie zgody × gotowa odpowiedź.** Wstrzymać dostarczenie JSON po odebraniu treści, poczekać na potwierdzone revoke, zwolnić JSON. Odpowiedź wyświetlona i przekazana do TTS. Wymagać unieważnienia starej tury także po stronie klienta przed wyświetleniem i lektorem.
- **Utrata sieci × czytnik lub model.** Odciąć Chromium od serwera po starcie operacji, nacisnąć STOP, zwolnić operację. Mikrofon i lektor wyłączone. Serwer nie dostał STOP, znacznik pojawia się w kolejnej sondzie Filipa. Wymagać jawnego rozróżnienia lokalnego zatrzymania i potwierdzenia serwera oraz uzgodnienia wygasania niepotwierdzonych tur. Próba odcina też localhost, co różni się od utraty wyłącznie internetu.

[Powtórka przez zdarzenie ASR](logs/5a907db4-voice.log) używa syntetycznego onresult zamiast formularza. 5 z 12 prób przeszło, wszystkie siedem powyższych usterek wystąpiło ponownie. Wywołania sondy historii są oddzielone od licznika calls. Brak prawdziwego audio i pomiaru sprzętowego tłumienia echa.

## Powtórzenie z katalogu iv

W pełnym klonie z obiektami Git, Python 3, Playwright i Chromium pod BM_CHROMIUM. Kod 1 wymaga sprawdzenia kompletności logu. Skrypt compare.py weryfikuje liczebności. Testy serwera słuchają tylko na loopback.

```sh
sha=5a907db40aaf6aa55e4ce9df214033a46cc40292
python3 regression.py "$sha"
python3 run.py "$sha"
python3 iii/check.py "$sha"
python3 iii/check.py "$sha" --voice
python3 iii/local.py "$sha" > iii/logs/5a907db4-local.log
python3 iii/compare.py > iii/matrix.csv
```

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
