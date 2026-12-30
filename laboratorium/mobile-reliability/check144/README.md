# ONE TEAM · odbiór One 1.4.4

**Werdykt częściowy.** Przyjąć poprawki podstawowych potwierdzeń, szkiców i przejścia PWA w zakresie prób. Wstrzymać pełny odbiór synchronizacji i kompletności importu. Najpilniejszy problem dotyczy możliwego usunięcia cudzego wpisu kalendarza w obrębie konta.

Produkt `wydanie/one-1.4.4` · `e770292384c13fb8a69a72b2d4702ec649bf8480`. Sprawdzono numer przed i po próbach. Odłączone drzewo wydania jest czyste. Badanie Node 24.12.0, Linux, Playwright i Chromium. Konta, czas w testach harmonogramu oraz pośrednik są syntetyczne. Kod aplikacji i testowane procesy są rzeczywiste. Instalacja sprawdziła 42 składniki, 0 błędów. Bez połączeń z rzeczywistymi kontami, bez płatnych API i bez zmian produktu.

## RC XIV → 1.4.4

| Zakres | Ocena | Obserwacja |
|---|---|---|
| HTTP 200, eventsDeleted=0 | PASS | W 1.4.3 wpis pozostawał. Teraz następuje odczyt, druga próba po ID i ponowny odczyt. Przy pojedynczym zerze docelowy wpis znika. |
| Dwa nieskuteczne usunięcia | PASS | Oddzielnie odwołanie, cofnięcie zgody, koniec współpracy. One pokazuje 1 i ostrzeżenie, kalendarz ma 1. Po restarcie i następnej turze po 17 min oba liczniki 0. Cofnięcie zgody daje natychmiast wyłączenie i brak potwierdzenia usunięcia. |
| Obce external_id | PASS | Przy pustym kalendarzu One pokazuje 0 i błąd. W 1.4.3 pokazywało 1. Po restarcie i ponowieniu po 61 min obie strony mają 1. |
| Trzy utraty odpowiedzi po zapisie | PASS | Jeden stały identyfikator pośrednika, 0 duplikatów po restarcie. Po cofnięciu zgody brak nowego eksportu. |
| Zakończenie współpracy | PASS | W zwykłej próbie usunięto plan trenera 4200 m, zachowano samodzielny 6200 m. |
| Dwa biegi po 5 km | FAIL eksportu | Różne external_id, lecz ten sam dzień, T00:00:00, nazwa i opis. Nie da się rozróżnić rano i wieczorem. W zaszyfrowanej kopii lokalnej obie pory są poprawne. |
| Kadencja 174 | FAIL eksportu | W wydarzeniu jest „- Bieg 3km 5:00/km Pace Z3 HR”. Brak 174. |
| FIT bez środkowego LAP | FAIL | RECORD dochodzi do 3000 m. Po usunięciu jednego LAP podgląd zgłasza lukę 420000 ms. Po jawnym potwierdzeniu zapisu API zwraca 200 i dziennik ma 2000 m. Pełny FIT kontrolny zachowuje 3000 m. Nie wyliczano czasu sportowego ani brakujących okrążeń. |

**Granica dowodu.** Wysłanie z One, potwierdzenie lokalnego pośrednika, odczyt opisu przez testowy odbiornik i zaimportowanie wykonania to cztery osobne obserwacje. Odbiornik rozwinął 12 kroków. Kontrolne powroty FIT, GPX, TCX i Intervals obejmowały 2/3 i 3/3 odcinków. Nie są to dane pobrane z fizycznego zegarka. Rzeczywiste Intervals.icu i potwierdzenie zegarka mają status NOT TESTED.

## Nowe reprodukcje dla Klaudiusza I

Obie próby dwukrotnie zakończyły się identycznie. To kontrolowane przypadki kontraktowe. Nie ustalono prawdopodobieństwa kolizji w rzeczywistej usłudze.

1. **P0 do weryfikacji · usunięcie zdarzenia innej aplikacji.** W tym samym kalendarzu dodaj do planu One syntetyczny wpis innego klienta OAuth z takim samym external_id i odrębnym id. Wyłącz zgodę na plan. Oczekiwany pozostający wpis 1002, uzyskano pusty kalendarz i usuniete=true. W one/convergence/plan-zegarka.mjs funkcja usunIPotwierdz po odczycie rozpoznaje wpis tylko po external_id, po czym wysyła usunięcie po id. Przed drugą próbą zweryfikować własność klienta i wcześniej potwierdzone powiązanie z konkretnym zdarzeniem. Gdy własności nie można potwierdzić, nie usuwać po numerze. To problem separacji aplikacji wewnątrz jednego kalendarza. Nie wykazano przejścia między kontami użytkowników.
2. **P1 · dwa zlecenia, jeden numer serwera.** Po 503 dla dwóch treningów zwróć HTTP 200, ich prawidłowe external_id i dni, a obu przypisz id=42. Kalendarz symulatora pozostaje pusty. One pokazuje 2 i brak błędu. Warunek zgodne sprawdza każdą parę osobno. Wymagać unikalnych numerów pośrednika dla całej partii i ponownego odczytu przy niezgodności.
3. **P1 · integralność danych.** Przy rozbieżności FIT pokazać obie wartości przed zapisem i wymagać rozstrzygnięcia rozbieżności. Przy eksporcie wprost pokazać pominięte cele do czasu uzgodnienia zgodnego formatu. Nie przypisywać samodzielnie godziny, czasu ani brakującego kilometra.

## Trwałość i PWA

- [Szkice w głównej aplikacji](log/draft.log) · PASS. Formularz bez sieci przed otwarciem i w trakcie pracy, powrót po zamknięciu, druga osoba, pięć przełączeń na współdzielenie w drugiej karcie, dwa równoczesne formularze i odznaki. Po przywróceniu wartości 7,31 km, 43 min, tempo 5:53, ruch 41:30, powtórzenia i przerwy. Po jawnej korekcie dystansu do 7,5 km tempo 5:44. Oba równoczesne biegi zapisane po jednym razie. Plan siłowy trenera odzyskał 52 pola. Upływ długich okresów symulowano.
- [Plan](log/crash.log) · PASS 3/3. SIGKILL wyłącznie prywatnego Chromium po potwierdzonym zapisie. Po ponownym uruchomieniu offline odszyfrowano 6/6 jednostek z poprawną porą. Błędne hasło nie dało odczytu. Raz zmieniono konto, dwa razy usunięto plan. Po kolejnym starcie brak dostępu do starej kopii. Użyto modułu wydania i lokalnych atrap strony oraz API. To nie jest awaria całego telefonu ani test szkicu w trakcie niezakończonej transakcji.
- [Prywatność](log/rc3-plan.log) · PASS. Brak miejsca, utrata kopii pomocniczej, zmiana konta, cofnięcie zgody w innej karcie i urządzenie współdzielone. W tych próbach nie zaobserwowano naruszenia izolacji kont.
- [PWA](log/pwa.log) · PASS 6/6 przejść na dwóch trwałych profilach Chromium Filip i Kasia. 1.4.2 (19) → 1.4.3 (20) → 1.4.4 (21) → 1.4.3 (22, laboratoryjny manifest rollback). Rzeczywiste wersje Git i wspólny adres lokalny. Po ponownym otwarciu zgodne wersje i wpisy, po każdym etapie jeden aktywny worker i jedna pamięć offline przy pierwszym ponownym otwarciu. Pięć przejść weszło przy ponownym logowaniu. Nie jest to dowód ręcznego potwierdzenia każdej aktualizacji. Nie testowano w tej serii aktywnego mikrofonu ani pomiaru GPS.

## Powtórzenie i logi

- [Testy produktu](log/product.log) · 105/105. [Niezależna seria](log/check.log) · 23/25 asercji. Trzy zielone testy diagnostyczne celowo potwierdzają utratę pory, kadencji i rozbieżność FIT. Dwa czerwone testy wykazały nowe usterki. Nie sumować tych liczb jako skuteczności produktu. [Oddzielne powtórzenie](log/extra.log).
- W pełnym klonie gałęzi QA uruchomić `bash repeat.sh` w tym katalogu. Wymagane Node 24.12.0, npm, Playwright w Node i Python, psutil, Chromium przez BM_CHROMIUM, loopback i wolny port 8191. Skrypt zbiera wykonane osobno kroki. Pozostawia tymczasowy worktree i logi do sprawdzenia. Ostatnie testy powinny zakończyć się kodem 1 na badanym SHA. Wydania bazowe 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7 i 65bf4e3e3309e6ba68e909195a30f262e6966ba7. Narzędzia RC XIV i nagrania z 78f10a9b1174bb8fb49e7f22825a3837f06f1814.
- [Astra Lokalna](LOKALNA.md) · [odsłuch](Odsłuch-PL.html). Gotowe WAV w jednym HTML. Polityka Chromium laboratorium zablokowała wejście file://. Identyczną treść wczytano do strony offline przez Playwright set_content. 4/4 zakończonych odtworzeń na każdej z szerokości 360 i 1280, przerwanie i brak nakładania, 0 żądań sieciowych. Bez sprzętowego odbioru. Pakiet zawiera również zwykłe WAV. Bez instalowania modeli i bez ponawiania benchmarku językowego.

ASTRA CLOUD III — NEVER LOSE A RUN
