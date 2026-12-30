# Studio Wiesława · One Experience II

ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE  
Baza wydanie/one-1.4.2 · 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7

## Uruchomienie

Z tego katalogu wykonaj `python pakuj.py /tmp/Studio.html` i otwórz plik w przeglądarce z obsługą JavaScript. Wersja źródłowa korzysta z fotografii toru i fontu Barlow Condensed z Design System 3.0. Plik wynikowy ma je w środku wraz z licencją fontu. Nie wymaga usług zewnętrznych. Dla automatyzacji uruchom w katalogu repozytorium `python -m http.server 8327 --bind 127.0.0.1` i przejdź pod /laboratorium/studio-experience/.

Wszystkie wypowiedzi, czas ćwiczeń, osoby i historia sportowa stanowią fikcyjne przykłady. Nie wprowadzaj danych prywatnych. „Porozmawiaj” uruchamia scenę po naciśnięciu. Naciśnięcie ponowne przerywa. W ustawieniach wybierz pytanie, brak zgody, brak pakietu języka, tempo prezentacji napisów i charakter. Opcja z humorem zmienia odpowiedź o wczorajszym biegu. „Napisz” daje trzy edytowalne przykłady. Inny tekst otrzymuje jawne wyjaśnienie ograniczeń. Historia zawiera tylko ostatnią ukończoną wymianę w bieżącym dokumencie i znika po przeładowaniu. Brak modelu, mikrofonu, syntezy, zapisu pamięci i transmisji rozmowy.

## Decyzja artystyczna

1. **Bieżnia** jako propozycja domyślna. Grafit, ciepłe odbicie toru, pomarańczowa czapka, światło na ceramicznej obudowie. Główna akcja pozostaje w zasięgu kciuka.
2. **Świt** jako jaśniejsza scena. Warstwy wzgórz, wschodzące słońce i linie bieżni bez fotografii w tle. Panel sterowania pozostaje ciemny.
3. **Mini** dla słabszego sprzętu. Mniejszy rysunek, płaskie tło i zero aktywnych animacji. Zostają zmiany pozy i podpisów. Wszystkie motywy są w tym samym pakiecie. Mini ogranicza pracę ekranu, nie rozmiar pobrania.

Status postaci jest koncepcyjny. Materiały one/czeslaw/INTEGRACJA-ALIVE.md, one/dokumenty/WIESLAW-IDENTITY.md oraz WIESLAW-CHARACTER-CONTRACT.md nie dostarczyły zatwierdzonego robota. W one/world/portret.mjs i czeslaw-demo.html występuje historyczny rysunek trenera. Zachowałam motyw czapki i krótką reakcję na głos. SVG w tym katalogu jest propozycją do decyzji Filipa i Kasi. Bez podmiany postaci w One.

## Audyt i propozycje

Przedstawione w galerii zrzuty przed pochodzą z uruchomienia profilu Director III, dane przykładowe, widok zawodnika, 390×844 i 1366×584. Rejestr wskazuje 1.4.2 jako wydanie próbne. Studio zawiera wybrane ścieżki, nie pełen zestaw funkcji One. Brakująca funkcja nie jest propozycją jej usunięcia.

| Obszar | Zaobserwowane tarcie | Propozycja |
|---|---|---|
| Dzisiaj | Plan siłowy wraca drugi raz w odprawie. Dodawanie i analiza konkurują z otwarciem treningu. | Jedno wejście w dzisiejsze ćwiczenia, potem jutro, ostatni wynik i postęp. Dodawanie pozostawić w produkcie. |
| Plan | „Więcej” ukrywa narzędzia. Niewielkie opisy wykonania giną w gęstych wierszach. | Czytelny typ jednostki, wartość i jawny status. Pełny kalendarz i edycja pozostają poza próbą. |
| Dziennik | W widoku Historia występują drugie zakładki, dwa wejścia do importu i wspólne rozwinięcie filtrów, importu i wpisów ręcznych. | Dziennik w nawigacji, osobne filtry bez otwierania formularza. Szczegóły pamiętają pozycję listy. |
| Społeczność | Przed pierwszym wpisem jest siedem kategorii i trzy rozwinięcia. Kilka rozmiarów drobnego tekstu w jednym wierszu. | Najpierw wpis, wynik, reakcja i komentarz. Szukanie i publikację zachować w produkcie. |
| Ja | Osiem dużych przycisków, trzy grupy i selektor rodzaju przed treścią profilu. | Liczby zawodnika i skróty do właściwych obszarów. Unikać dwóch nawigacji do tych samych stron. |
| Wiesław | W RC6 uporządkowano pole i historię. W 1.4.2 przy odmowie zgody wciąż widać mikrofon, „Porozmawiaj”, dwa komunikaty, duży pusty środek i trzy podpowiedzi. | Jeden stan przyczyny i działanie naprawcze. Tekst i historia dostępne jednym naciśnięciem. |
| Pierwsze BiegaMy | Przegląd kodu kalendarz.html pokazuje bezpośrednie typy jednostek oraz tempo docelowe. Demonstrator Czesława ma czytelną sylwetkę i osobny stan głosu. | Nazwy ćwiczeń i następny krok pojawiają się przed startem. Nie uruchamiano starych usług ani kont. |

Wspólna typografia sportowa tylko dla tytułów, znaku i czasu. Treść, stany i przyciski korzystają z pisma systemowego. Jeden pomarańczowy akcent, stała pozycja historii i ustawień. Kontrast i ograniczenie ruchu można włączyć niezależnie.

## Liczba działań

Liczone aktywacje od wskazanego widoku, bez samego wpisywania i bez przewijania. Porównanie struktury i przejść ekranowych. Nie mierzy czasu reakcji człowieka.

| Zadanie | One 1.4.2 | Studio |
|---|---:|---:|
| Dzisiaj → dziennik | 2, Trening i Historia | 1 |
| Plan → dziennik | 1 | 1 |
| Dziennik → dostęp do filtrów | 1 rozwinięcie | 0 |
| Dzisiaj → Wiesław | 1 | 1 |
| Wiesław → historia | 1 | 1 |
| Wiesław → ustawienia | 1 | 1 |
| Wiesław → edytowalny tekst z fokusem | 1 | 1 |
| Wiesław → start próbnej sesji ćwiczeń | nieporównywalne | 3 |

## Mapa przejść

```mermaid
flowchart TD
 D[Dzisiaj] --> T[Ćwiczenia]
 D --> W[Wiesław]
 W --> H[Historia ostatniej wymiany]
 W --> U[Ustawienia]
 W --> Q[Pytanie tekstowe]
 W --> G[Słucham]
 G --> M[Myślę] --> O[Odpowiadam] --> W
 G --> P[Przerwij] --> W
 M --> P
 O --> P
 W --> B[Brak głosu] --> U
 W --> T
 T --> E[Wybrana sesja] --> A[Pauza]
 A --> E
 E --> F[Potwierdzenie końca]
 F --> T
 F --> A
 J[Ja] --> L[Dziennik z filtrem]
 J --> K[Plan]
 K --> L
 D --> X[Trening]
 L --> X
 K --> X
 X --> W
 S[Społeczność] --> C[Komentarze]
```

Dół ekranu prowadzi do sześciu obszarów. Każdy dialog obsługuje anulowanie, Escape i historię. Widoczny powrót ze startowego studia prowadzi do Dzisiaj. Przeglądarka zachowuje identyfikator treningu, filtr i przesunięcie listy w history.state. Przeładowanie ćwiczeń odtwarza etap i licznik w pauzie. Tło zatrzymuje demonstrację. Zachowanie w natywnym WebView wymaga osobnego odbioru.

## Testy i wydajność

Python Playwright, Chromium, axe-core. Ustaw OUT na katalog dowodów, AXE na plik axe.min.js i opcjonalnie CHROMIUM na program. Umieść Studio.html w OUT. Uruchom kolejno proby.py, sesje.py, wydajnosc.py, nagrania.py. Nagrania wymagają FFmpeg Playwright. Nagrania pochodzą z wersji sprzed końcowej kompaktacji zasobów i przywracania etapu po odświeżeniu. Oba nagrane przebiegi nie obejmują przeładowania.

- 77 kontroli układu, po 11 widoków na 320×568, 360×800, 390×844, 412×915, 1366×584, 1366×768 i 1920×1080. Bez poziomego przewijania, przyciski badanych stron co najmniej 44×44 CSS px. Przy 320×568 sesja zajmuje 567 px po korekcie.
- 22 skany axe-core przy 390×844 i 1366×584 bez zgłoszonych naruszeń. Automatyczne próby historii, Escape, fokusu, podwyższonego kontrastu, ograniczenia animacji, odmowy zgody, przerwania i powrotu do dziennika. Sześć sesji sprawdzonych osobno w wersji jednoplikowej. Brak pełnego audytu czytnika i testu z użytkownikiem.
- Mediany po trzech lokalnych otwarciach przy 360×800. Pierwsze wyrenderowanie treści 176 ms, przy czterokrotnym spowolnieniu procesora 372 ms. Zdarzenie load po 125,8 i 344,1 ms. Dwie kolejne klatki po kliknięciu przy spowolnieniu zajęły 29,2 ms dla Bieżni, 23 ms dla Świtu i 16,6 ms dla Mini. To orientacyjna próba przeglądarki, nie opóźnienie mikrofonu ani pomiar zużycia baterii.
- Niesprawdzone fizyczny Android, systemowy Wstecz, TalkBack, rzeczywiste urządzenia głosowe, słaby telefon i blokady systemowej klawiatury. Nie ma połączenia z produktem.
