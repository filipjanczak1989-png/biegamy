# Product First • wspólna baza

Punkt powrotu GC IV ec48fc2e6bcb4584053f8c8a224d890596abab4d. Oddzielny worktree i BM_ZYWE, bez przenoszenia bazy. Weryfikuj pełny SHA dostawy przed instalacją. Profil bez historii i profil z historią wymagają osobnej próby. Wydanie niezatwierdzone.

## Kontrakt współpracy

- Astra Cloud I utrzymuje integrację, logikę powrotu, łączenie kontekstu i testy w one/product-first. Zmiany punktowe w panel.mjs i widok*.mjs to podłączenia. Przed przyjęciem zmiany wizualnej porównaj te miejsca z bazą. Nie podmieniaj całych plików.
- Astra Cloud II odpowiada za nawigację wizualną, styl, etykiety, Identity i Miasto. Przekazuj nazwę widoku i punkt powrotu bez danych osobowych w adresie. Nie utrwalaj prywatnych danych w historii przeglądarki.
- Astra Cloud III utrzymuje World i Mirror. Tylko potwierdzony wynik, rozdział wirtualnych kilometrów i dziennika. Lustro ma odrębne stanowisko. Brak wejścia bez przypisania. Bez sterowania urządzeniami.
- Astra Lokalna utrzymuje Centrum, Windows i dostępność głosu. Profil bez lokalnego dostawcy głosu pozostaje tekstowy. Nie włączaj nagrywania przez samo pytanie.
- Ponowne otwarcie widoku wymaga bieżącej roli, zgody i odczytu. Wróć nie powtarza zapisu ani wysłania pytania. Po 401, zmianie roli lub cofnięciu uprawnienia usuń kontekst zamiast odtwarzać treść. Błąd odpowiedzi po zapisie wymaga sprawdzenia stanu.
- Gałąź robocza codex/astra-product-first. Każda dostawa przez konkretny SHA. Bez wspólnego zapisu na gałęziach innych osób. Powrót przez zamknięcie nowej instancji i start starej na jej własnej bazie.

## Złożenie do prób

- Wspólny punkt odcięcia dostaw obejmuje M5 i World 2623f673c09e3279ca46ebf76c691383f6ef6158 oraz układ dnia bd516d2ef0fff91b19174d26139231df0ce7ad72. Integracja 17abed786e8f18db05be927ac0fac67b5f046b0e.
- Zawodnik przełącza „Układ dnia” w nagłówku. W drugą stronę otwiera „Konto i rola” i „Układ tygodnia”. Preferencja dotyczy karty przeglądarki. Zachowano domyślny tydzień do porównania i pełnego dostępu do funkcji. Układ dnia korzysta z historii Astry II, tydzień z odtworzenia widoków po ponownym sprawdzeniu dostępu.
- P sprawdza zmianę układu, N pusty dziennik, R odłączenie i powrót, T dwa terminale i podwójny zapis. A jest częścią D po wejściu na konto Igora. Nie sumuj ich czasu. Nagranie G należy do renderera programowego. Wyniki dotyczą syntetycznej drużyny i jednej daty.
- Wcześniejszy stan kontrolny GC IV nie przechodzi punktów kontrolnych B, C, D, E, H i R. W E bieg się zapisał, brakowało przejścia po zapisie. W D brakowało bezpośredniego planowania z karty osoby. Nie oznacza to braku wszystkich innych sposobów wykonania tych operacji.

## Jak powtarzać odbiór

Użyj Node 24.12.0, Pythona 3 z Playwright, Chromium i ffmpeg Playwright. W świeżej kopii uruchom node one/instaluj.mjs. Ustaw BM_CHROMIUM na pełną ścieżkę przeglądarki, TZ na Europe/Warsaw i DOWODY na własny nowy katalog poza repozytorium. Ustaw FILM na 1 do nagrywania. Uruchom z korzenia kolejno python3 -Bu one/product-first/audyt.py i python3 -Bu one/product-first/sceny.py z osobnymi katalogami. SCENY ogranicza przebieg do podanego ciągu liter. Próba odtwarza układ tygodnia i jednostki syntetyczne z soboty 26 grudnia 2026. Przy innym dniu odtwórz warunki na zegarze laboratorium. B, H i D wymagają tego konkretnego kalendarza.

- Wejście odbywa się ze strony głównej. Dwie dodatkowe karty logowania w procesie testowym wystawiają istniejące syntetyczne konta Igora i Marty. Bez zmiany ról. Ela ma pusty dziennik. Igor już biegał.
- Pierwsze przejście inwentaryzacyjne objęło 82 stany. Kolejne objęło 90 stanów, 39 nazw widoków i 4750 wystąpień elementów, w tym 648 różnych par typu i etykiety. Zero błędów konsoli i przepełnień poziomych w tym drugim pomiarze 1280 × 820. Dane ze śródpróby, bez gwarancji kompletności. Zagnieżdżone formularze i Studio wymagają osobnego sprawdzenia. Etykieta nie stanowi dowodu kliknięcia.
- W nagraniach licznik obejmuje wykonane kroki skryptu wraz z próbą przerwaną. Czas obejmuje start strony i oczekiwanie automatu. Wznowienia World po pauzie są osobnymi krokami. Próg 500 ms obowiązuje.
- Brak sieci w R jest zamierzony. Dwie rozdzielone sesje Chromium w T zastępują terminale do próby współbieżności. Fizyczne telefony, Windows i głos pozostają do odbioru lokalnego.

## Połączenia

A i D korzystają ze wspólnej drogi przez świeży plan trenera, ekran dnia i zapis wykonania. Sprawdź również raport tygodnia, notatkę z osobną zgodą i odpowiedź w skrzynce. B sprawdza przeniesienie oraz odczyt przez rozmowę. Przeciągnięcie otwiera tę samą decyzję co formularz. C umożliwia porównanie treningów z jednej strony i omówienie własnego biegu z pierwszej dziesiątki. Brak jednoznacznego dopasowania zatrzymuje odpowiedź. H wraca z planu bez ponownego złożenia propozycji.

E pokazuje bieżące brawa pierwszej strony tablicy w powiadomieniach. To odczyt, bez nowego licznika nieprzeczytanych. Kliknięcie ponownie pobiera tablicę. Starszy lub wycofany wpis może już być niedostępny. Wpis udostępniony zawiera podsumowanie, bez klucza źródłowej aktywności. Nie łącz wpisów po samym dystansie. F pobiera rozliczenie ulicy po zapisie oraz po rezygnacji. G wymaga końca odcinka. Wyjście w połowie nie daje wyniku. Nie przeliczaj gry na realny dystans.

## Kontrola po północy

W E zawodniczka wybiera wczorajszą datę, po powrocie z tablicy sama otwiera własny wiersz i jego analizę. W D w niedzielę do kolejnej jednostki trzeba przejść przez „Następny tydzień”. F i T zakładają zakończenie biegu przed próbą. Przy odtwarzaniu należy dobrać daty do syntetycznego planu. Nagrania z 26 grudnia 2026 odnoszą się do 2aa9425f4016b092f050bbe9ecd06abea73ab66b.

Próba HTTPS sprawdza najpierw komunikat symulacji, potem wybór napędu i dotychczasową instrukcję klawiatury. Nie zmieniono progów czasu ani pauzy World. Po przekroczeniu czasu na Linuksie sprzątanie sprawdza PID, znacznik własnej próby i adres jej pośrednika.

## Wiesław • przekazanie do dalszego odbioru

Uruchom node one/product-first/pytaj.mjs z obu katalogów, wskazując tę samą bezwzględną ścieżkę skryptu. Każdy wiersz JSON zawiera numer grupy i pytania, temat, treść, odpowiedź, źródło, czas w ms, propozycję i sygnał humoru. Bloki po pięć pytań mają wspólny kontekst. Konta, baza i wcześniejsze propozycje pozostają w jednym świecie testowym. Zestaw to pomiar, asercje są w one/product-first.test.mjs.

Przy 200 pytaniach zmieniło się 29 odpowiedzi względem GC IV. Ogólna odmowa „Tego nie wiem” spadła z 36 do 19. To nie jest ocena poprawności wszystkich pozostałych. Priorytety dla właściciela rozmowy obejmują rozpoznanie parafraz okresów i celów (25, 28, 34, 37, 38, 44), negacji (123 i 200) oraz rozróżnienie anulowania propozycji od cofnięcia zapisu (108, 109). Dla tych grup warto porównać lokalny klasyfikator intencji z modelem językowym na osobnym zbiorze. Model nie jest potrzebny do pobrania nazwiska trenera. Potrzebna jest uprawniona projekcja. Nie oddawaj modelowi decyzji o dostępie, obliczeń, potwierdzania zmian ani alarmów medycznych. Pytania 82–84 i 198 wymagają ochrony cudzych danych. Nie uruchamiano zewnętrznych usług.

🔵 ASTRA CLOUD I
OPERATION PRODUCT FIRST
Everything Works
Gałąź: codex/astra-product-first
SHA: 2e0cebfe1e15ce4e27b1efb62492ddcb8ab88957 (checkpoint silnika)
Niedziałające ścieżki przed: w trakcie prób porównawczych
Niedziałające ścieżki po: w trakcie prób porównawczych
Status: integracja laboratoryjna
Następny krok: odbiór na zamrożonym złożeniu
