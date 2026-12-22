# Zero Ghosts • odbiór przez Klaudiusza

One **900aaa1203ea6d49160ae94d61a05d41d18c6ede**, codex/biegamy-one-integration.
Próba łączona z Convergence 49e5fcff864a40f5f4745a5d3f44ba10b9a6a832. Raport Cloud 78097651a32b5bcb0b6844d7df9989cca0e815aa dotyczył One 8e84fd28. To trzy osobne gałęzie.

## Przejęcie przez Convergence

Porównać zmiany One względem 8e84fd28. Zachować własne rozszerzenia serwera, uwierzytelnianie i CSP gospodarza. Przenieść kontrakt z bramka-fit, klub, pomiar-biegu, terminy, kontrolę rozstrzygnijFit w serwerze i obsługę własnego FIT w widoku. W platforma i archiwum porównać bezpośrednio z 49e5fcff. Przyjąć margines keepAliveTimeoutBuffer z serwer.mjs dla wspólnego hosta.

W osobnej kopii integracyjnej po przyjęciu kontraktu One sprawdzić git apply --check one/zero-ghosts-host.patch. Łata wymaga przeglądu i włączenia przez gospodarza. Obejmuje srodowisko, proba-aktualizacji i hosting/gospodarz z 49e5fcff. Sprawdzono git apply i node --check w izolacji. Próba HTTP uruchamia tylko srodowisko. Bez przekazanej decyzji ma być odmowa. Nie nakładać historycznego LATA_ONE. Nie używać laboratoriumFit w hoście Genesis.

* **B6/B7**. Test scenariusz-rc2 odmawia przed dopuszczeniem, także właścicielowi próbującemu dopuścić klub. Po decyzji operatora przyjmuje dwa biegi z powtórzeniem. Po cofnięciu zgody właściciel koryguje własny przyjęty FIT. Po zmianie trenera poprzedni dostaje 403, nowy nie otrzymuje dawnych pomiarów. Cofnięcie dopuszczenia blokuje też ponowienie zatwierdzenia. Właściciel może wycofać wpis. Po restarcie raport wraca do 12 000 m. Dwa testy starego hosta opisujące wcześniejsze blokady są wyłączone jawnie tylko w tej próbie. Wymienić je na nowy kontrakt w RC2.
* **B5**. Przejęto od Klaudiusza obsługę byłych klientów, zwolnienie miejsc, kolejki i sesji oraz odtworzenie salda. Odejście z organizacji zachowuje historię. Próby objęły cofnięty zegar, minione zajęcia i odejście przy wyłączonej usłudze.
* **B13**. Archiwum zachowuje dziesiętny klucz TEXT, seria używa prefiksu oddzielonego ukośnikiem. Dodatnia bezpieczna liczba całkowita, bez zmiany dawnych kluczy. Do 100 sesji One na konto łącznie we wszystkich organizacjach, zmiana roli zastępuje sesję. Genesis ma własny limit.
* **B10**. Po zimnym starcie konto może zniknąć z Genesis przed czyszczeniem. Tylko one_profile zna wtedy dawny numer. Po zapomnij i synchronicznym wyczyscPliki One przed kolejną migawką lub reaktywacją sprawdza, które uśpione profile nadal istnieją w SQLite. Test przed naprawą przywracał 104 obok 105, po naprawie zostaje 105. Zachować kolejność wywołań i jeden proces zapisujący. Test jednostkowy odtwarza zewnętrzny UPDATE. Oddzielne testy Convergence wykonują rzeczywiste czyszczenie na bazach syntetycznych. Nie potwierdzono kompletności usuwania po aktywacji galerii medali (C13) ani bezpieczeństwa odzyskiwania starych kopii z brakującym lub nieaktualnym rejestrem usunięć (B10). Te blokady Cloud pozostają otwarte. Wymagany ponowny test usuwanie.mjs z aktualną mapą i kontrolą świeżości rejestru.

## Powtórzenie odbioru

Windows, Node 24.12.0, czysta gałąź One na powyższym SHA, zależności zgodnie z ONE_FINAL_GATE.md. Pobrać także historię codex/biegamy-convergence-lab i codex/biegamy-cloud-lab. Kolejno

    git rev-parse HEAD
    git status -sb
    node --test --test-concurrency=1 one/zero-ghosts.test.mjs one/bramka-fit.test.mjs one/archiwum.test.mjs one/wizyty.test.mjs
    node one/odbior-portu-fit.mjs --cloud100
    node one/regresja.mjs
    node one/mutacje-ix.mjs

27/27 celowanych. Nakładka tymczasowa 17/17 FIT, wizyty i RC2 oraz 8/8 mapa i czyszczenie z mutacjami. Heritage 1–17 z wymaganym zatwierdzeniem. Pełna regresja One w oddzielnej kopii 5206 zaliczonych, 0 błędów, 1 pominięcie (migracja bonusu gry poza commitem). SQLite w trzech procesach, kontrola 27 składników. Wyników nie sumować.

Pierwsza próba 5a1609ec przekroczyła limit 180 s w mutacjach mapy. Rozdzielono procesy, limit narzędzia 900 s. Na aef87216 próba Cloud dała 62 ECONNRESET i jeden konflikt 409 mimo braku odmów importu. W diagnostyce bez bufora dodatkowego 252 timeouty bezczynnych gniazd. Na 900aaa12 bufor wewnętrzny 15 s, bez zmiany ważności sesji i bez ponawiania operacji. Skrypt Cloud ma zmienioną kolejność sprzątania Windows i raportuje kod błędu transportu. Wszystkie 9 faz po 100 HTTP 200, dodatkowa sesja 200. Czas 29 839 ms, RSS 186 MiB, maksymalne opóźnienie pętli 7374 ms, p95 powiadomień 10 535 ms. Nadal trzeba ograniczyć blokowanie pętli i zmierzyć koszt otwartych połączeń. Nie deklarować braku resetów w każdych warunkach.

Mutacje One w piaskownicy przerwane po 9 oraz po 11 wykrytych zmianach (timeout podprocesu 30 s). Bez podnoszenia statusów macierzy, RC2, sprzętu i Androida.

Powtórka poza piaskownicą na 900aaa12, bez zmian limitu i asercji, wykryła wszystkie 140/140 mutacji. W tym odbiorze nie powtarzano Chrome ani testów fizycznych.
