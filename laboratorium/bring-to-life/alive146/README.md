# Make Wiesław Alive II • komponenty rozmowy

Rozwinięcie 3b4d114d9fcf7256f8b7337d2d8e11fe058dcc4a. Portret koncepcyjny z ../index.html czeka na decyzję Dyrektora. Bez zmian we wspólnym One.

## Podstawa i granice odbioru

Przeczytano i wykonano próby z wicedyrektor/rc22 (ced69355662e1ccd8e4a5c2ca33033fd6ef6773e). Wersja odniesienia ONE BUTTON II to 37a9e98184e3e5138235915afaaab0a5eeb0c188. Integracja laboratoryjna używa dokładnie 43db1d1b955964c495945271ef8777aa05f1949a z claude-cloud/your-running-companion. To poprawka RC22 z opcjonalnym portem soul. W tej rewizji brakuje dusza/umysl.mjs. Nie zatwierdza to pełnej dostawy ONE BUTTON III.

## Dwa sposoby przeglądu

- Wieslaw.html oraz Wieslaw-Lite.html uruchamiają sterownik Cloud III z jego atrapami i zapisanymi odpowiedziami z poprzedniej próby. Bez połączeń z usługami i bez dźwięku. Wybierz Porozmawiaj i poczekaj na spokojny stan „Jestem obok”. Potem wybierz Żart, przerwij odpowiedź, zapytaj o plan i rozwiń źródło. Widok pamięci to przykład wykazu z istniejącego modułu Cloud III. Dane są oznaczone jako przykładowe. Nie udaje kasowania. Odświeżenie rozpoczyna nową próbę.
- server.mjs obsługuje konto syntetyczne Kasi w pamięci procesu, używając istniejącego pokoju i /turn. Wpisz „Odpowiadaj krótko”, otwórz pamięć, sprawdź ustawienia i potwierdź usunięcie rozmowy. Sprawdź również alarm, F5 i wyjaśnienie. W tej wersji pamięć zwraca jedną wypowiedź. Używamy jej w całości, bez wydobywania faktów z języka naturalnego. Odczyt pytaniem może utworzyć turę.

## Komponenty do podłączenia

- persona.mjs przyjmuje root i przycisk Lite. Zwróconą funkcję wywołuj przy naStan(x) i zmianie ochrony. Przyjmuje stan sterownika i pola held, stopped, joke, interrupted. Stan czekam oznacza spokojne oczekiwanie z nasłuchem. Nie oznacza zgody na rejestrowanie ani trybu bez porad. Żart sygnalizuje intencja zart z portu, bez lokalnej oceny wypowiedzi. Ruch ust wymaga mowienie i jest jedynie ilustracją. Lite i ograniczenie ruchu wyłączają animacje. Dostępny przełącznik, #lite, saveData oraz deviceMemory do 4 GB.
- studio.html i style.css tworzą widok. Style obejmujące body i header należy izolować od panelu produktu. #postac zachowuje klasy i warstwy istniejącego SVG. view.mjs pokazuje powiązanie ze sterownikiem. Konto próbne, proba.mjs i wybór przykładowych wypowiedzi należą wyłącznie do laboratorium.
- memory.mjs oczekuje read, canOpen, opcjonalnej pary forget i onErase. read zwraca {wykaz} z portu wykaz() lub {text} z istniejącego zapytania. Wykaz zawiera notatki, preferencje, sesje i zgodaNaPamiec. Przykład snapshot.json generuje snapshot.mjs z modułu Cloud III, poza procesem rozmowy. Nie jest źródłem danych serwera. Dostępny przycisk usuwa tylko rozmowę przez forget. Widok nie kasuje ustawień, nie wyłącza alarmu ani nie tworzy własnej pamięci. Osobne usuwanie ustawień i notatek pozostaje w poleceniach silnika. close(false) czyści treść i unieważnia odczyt. Przy zmianie użytkownika odmontuj cały widok i skonstruuj port na nowym uprawnionym koncie.
- diagnostics.mjs otrzymuje odpowiedź, stan, pomiar czasu i informację o odtworzeniu. Pokazuje answer.source i evidence.source oddzielnie. Pomiar od przekazania pytania do odebrania tekstu obejmuje transport. To nie czas do pierwszego dźwięku. Koszt tury tylko z answer.cost w USD, łączny z state.spent, konto z rezerwami z state.reserved. Nie wnioskuj o koszcie z różnicy rezerwacji. Bez pomiaru pokazujemy brak danych. Odtwarzacz ma własne oznaczenie i koszt odtworzenia 0 USD. Nie wysyłamy telemetrii.
- STOP woła controller.stop(), przerwanie controller.przerwij(). Unieważnienie zwykłej odpowiedzi nie odrzuca spóźnionego alarmu. Podczas ochrony znikają podpowiedzi i diagnostyka. Wyjaśnienie w serwerze pochodzi z explain i resolve. Osobno wymagane jest potwierdzenie zatrzymania wysiłku przez urządzenie.

## Odtwarzanie

Wymagany czysty checkout 43db1d1b i Node 24. Uruchom w katalogu alive146. Pliki dowodowe trzymaj poza repozytorium.

```sh
node server.mjs /ścieżka/do/checkout
# http://127.0.0.1:8620
python replay.py /ścieżka/do/checkout /katalog/próby/Wieslaw.html
python -m http.server 8624 --bind 127.0.0.1 --directory /katalog/próby
```

Playwright Python, Chromium /usr/bin/chromium, AXE_JS ze ścieżką do axe.min.js, LAB=http://127.0.0.1:8620. W katalogu dowodów wykonaj run.py i stop.py dla wersji HTML oraz kolejno integration.py, acceptance.py i delayed.py na świeżym serwerze. Ostatnia próba celowo pozostawia alarm. Oryginały RC22 wklej tylko do izolowanej kopii badanego checkoutu zgodnie z instrukcją Wicedyrektora. Wyniki http.mjs i test.mjs zapisz jako after.json i race.json. Polecenie node verify-rc22.mjs /katalog/próby sprawdzi wycofania.

## Po publikacji pełnej III

Potwierdzić SHA i wskazany przez Cloud III sposób przekazania soul oraz zakresy uprawnień portu memory. Sprawdzić schemat danych sesji i faktów, przyjęcie kosztów z opisu tury oraz jawny tryb samego słuchania. Dopiero wtedy przełączyć pin serwera i kompilatora HTML. Ponowić RC22 i próby przeglądarkowe. Bez aktywowania zewnętrznego modelu. Fizyczny odbiór obejmuje Windows z 4 GB i M12, wydajność po długiej rozmowie, działanie klawiatury, uśpienie, obrót, czytnik ekranu oraz dostęp do STOP po powrocie.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
