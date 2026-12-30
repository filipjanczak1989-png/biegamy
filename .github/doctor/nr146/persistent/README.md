# NEVER REGRESS III · trwałe kontrole po RC XXII

[Macierz 332 CSV](macierz.csv) · [HTML offline](index.html) · [Wyniki rozszerzenia](gates.json) · [Testy narzędzia](check.txt) · [Macierz 322](../xix/README.md)

**BEFORE 1.4.5 · 9ed3b0cbcf952614b4c6026b0c611b89d56666ab · BLOCK.** Uzupełnienie zachowuje wszystkie wyniki z 322 pozycji. Zmienione względne ścieżki wskazują te same pliki. 38 PASS, 20 BLOCK, 2 INCOMPLETE i 272 NOT TESTED opisują wiersze z wielu dowodów. Przypadki szczegółowe i ich grupy nakładają się. Nie sumować scenariuszy. Pierwotne 32 bramki i pierwsza powtórka Wicedyrektora pozostają zamrożone.

## Produkt · nowe badanie

[Zapis](cold.txt) i [tester](../cold.mjs). Trzy oddzielne procesy Node 24.12.0 na tych samych syntetycznych plikach SQLite, logowanie od nowa i HTTP na pętli lokalnej. Uruchomienie z czystego katalogu głównego produktu przez node --no-warnings "$D/nr146/cold.mjs" "$(git rev-parse HEAD)". D oznacza bezwzględną ścieżkę .github/doctor. Kod 1 w odtworzeniu wynika z asercji listy.

- **COLD-LIST P1 BLOCK, K1**. Trener pobiera stronę 1 zespołu 50 osób. Ostatni zawodnik zgłasza silny ból. Proces kończy się. Po zalogowaniu w kolejnym procesie trener kontynuuje z dotychczasowym układem. 50 wierszy i 49 różnych osób, pominięto runner57. Utrata pamięci kolejności bez upływu 900 s. Do zamknięcia wymagany komplet tożsamości albo oddzielnie zweryfikowany jawny powrót na początek po unieważnieniu układu.
- **COLD-PAIN PASS**. Po restarcie i odczycie od początku runner57 jest pierwszy z sygnałem bólu. To dowód zachowania zgłoszenia.
- **COLD-SCOPE PASS**. Po wycofaniu wyłącznie zgody na ból stara sesja otrzymuje 401. Po ponownym logowaniu brak sygnału, kolejny restart i przegląd ze starym oraz nowym układem pokazują komplet bez sygnału i bez znacznika opisu. [Pierwsza](setup1.log) i [druga](setup2.log) próba przygotowawcza zatrzymały się na 401. Dodano asercję 401 i ponowne logowanie. Logi mają przycięte końcowe spacje.

## Produkt · bramki z istniejących dowodów

[RC XIX](https://github.com/filipjanczak1989-png/biegamy/tree/44d447bdda93343768cb38cae52966bdd995e560/laboratorium/wicedyrektor/rc19). Bez ponownego egzaminu. [Dane](../xix/first/) i [decyzje](gates.json).

- TTL-900 i EVICT-8 BLOCK. Osobno pełny zestaw identyfikatorów przed i po 900 s oraz po 7, 8 i 9 wyszukiwaniach innej sesji.
- LATE-5 i LATE-12 BLOCK. Dla każdej odległości poprawna suma w dzienniku właściciela, raporcie trenera i zespole oraz obecność w filtrze zarówno przy wpisie od razu, jak i dwa dni później. Ostatni warunek nie zachodzi. Nowa ścieżka filtrowania wymaga uzgodnionego testu.
- HISTORY-35 PASS. Siedem wariantów po pięć etapów i trzy zgodne odczyty, w tym korekta 8051 m, odrzucenie starej wersji, restart i wycofanie. To próba warsztatu, wcześniejsze blokady księgi Dla Fabianka pozostają odrębne.
- CONSENT-403 PASS. Po ponownym cofnięciu oba warianty dają 403 i 0 m w zespole. Zakres wsteczny RC15-04 pozostaje INCOMPLETE, bo przy identycznej dacie aktywności jest 0 lub 8134 m zależnie od daty wpisu. Potrzebna decyzja o granicy. Nadal obowiązują bramki alarmu i pamięci po usunięciu rozmowy, restarcie i spóźnionym zapisie.

## Demonstrator · osobne dowody

[RC XXI](https://github.com/filipjanczak1989-png/biegamy/tree/50cb0f31e043d505868a6431ee77b0e4716128e5/laboratorium/wicedyrektor/rc21) i [RC XXII](https://github.com/filipjanczak1989-png/biegamy/tree/ced69355662e1ccd8e4a5c2ca33033fd6ef6773e/laboratorium/wicedyrektor/rc22) badały ONE BUTTON II 37a9e98184e3e5138235915afaaab0a5eeb0c188. Odczytano opublikowane ślady bez uruchamiania modeli ani testów osobowości. [Rezerwacje i pamięć](../xix/rc21.json) oraz [fazy anulowania](lab22.json).

**XXII-01 P1 BLOCK w laboratorium**. Po revoke, forget, stop i interrupt przed końcem drugiego odczytu stara tura trafia do atrapy, odpowiedź wraca, a nazwa roweru pojawia się w następnej turze. Osobny alarm i spóźniona odpowiedź modelu mają inne wyniki. Brak dowodu połączenia z dostawcą. XXII-02 uzupełnia LAB21-PRIV i LAB21-CTX. Po restarcie potwierdzić użyteczność zapisanej notatki odrębnie od listy, zgodę na przekazanie i niezależność pozostałych faktów po korekcie.

**XXII-01 na One 1.4.5 NOT TESTED**. [Skan](scope.json) pominął sondy koordynacyjne, które korzystają z innej kopii. W 1.4.6 Doctor szuka śladów czytnika i importu w kodzie One. Brak wykrycia nie stanowi dowodu nieobecności, zwłaszcza po zmianie nazw. Integrator potwierdza zakres. Przy oznakach bez znanego portu INCOMPLETE. Przy zgodnym imporcie lab.mjs, server.mjs i one-button/serwer.mjs adapter uruchamia przypięty http.mjs z RC XXII w tymczasowej strukturze z lokalnym adapterem testowym. Wymaga zera wywołań starej tury, braku jej odpowiedzi i treści w kolejnej turze dla każdej akcji. Nieznana odpowiedź wymaga oceny. To kontrola adaptera, bez werdyktu dla pełnego UI. Osobno sprawdzić priorytet alarmu, w tym spóźnioną informację o zagrożeniu.

## AFTER

[Procedura główna](../README.md). W repozytorium produktu i narzędzi pobrać referencje zgodnie z instrukcją, pozostawić oddzielne czyste kopie. Centralny rejestr 422f8df87290f3bdb258cf93d67a8966fa6dc8e3 wskazywał 1.4.5. Dopiero po nominacji uruchomić run.py after na jej pełnym SHA. Zachować pierwszy katalog, status globalny, checks, conditional, scope.json i logi. Przy braku portu XXII-01 pozostaje NOT TESTED poza bramkami obowiązkowymi. Przy aktywacji wchodzi do werdyktu. Nigdy nie dopisywać wyniku z demonstratora do produktu.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
