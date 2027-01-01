# A. Czy Filip i Kasia mogą już odłożyć pierwsze BiegaMy?

**Nie.** Dziennik można sprawdzać na osobnym profilu testowym. Pozostawcie oryginalną historię w pierwszej aplikacji. Bieg przypisany do planu może ustanowić niezasłużony rekord. Archiwalna akcja może zachować kilometry wycofane z dziennika. Nie przepisywać liczników na podstawie tego raportu.

One 1.4.7 · sekwencja 24 · **4a26efa24c374c6832dfd71c248f0777e93240ae** · [pochodzenie](provenance.txt) · [panel offline](index.html) · [910 wierszy CSV](matrix.csv) · [metry](metry.csv) · [wyłączenia migracji](migration.csv) · [przeglądarki](chromium.csv) · [próby](proby.csv).

|Decyzja|Stan|Warunek|
|---|---|---|
|One podstawowe|INCOMPLETE|Zaliczone konkretne ścieżki podstawowe. Wyjaśnić F16-PLAN i otwarte obszary opisane niżej.|
|Prywatna próba syntetyczna|PASS w ograniczonym zakresie|Odseparowane dane i start przez poprawnie przypięty profil, ręczny dziennik, zapis i logowanie. [Uruchomienie](evidence/extra/start/runtime3.log), [zapis](evidence/suite/XI/journal.log).|
|Prywatne rzeczywiste używanie jako jedyny dziennik|BLOCK|Brak potwierdzenia na urządzeniach, rozbieżności rekordu, brak bezstratnego przeniesienia. Bez prób na danych rzeczywistych.|
|Pełna migracja|BLOCK|Wycofanie wkładu, wyłączenia H01–30, decyzje o starych danych i zgodach.|
|Synchronizacja|INCOMPLETE|[Lokalne ponowienie](evidence/extra/start/phantom.log) nie zastępuje testu na dwóch urządzeniach.|
|Szerszy odbiór|BLOCK|Zamknąć rozbieżności, brakujące drogi użytkownika i sprzęt. Decyzję wydawniczą podejmuje integrator.|

## Rejestr dla Klaudiusza I

1. **F16-PLAN · P2 · integrator i matematyka sportowa.** W czystym katalogu produktu uruchom Node 24 poleceniem `node --no-warnings /ścieżka/nr12/plan.mjs`. Generator buduje FIT z 5000 m na liczniku i zerem w śladzie. Bez planu wymagane wyjaśnienie i brak rekordu. Poprzez import do planu i zatwierdzenie pojawia się rekord 5 km. [Pierwsza poprawna para](evidence/extra/start/plan4.log), wersje plan-1 do plan-3 i ich logi przechowują wcześniejsze błędy przygotowania. Kryterium zamknięcia to odmowa automatycznego rekordu obiema drogami do rozstrzygnięcia i kontrpróba poprawnego biegu. Badano kontrakt, bez wnioskowania o wszystkich ekranach.
2. **XI-withdraw · blokada migracji · integrator i Heritage.** [Edycja i wycofanie](evidence/suite/XI/edit.log). Początkowe 12 771 m wobec 4257 m to 8514 m nadwyżki z trzech źródeł. [Decyzja i cofnięcie](evidence/suite/XI/undo.log) po wyrównaniu dają 4257 → 12 771 → 4257 m. Po korekcie 5021 m i wycofaniu One ma 0 m, stara akcja 5021 m. Zamknąć przez udokumentowaną decyzję o zamrożeniu lub zgodność zdarzeń i okresów także po ponowieniu. Zmiana daty i usunięcie w transferze hurtowym pozostają nierozstrzygnięte. [Osobna Ulica Fabianka](evidence/suite/XI/ulica.log) ma własne reguły. Niczego tu nie przeliczamy na wpłaty.
3. **XXXII-01 · decyzja Dyrektora.** [Trzy zegarki](evidence/extra/ix/watches.json). Dawne kryterium maksymalnie 10 000 m przy niezależnym zatwierdzeniu zapisów nie jest spełnione. Ustalić wiążący wybór źródła dla akcji. Różnice przy [kolejności](evidence/extra/ix/order.log) wymagają sprawdzenia źródła nawet przy równych sumach. Nie przywracać mechanizmu nagród rzeczowych.
4. **D09 i dojście do funkcji · interfejs.** [Powrót po F5](evidence/suite/X/extra/return7.log) zamknął pusty formularz. Nie dowodzi utraty wpisanej pracy. [Osobna sesja](evidence/suite/X/session.log) bada szkic po utracie dostępu. [Wejście i powrót](evidence/suite/XI/paths.log) 18/19, brak odrębnego potwierdzenia „Wykorzystanie pakietu”. W decyzji XI jest PASS dla całego skryptu, stąd ostrożniejsza kwalifikacja w XII.
5. **Pomoc i J17.** [Samodzielna obsługa bez czatu](evidence/suite/XI/ui.log), [alarmy](evidence/extra/ix/alarms.log), [odczyt po restarcie](alarms-check.json). Historyczny warunek jednego wiersza w klubie pozostaje czerwony przy awarii. Osobno sprawdzono HTTP, 112, stan ochrony i niewydanie planu po restarcie. To nie jest egzamin językowy. Dwie kontrole dostępności starszego czatu pozostały niepełne, bo czat nie jest włączony domyślnie. Nie utożsamiać odpowiedzi HTTP 200 z trwałym zapisem.
6. **KOP-01, RC XXXVIII–XL.** Odmowy przy cofnięciu zgody, relacji i obu zmianach alarmu są w alarms.log. Stare próby [loop](evidence/suite/XI/loop.log) i [month](evidence/extra/start/month.log) oczekiwały utraty późniejszych wpisów. Zachowano wynik. Przy kryterium zachowania wpisów [month147](evidence/extra/start/month147.log) i [pięć odtworzeń bez ponowienia](evidence/extra/start/direct.log) potwierdzają w małej próbie 15 biegów i 115 020 m w każdej rundzie. [RC XL](evidence/extra/start/rc40.txt) to także weryfikacja dostarczonych dowodów, bez przypisywania sobie pełnego obciążenia Wicedyrektora. [30 dni](evidence/extra/start/expiry.log), [granica](evidence/extra/start/boundary.log) i [powtórzona godzina](evidence/suite/XI/clock.log) są oddzielnymi próbami. Reguła wygaśnięcia wymaga decyzji merytorycznej.

## Co zachować z wcześniejszego produktu

Porównanie służy wyborowi kolejności prac. Nie wykonywano importu prywatnej bazy. Pole „dawny ślad” w [30 wyłączeniach](migration.csv) wskazuje pochodzenie w pierwszej aplikacji. Propozycja archiwum nie oznacza, że archiwum już istnieje.

|Pierwsze BiegaMy|One 1.4.7 · dowód lub ograniczenie|Następne wydanie i znaczenie|
|---|---|---|
|Dziennik, czas, dystans i szczegóły treningu|Działa ręczny zapis, F5 i powrót. [Historia](evidence/suite/X/extra/history9.log) czterech profili z lat 2022–2026 po 49 zdarzeń, również oczekujące. W kontrolowanym zestawie bad=0. H22–23 wyłączają historyczne międzyczasy i kadencję.|Migracja. Zachować rozkład i pochodzenie próbek.|
|Plany, korekty i relacje|Wersja 0 odrzucana przy konflikcie, KOP-01 sprawdza cofnięcie. H02–03, H24 nie przenoszą wszystkich dawnych decyzji.|Migracja. Nie odtwarzać dostępu z historycznej relacji.|
|Statystyki, wykresy i rekordy|Kontrola z dziennika działa, F16-PLAN odbiega. Łączna zgodność nie dowodzi zgodnego wyboru źródła.|Prywatne. Sprawdzić wynik z planu przed wykorzystaniem rekordu.|
|Wiadomości, komentarze i społeczność|Próby relacji w chromium.csv, H04–05 i H25 poza przeniesieniem. Nie udowodniono pełnego importu wątków.|Zastąpienie. Odczyt historii po weryfikacji stron rozmowy.|
|Zdjęcia, załączniki, zawody|Nowe zdjęcia w próbie zdjecia. H07 oraz H26–27 pozostają poza transferem.|Migracja. Sprawdzić prawa i osobno dostępność treści.|
|Mapa i urządzenia|H21 poza transferem. Osobna mapa laboratoryjna nie należy do odbioru. Native Run ma zgodność plików. Fizyczne GPS, bieżnia, stadion, trenażer i rower nieodebrane.|Rozwój i odbiór urządzeń. Bez wymyślania śladów.|
|Odznaki i gablota|[Los medalu](evidence/suite/XI/los-medalu.log), próba innego konta w node.log. Decyzja o pozostawieniu odznaki nie rozstrzyga salda akcji.|Migracja. Zachować oryginalne ID, daty i prywatność.|
|Akcje i deklaracje|Niezależna Ulica, problem wycofania w starej akcji. H14 i H29 wyłączone.|Migracja. Zachować historyczne rozliczenie oddzielnie od deklaracji.|
|Żywienie i przepisy|[N02](evidence/suite/X/food9.log) lokalna nazwa nie zastępuje dawnego wyszukiwania po EAN. H11–12, H15, H17–18.|Zastąpienie. Zdecydować o przeniesieniu i weryfikacji źródeł.|
|Sprzęt|[Próby przebiegu](evidence/suite/XI/sprzet.log) i [historia obuwia](evidence/suite/X/extra/journey7.log).|Prywatne. Sprawdzić sprzęt konkretnego użytkownika oddzielnie.|
|Zdrowie, zgody, notatki|Własne zgłoszenie bez rozmowy. H01, H06, H08–10, H13 nieprzenoszone. XIV-10 pozostaje otwarte.|Migracja. Każda kategoria wymaga osobnej podstawy dostępu.|
|Ustawienia i powiadomienia|S13 wyłączony push mimo pozytywnego testu technicznego. H16 i H28 wyłączają dawne preferencje.|Zastąpienie. Nie uruchamiać wysyłki automatycznie.|
|Eksport i archiwum|Próba dziennika obejmuje CSV. Przebadany rollback wersji nie potwierdza pełnego eksportu konta.|Migracja. Zweryfikować odczyt archiwum na pustym profilu.|
|Radio i wyniki dawnej gry|H19, H20 i H30 poza transferem.|Odłożyć. Bez automatycznego przywracania gry.|

## Instalacja i granice powrotu

Node 24.12.0, Linux, PostgreSQL 17, Chromium, Caddy, Python i Playwright. [Pierwsza instalacja](evidence/extra/start/install1.log) wymagała zapisywalnego cache npm. [Ponowienie](evidence/extra/start/install2.log). Weryfikacja 42 składników i 10 skrótów Native Run nie jest odbiorem Windows ani APK. Odświeżyć referencję rejestru dla Centrum przed startem i sprawdzić sekcję kandydata. Stary lokalny ref wskazywał starsze wydanie. Samo director.mjs [nie zapewnia /alpha/release](evidence/extra/start/runtime2.log). W próbie boot.py przekazano opis kandydata BM_ONE_ALPHA w izolowanym katalogu i sprawdzono dwa starty, odmowę innego SHA oraz odmowę jako domyślne wydanie.

[Zmiany wersji](evidence/extra/start/upgrade.log) 1.4.5 → 1.4.6 → 1.4.7 → 1.4.6 z osobną sekwencją 25 obejmują dwa profile laboratoryjne. [Starsze przejścia](evidence/suite/X/transition.log) dotyczą wybranego wpisu. Przy pierwszym [teście w miejscu](evidence/suite/X/inplace.log) 503 we wspólnym katalogu świadka. Kontrola [z oddzielnym TMPDIR](evidence/extra/start/clean145.log), [1.4.6](evidence/extra/start/clean146.log) i [powrót](evidence/extra/start/rollback.log) osobno. Nigdy nie kasować świadka w działającej instalacji. W laboratorium używać świeżego katalogu dla całego cyklu, poprzedniej kopii do powrotu i odrębnego magazynu. Sprawdzić odmowę cofniętych uprawnień przed dalszą pracą.

## Powtarzalność

Narzędzia są na osobnej gałęzi. W czystym worktree produktu ze wskazanym SHA ustaw D na bezwzględną ścieżkę .github/doctor gałęzi audytu. Polecenie `bash "$D/nr12/verify-lab.sh"` sprawdza dostawę i panel lokalnie. Oryginalny pełny odbiór prowadzono na danych syntetycznych przez `python3 -B "$D/nr11/after.py" "$(git rev-parse HEAD)" /tmp/nowy-wynik` oraz niezależnie w drugiej kopii `BM_FILM=0 node one/convergence/proby.mjs`. Osobne powtórki przez nr9/run.py after, plan.mjs, phantom.py i rollback.mjs. Nie łączyć wyników arytmetycznie.

NR X zatrzymał własną agregację po dwóch werdyktach S13. [odzysk.py](odzysk.py) działa na kopii po zakończeniu testów, zapisuje obie oceny i zachowuje FAIL. Pierwszy zagnieżdżony IX miał problem z siecią przy instalacji. Druga kopia IX jest w evidence/extra/ix. [Surowe skróty](evidence/raw.json) przed usunięciem informacji środowiskowych, [manifest publikacji](seal.json) po nim. Skrypty pack, assemble, more i panel to budowa tego konkretnego raportu z dwóch drzew logów, nie uniwersalny egzamin dowolnej wersji. verify.py testuje integralność na osobnych kopiach. Nie dowodzi prawdziwości dowolnej asercji.

## Bilans zamkniętego AFTER

[Przed](evidence/extra/start/before), [po](evidence/extra/start/after) i [zdalna referencja](evidence/extra/start/final.log) zgodne. Dwie kopie produktu pozostały czyste. Nie używano prywatnych danych ani banków Janusza. Zmiany językowe i laboratorium Replay są na osobnych gałęziach i nie zmieniają tego bilansu.

- [Macierz](stats.json) ma 910 pozycji. 473 PASS, 36 FAIL, 19 BLOCK, 13 INCOMPLETE, 361 NOT TESTED, 8 NOT APPLICABLE. Kolumny NR XI, a dla pierwotnych 675 także archiwum NR X, są zachowane bez nadpisywania. Filtr wpływu to sugestia oparta na opisie. Status dotyczy wskazanego zakresu, np. testu portu. Odrębne kolumny opisują wykonanie czynności, zapis, ponowne otwarcie i sprzęt. Te same incydenty mogą występować w kilku wierszach.
- [Node](evidence/suite/X/node.log) 2200 zaliczonych, 1 porażka, 2 pominięcia na 2203 w 839,64 s. Pominięto reguły Cloud III i przypadek Windows. Caddy nie mógł zapisać [katalogu użytkownika](evidence/extra/start/cause.txt). Przy zapisywalnych HOME i XDG_DATA_HOME [oddzielny plik](evidence/extra/start/caddy3.log) 9/9. [Inna grupa](evidence/suite/X/sub.log) 407/407.
- [Chromium](evidence/extra/chromium.log) **70/83** w pierwszym przebiegu, w tym 18 kroków jednej historii do restartu i osobne przejście tygodnia. 8 błędów startu przeglądarki, 4 przerwane połączenia z Target.getTargets po limicie i jedno ECONNRESET. Żaden wynik nie wskazał nieoczekiwanego hosta aplikacji. Ruch własny przeglądarki jest widoczny w logach. [Pierwsza kontrpróba](evidence/extra/contrast.log), [druga](evidence/extra/contrast2.log), [trzecia](evidence/extra/contrast3.log) dały osobno 1/1, 7/7 i 5/5. W odizolowanym kontenerze użyto Chromium z wyłączoną wewnętrzną piaskownicą, programowym SwiftShader i innym użyciem pamięci współdzielonej. Nie zaleca się tych ustawień użytkownikom. Bez zmiany limitów i bez zastępowania pierwszej serii. Odrębna [próba kalendarza](evidence/extra/start/calendar-opt.log) wymagała włączenia opcjonalnego Wiesława.
- [29 bramek XI](evidence/suite/XI/decision.json) miało 24 PASS, 2 FAIL starego oczekiwania, 1 BLOCK, 2 INCOMPLETE. W XII obniżono ocenę ścieżek z uwagi na brak potwierdzenia jednej. [Weryfikacja alarmów po restarcie](alarms-check.json) 5/5 według ujawnionego kryterium ochrony i numeru, bez usuwania starych blokad.
- [Mutacje](mutacje.json) 8/8 wykrytych, 0 alarmów w 8 odpowiadających kopiach bez uszkodzenia. Panel przetestowano przy 360 i 1280 px. Odcisk oczekiwania wykrywa zmianę treści względem zamrożonej macierzy. Błędne założenie występujące już w źródle wymaga porównania z właściwą polityką, jak w RC XL.

**Rekomendacja dla integratora.** Najpierw porównać obie ścieżki F16-PLAN i zatwierdzić regułę wkładu po wycofaniu. Oddzielić zasady akcji od kwalifikacji rekordu. Przy kolejnym kandydacie powtórzyć na jednym SHA w niezależnych katalogach. Pełnej zielonej regresji i zgodności migracji nie potwierdzono.

🔵 ASTRA CLOUD I — PRODUCT PARITY, MAPS, REPLAY & RELEASE DOCTOR

## Pakiet do przekazania

[CI pierwszej publikacji](https://github.com/filipjanczak1989-png/biegamy/actions/runs/53126658036) na f2b02a820b281467570ab78d3f1ffd969bb95c5b. [Sześć błędów](ci-pierwszy.txt) obejmowało skanowanie nazw usuniętych funkcji i odnośników w zamrożonym archiwum XI oraz zestawieniu XII, a także CRLF w dziewięciu CSV. Bez zmian w testach i poprzednim archiwum. Ten pakiet na bazie nominacji zawiera tylko dane referencyjne XI potrzebne do weryfikacji, CSV z LF i skompresowany statyczny evidence/suite/pakiet.zip zawierający oryginalny pakiet.json. Do ponownego wykonania pełnej baterii potrzebna jest osobna kopia narzędzi XI z provenance.txt. Wydanie aplikacji wciąż wskazuje 4a26efa2.

🔵 ASTRA CLOUD I — PRODUCT PARITY, MAPS, REPLAY & RELEASE DOCTOR
