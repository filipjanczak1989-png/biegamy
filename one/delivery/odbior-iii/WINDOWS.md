# Real Athlete III • odbiór Windows 23.12.2026

Do Klaudiusza i Astry Cloud. Odbiór częściowy. Dwie kwestie pozostają otwarte — historia samodzielnego GPX i trwałość kopii hostingu.

- Kod aplikacji `f93149603160838ddf00e5c086bc0d44db98e6d4`. Centrum II `2897d0d927956933412df328f9ea108068821ccf`. Dołączono tylko materiały odbiorowe i skrypt testów.
- Windows 11, Node 24.12.0, Chrome 159.0.8154.112, dane syntetyczne. Testy lokalne objęły 27 składników bez błędów, restart SQLite przez trzy procesy, 45/45 prób sześciu plików i pięć osobnych przejść Chrome 5/5 bez pominięć. [Wyciąg z logu](windows/zakres.txt) i [dokładne polecenia w skrypcie](windows.mjs). Node zgłaszał ostrzeżenie o eksperymentalnym SQLite. Wynik nie obejmuje pełnej regresji, mutacji ani hostingu.
- [Pełny wcześniejszy przebieg](README.md) pozostaje na poziomie 5522 zaliczonych, 47 niezaliczonych i 5 pominiętych (3 PostgreSQL, migracja gry, rsync). Poniższe grupy dzielą [wszystkie 47 przypadków](BLEDY.md) według pierwszej przeszkody. Dalsze asercje po błędzie pozostają niesprawdzone.

| Grupa | Liczba | Ustalenie i ponowny odbiór |
|---|---:|---|
| Problem Windows | 31 | EPERM na fsync. convergence-duchy 13, convergence-sesje 4, hosting-gospodarz 7, hosting-kopie 7. Osobna próba na nowym pliku w TEMP potwierdziła odmowę dla pliku r i katalogu r, sukces dla pliku r+. Sama zmiana trybu pliku nie zapewnia trwałości zmiany nazwy w katalogu. Zachowano wszystkie zabezpieczenia one/hosting/kopie.mjs. Wymagana kwalifikacja kopii i odtworzeń na docelowym systemie. |
| Wymagana semantyka Linuksa | 2 | convergence-siec:107 wymaga sh, sygnałów grup procesów i /proc. hosting-gospodarz:313 sprawdza /proc/sys/kernel/random/boot_id. Powtórzyć na Linuksie. |
| Środowisko testowe | 14 | 12 błędów sprzątania (3 convergence-migracja i 9 genesis-usuwanie). Wcześniejszy osobny odbiór poprawki testów 234374c34a2b0702e268b54719da7bd76dc205a2 wyniósł 14/14 w obu plikach. Ponadto convergence-siec:68 wymaga sh do uruchomienia atrapy i hosting-gospodarz:464 nie uzyskał uprawnienia symlink. Bez podnoszenia uprawnień użytkownika. |
| Dowiedzione regresje funkcjonalne w tych 47 | 0 | Brak dowodu pogorszenia względem II. Nie oznacza braku błędów produktu. |

## Ręczny przegląd z Centrum II

Widoczny Chrome, ręczny dobór kolejnych kroków według zrzutów, wejście przez przycisk Real Athlete III w istniejącym panelu. Sterowanie kliknięciami, klawiaturą i odczytem przez CDP. Datę i plik podano bezpośrednio kontrolkom. Powtórzenia po restarcie także skryptem. Bez fizycznego kliknięcia skrótu, natywnego okna wyboru pliku i potwierdzenia zapisu do Pobranych. W dwóch sesjach sterownik przestał odpowiadać na polecenia CDP. Zakończono te sesje testowe. Pierwszej próby wysłania przez zawodnika nie potwierdzono. Po restarcie próba wyboru GPX po współrzędnych nie otworzyła formularza. Ponowienie po nazwach kontrolek przeszło. Przyczyna timeoutów pozostaje nieustalona.

1. **RA3-WIN-01 • GPX częściowo.** Zawodnik → Historia → Dodaj bieg GPX bez planu → [proba.gpx](proba.gpx). [Podgląd](windows/gpx.png) pokazał ok. 1001 m i 210 s wraz z postojami, czas ruchu nieznany. Anuluj, wybierz plik ponownie, potwierdź i powtórz. Zamknij okno III i uruchom III z tego samego panelu. [Dziennik trenera](windows/restart.png) pokazuje 1,001 km. Powtórz import i otwórz „Moje wpisy FIT i GPX”. [Ekran po restarcie](windows/after4.png) jednocześnie informuje o duplikacie i o braku wpisów. Powtarzalne także przed restartem. Nie stwierdzono utraty zapisu. W serwer.mjs zapiszGpx wywołuje importy.gpx, natomiast widok.mjs odczytuje rejestrFit, który w pomiar-biegu.mjs łączy partie_fit z plan_biegow. **Klaudiusz** — sprawdzić kontrakt listy własnych importów. **Astra Cloud** — zweryfikować zakres i pusty stan historii. Kryterium ponownego odbioru to odnalezienie samodzielnego wpisu po restarcie bez drugiego naliczenia, fałszywego powiązania z planem i sprzecznego komunikatu.
2. **Wiadomości.** Trener → Zawodnik 01 → Wiadomości → własne pytanie → Wyślij tekst. Przełącz kontekst na zawodnika → Wiadomości → [Oznacz jako przeczytaną](windows/read2.png) → własna odpowiedź. Zamknij okno III, otwórz ponownie i sprawdź rozmowę trenera. [Obie treści i potwierdzenie odczytu pytania przetrwały restart](windows/chat3.png). Sprawdzono zamianę ról tego samego konta testowego. Licznik nad rozmową dotyczy odpowiedzi na oceny, nie stanowi dowodu przeczytania wiadomości.
3. **Generator.** Zawodnik → Generator planu. [Pusty formularz](windows/plan.png) zwraca „Sprawdź dane planu”. Po korekcie danych (10 km, 4 treningi, start 21.03.2027, 5:00/km, 30 km/tydz., brak bólu) [propozycja na 12 tygodni](windows/plan2.png) zaczyna się 28.12.2026 i kończy startem. Przy późniejszej próbie dobierz przyszłą datę za około 12 tygodni. Automat sprawdził zawartość linku JSON. Generator nie zapisuje propozycji do kalendarza.

## Powtórzenie w PowerShell

W katalogu głównym centrum-ii wymagane są Git, Node 24.12.0, Chrome, min. 5 GiB wolnego TEMP i sąsiednia czysta dostawa real-athlete-iii z gałęzią codex/real-athlete-iii, wskazanym SHA i przygotowanymi zależnościami. Zamknij własne okno III. Nie przerywaj cudzych procesów.

```powershell
node one/delivery/odbior-iii/windows.mjs
if ($LASTEXITCODE) { throw 'Odbiór przerwany' }
```

Skrypt zatrzymuje się na pierwszym błędzie. Korzysta z tymczasowego klonu współdzielącego obiekty Git, bez kopiowania baz i profili. Nie jest to test instalacji z internetu. Dla niezależnego przeglądu ręcznego uruchom osobno poniższą komendę. Otwórz wypisany adres lokalny w Chrome i wybierz wyłącznie Real Athlete III. Ostatni argument jest nazwą próby.

```powershell
node --input-type=module -e "import {panel,przygotuj} from './one/delivery/odbior-iii/windows.mjs';const {c}=await panel(await przygotuj());console.log(c.adres)" odbior
```

Moduł rc2.mjs jest kopiowany i porównywany bajtowo, żeby jego względna ścieżka wskazywała na nowy klon. Panel pochodzi z bieżącego Centrum II. Do sprawdzenia restartu zamknij tylko okno III i kliknij ponownie w tym samym panelu. Drugie wykonanie komendy tworzy nową próbę. Na koniec zamknij okna próby i zakończ jej polecenie Ctrl+C. Katalog próbny pozostaje lokalnie. Nie przekazuj baz, profili ani kodów logowania.
