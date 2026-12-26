# Laboratorium Wiesława 2.0

> Stan z dostawy `64568fb8`. Co zmieniło się przy włączeniu do wspólnego wydania: [PO-INTEGRACJI.md](PO-INTEGRACJI.md).

## Astra Cloud I · integracja

- Początkowa wspólna podstawa to codex/one-grand-convergence-ii, 53731dd56ee90b3c89309cd3be11bf143a3f4ece. Zachowany poprzednik 664a333e26c930b268e27c82bfbaa23c6b4c733f pozostaje na codex/astra-wieslaw-intelligence. Pierwszy checkpoint rozwoju 94bd8fe250ae18181a944ff5cc9f24cd38e655db przeszedł bramki, testy i one-izolacja.
- Pracuj w osobnym worktree integracyjnym od właściwego wspólnego wydania. W trakcie odbioru zintegrowano nową wspólną podstawę c83562b4953c72f41a4c3fc658c212d0209b76c9. Dla tej podstawy wybierz patch One. Dla 664a333 wybierz Przyrost, zawierający też zmiany z nowej podstawy. Dla 53731dd wybierz Pelny. Stosuj tylko jeden plik. Dla innego stanu sprawdź git merge-base i obejrzyj różnice przed połączeniem. Nie ma migracji ani nowych uprawnień.
- Polecenia kontroli z katalogu repozytorium po podstawieniu wybranej ścieżki

```sh
git apply --check "$PATCH"
git apply --index "$PATCH"
git diff --cached --check
node --test one/fundament.test.mjs one/czeslaw.test.mjs one/czeslaw-pamiec.test.mjs one/czeslaw-http.test.mjs
node --no-warnings one/fundament/odbior.mjs
node one/odbior-srodowisko.mjs
node --no-warnings --test --test-concurrency=2 'one/*.test.mjs' 'tests/*.test.js' one/world/test.mjs one/next/test.mjs
```

- Przejrzyj szczególnie czeslaw/silnik.mjs, czeslaw-most.mjs, panel.mjs i widok-czeslawa.mjs. Zachowaj zabezpieczenie tozsamosc.laboratorium w serwer.mjs. Przełącznik BM_WIESLAW_WARSZTAT jest prywatny dla launchera. Nie wprowadzaj go do konfiguracji hostingu. Zmiana listy modułów w teście dopuszcza dwa nowe pliki przy zachowaniu kontroli importów. W teście pamięci sprawdzamy też już wcześniej zwracane pole wartosci.
- Wycofanie w gałęzi integracyjnej przez odwrócenie własnego commitu integracyjnego. Nie cofaj cudzych zmian ani danych.

## Astra Lokalna · start i odbiór

1. Rozpakuj Laboratorium-2.0.zip. Użyj Node.js 24.12.0, przeglądarki i lokalnej strefy Europe/Warsaw. W Windows uruchom START.cmd, w macOS lub Linux `node one/odbior-wieslaw/laboratorium.mjs`. Pakiet zawiera lokalne zasoby, nie wymaga kluczy ani pobierania modeli. Otwórz adres 127.0.0.1 wypisany przez terminal.
2. Zegar symuluje środę 23 grudnia 2026. Przy zmianie roli wybierz Zmień konto. Wszystkie osoby są fikcyjne. Persony sportowe różnią się planem i dostępną historią. Nie są gotowymi wielomiesięcznymi programami treningowymi. Trener ma relację i zgodę na plan i treningi dwóch kont. Właścicielka ma grafik demonstracyjny.
3. Zawodnik → Porozmawiaj. Zapytaj o dzisiejszy plan. Oczekuj odpowiednio 1,5 km, 8 km, 5 km, 3 km, 60 min na rowerze albo 45 min siły. Maratończyka zapytaj o ostatni bieg, potem „A poprzednią?”. Sprawdź 7 i 6 km. Otwórz Diagnostykę, potem Styl i humor. Po zmianie preferencji sprawdź podsumowanie i usuń testowy wpis.
4. Zapytaj „Co to jest periodyzacja?”, potem „Rozwiń”. Sprawdź źródła i brak narzędzi sportowca. Każdy numer PMID możesz sprawdzić w PubMed poza aplikacją. Trener → Wiesław → „Jak wygląda mój zespół?”. Właścicielka → Wiesław → „Jakie są najbliższe zajęcia?”.
5. Przy propozycji zamiany dzisiejszego treningu z niedzielą przejrzyj skutek i wybierz odrzucenie. Zatrzymaj próbę przez Ctrl+C. Następny start tworzy nową scenę. Nie korzystaj z danych klientów.

## Klaudiusz II · po powrocie

Zachowaj routerInteligencji. Zacznij od testu fundament.test.mjs i symulacji w fundament/atrapy.mjs. Docelowy adapter powinien dostać minimalny, zweryfikowany zestaw faktów, kody pojęć i dozwolony styl za pośrednictwem bramy, dopiero po osobnej decyzji o modelu. Żadnego uchwytu sesji, uprawnień do narzędzi, surowych pomiarów, zapisów ani samodzielnej eskalacji. Ustal wersję schematu, identyfikatory dowodów dla wielu faktów i niezależną kontrolę każdego twierdzenia. Obecny interfejs bada jeden fakt na raz.

Największa wartość przyszłego modelu to rozpoznanie celu wypowiedzi i odróżnienie planu od wykonania, długie nawiązania, zmiana miary w porównaniach, naturalne dopytanie, parafraza bez zmiany faktów, niuanse stylu i żartów, rozpoznanie pożegnań oraz urozmaicone odmowy. Obliczenia, odczyt stanu zapisu, ocena uprawnień i decyzje ochronne zostają w One. Następny egzamin przygotuj jako niewidoczny dla implementatora zestaw z innym kalendarzem, nierównym celem i planem oraz różnym tempem biegów.
