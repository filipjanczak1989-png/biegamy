# BiegaMy 1.4.6 • Wiesław

Warstwa wizualna do integracji. Baza interfejsu d5300127012fa615cbca3a59f104e0f5f2c93f15. Sterownik i pamięć z claude-cloud/your-running-companion, ONE BUTTON II 37a9e98184e3e5138235915afaaab0a5eeb0c188. Wspólny produkt bez zmian.

## Przegląd

Otwórz Wieslaw.html. „Porozmawiaj” uruchamia symulację nasłuchu. Wybierz żart i przerwij odpowiedź pomarańczowym przyciskiem. STOP pozostaje niezależny. Lite można przełączyć także w trakcie rozmowy. Plik działa z osadzonym sterownikiem i zapisanymi odpowiedziami laboratoryjnymi. Pamięć w tej wersji pokazuje podpisany przykład z innej sesji próbnej. Odświeżenie rozpoczyna nową demonstrację. Pełny przepływ z aktualną pamięcią i wyjaśnianiem alarmu jest w wersji serwerowej.

## Integracja w One

1. W miejsce inicjału #postac wstaw SVG z istniejącego szablonu wieslaw z ../index.html. Zachowaj klasy grup. To wcześniejsza koncepcja Studia, bez zmiany twarzy. Zatwierdzenie finalnej postaci należy do Dyrekcji.
2. Użyj dedykowanego dokumentu rozmowy albo ogranicz style style.css do kontenera widoku. Arkusz zawiera reguły dla body i nagłówka. Nie włączaj go globalnie w One. Wzorzec struktury znajduje się w studio.html.
3. Wywołaj persona(root,liteButton) raz, a otrzymaną funkcję przy każdym naStan(x) i zmianie ochrony. Pierwszy argument to stan sterownika, drugi to obiekt z polami held, stopped, joke i interrupted. Zachowane data-stan i data-ochrona z instrukcji Cloud III. Mowa potrzebuje rzeczywistego mowienie. Ruch ust jest umowny, bez synchronizacji fonemów. Żart rozpoznaje wyłącznie istniejąca intencja zart. Brak intencji daje zwykłą mimikę. Wstrzymanie i ochrona wyłączają gesty.
4. Uruchom memoryView({read,canOpen}) raz na ekran rozmowy. Port read ma zwrócić istniejącą odpowiedź {text,held} dla „Co o mnie pamiętasz?” przez ask z voice=false i consent=false. To tura w lokalnym silniku, może zmieniać liczbę wypowiedzi. Nie istnieje tu niezależny odczyt bazy. Tekst jest wstawiany przez textContent. Nie dokonujemy podziału danych na kategorie za pomocą analizy odpowiedzi.
5. Przy ukryciu, wylogowaniu, zmianie konta, STOP i alarmie wywołaj zwróconą funkcję close(false), unieważnij żądania i odmontuj widok przy zmianie konta. Zamknięcie usuwa treść z DOM i ignoruje opóźnione odpowiedzi. Wróć i Esc przywracają miejsce i fokus. Zamknięcie widoku nie usuwa pamięci. Konto Kasia należy wyłącznie do serwera próbnego. W One obowiązuje uprawniony kontekst użytkownika.
6. view.mjs jest przykładem powiązania, bez nowego sterownika. Z produkcyjnej kompozycji wyłącz proba.mjs, przykłady, records.json i testowe konto. Zachowaj tylko jeden sterownik One, jego urządzenia oraz istniejącą politykę zgód. Nie uruchamiaj drugiego nasłuchu. STOP wywołuje controller.stop(), przerwanie controller.przerwij(). Brak potwierdzenia zatrzymania wysiłku pozostaje jawny. Ochrony nie zdejmuje sam widok. Serwer dostarcza explain, numer alarmu i powody. Po wybraniu powodu dopiero świadome potwierdzenie wysyła resolve. W One użyj istniejącego procesu rozwiązania alarmu.

Kontrakt sprawdzono względem one-button/INSTRUKCJE.md, lets-talk/server.mjs, lets-talk/lab.mjs i wieslaw.mjs Cloud III. Brak odrębnego potwierdzenia osobistego Cloud III. Do wspólnego odbioru pozostaje decyzja, czy przyszły ekran pamięci ma korzystać z osobnego odczytu bez dopisania tury.

## Powtórzenie odbioru

Wymagany czysty checkout ONE BUTTON II z powyższego SHA i Node 24. Uruchom w katalogu alive146.

```sh
node server.mjs /ścieżka/do/ONE_BUTTON_II
# http://127.0.0.1:8620
python replay.py /ścieżka/do/ONE_BUTTON_II Wieslaw.html
python -m http.server 8624 --bind 127.0.0.1
```

Skrypty testowe uruchamiaj z osobnego katalogu dowodów. Potrzebne Python Playwright, /usr/bin/chromium, AXE_JS ze ścieżką do axe.min.js dla run.py oraz LAB=http://127.0.0.1:8620 dla integration.py. Świeży serwer przechowuje tylko próbę w pamięci procesu. run.py i stop.py czytają HTML z portu 8624. integration.py zmienia preferencję tekstem, sprawdza ekran pamięci, żart, powrót po alarmie, dwa etapy wyjaśnienia i STOP z pamięci. Próby laboratoryjne bez rzeczywistego audio, danych użytkowników i usług płatnych.

## Odbiór sprzętowy do wykonania

Na fizycznym Windows ustawić obszar treści 1366 × 584. Sprawdzić również skalowanie systemowe, klawiaturę i czytnik. Na słabszym telefonie zweryfikować płynność i faktyczne odłączanie mikrofonu. Lite pozostawia ten sam portret SVG, wyłącza dekoracje i ruch. Przy saveData lub deviceMemory do 4 GB włącza się domyślnie. Gdy przeglądarka nie udostępnia tych danych, służy do tego przełącznik.


## Zmierzone w Chromium na Linux

56 sprawdzeń układu w 7 wariantach, po 8 stanów. Telefon 360 × 800 i komputer 1366 × 584 przy 100% oraz 200% tekstu. Lite na obu przy 200% i dodatkowo na telefonie przy 100%. Wszystkie pomiary bez przewijania poziomego i z całym STOP w obszarze widocznym. W 24 pomiarach Lite zero aktywnych animacji. Wersję serwerową sprawdzono również z ograniczeniem ruchu. Cztery skany axe obejmowały start i pamięć na telefonie w obu trybach, bez wykrytych naruszeń. Cztery próby klawiaturowego STOP zaliczone. Oryginalny sterownik i czytnik 25/25. Testy rozmiaru tekstu zmieniają font-size dokumentu. Nie zastępują powiększenia całego systemu ani pełnego audytu dostępności.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
