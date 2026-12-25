# BiegaMy Universe • pakiet do niezależnego odbioru

Wyniki poniżej pochodzą od autora zmian. Brak niezależnego werdyktu. Bez wdrożeń. Wyłącznie lokalny serwer 127.0.0.1, syntetyczne konta, próby bez prawdziwych danych i płatności.

## Odtworzenie

Bundle jest przyrostowy. W repozytorium z bazą 30755e3e196acd20b1cb3954a8e95dbf554c2ff0 wykonaj w osobnej kopii poniższe polecenia. Nie pobieraj ani nie zmieniaj main. Testy znajdują się tylko na gałęzi audytowej. Jej rodzic jest checkpointem rozwojowym. Do przyjęcia samego kodu wybierz codex/universe-dev.

    git bundle verify Universe.bundle
    git fetch Universe.bundle 'refs/heads/codex/universe-*:refs/remotes/universe/*'
    git worktree add --detach ../odbior-universe refs/remotes/universe/audit
    cd ../odbior-universe
    git diff --name-only HEAD^ HEAD
    node -v
    node one/instaluj.mjs
    node one/przygotuj.mjs

Node 24.12.0, TZ Europe/Warsaw, Three.js 0.180.0 z lockfile, lokalny Next według one/INSTALACJA.md. Instalator może pobrać przypięte zależności Git oraz npm. W chmurze użyto posiadanych kopii i zweryfikowano 29 sum. Nie kopiuj baz z innych wydań.

    node --input-type=module -e "import {serwer} from './one/serwer.mjs';import {DatabaseSync} from 'node:sqlite';serwer(null,null,undefined,null,undefined,null,new DatabaseSync(':memory:')).listen(8191,'127.0.0.1')"

Otwórz http://127.0.0.1:8191/ i wybierz konto Zawodnik 02. Ten start bez rejestru pokazuje istniejące Miasto Dobra. Osobną próbę wydarzenia z rejestrem wykonuje publiczna.py.

## Checkpointy rozwojowe

Kolejne etapy są osobnymi commitami we wspólnej historii. Rejestr zależy od mechanizmu wydarzeń.

* codex/universe-world 3bc1411fe2bd91a52323ee7c4de27177c3b40de1 przenosi World 2.0 z c00d8326. Sześć stylizowanych środowisk, wspólne 800 m i zasady punktacji, bieg i rower, trening, indywidualna czasówka i 12 obręczy. Duch porównuje ostatnią pełną pętlę tego samego szlaku, trybu, napędu i ustawienia skoków co 5 m. Po zamknięciu modułu znika. Czesław otrzymuje opis dnia bez identyfikatora. Gra nie realizuje planu i nie daje kilometrów ani odznak. Zachowano próg 500 ms, tryb CPU i poziomy grafiki. Brak wyścigu sieciowego.
* codex/universe-heritage 681ca94b51de69fa2c2050286e0f93bc2632851b wykorzystuje istniejące profile, zdjęcia, wpisy, reakcje, znajomych, moderację, blokady, odznaki, wyzwania i pojedynki. Top 10 widocznych rywali na podstawie zakończonych pojedynków z użytkownikiem. Wyniki rywala 3/1/0, wspólne miejsca przy remisach. Plan pokazuje typy, minuty i metry, World pokazuje ukończone pętle w ostatnich 30 próbach. Dotychczasowy kontrakt gry nie rozróżnia w historii roweru i biegu. Nie przyznano nowych uprawnień, nie zmieniono reguł odznak ani importu rzeczywistych dyscyplin. Zachowano oryginalne grafiki i dotychczasowe braki katalogu. Nie przeprowadzono ponownej weryfikacji pełnej zgodności społeczności z BiegaMy.run.
* codex/universe-miasto c8c07ab4f3f913ba36b3510b996bf13c91870acf dodaje opcjonalne wydarzenia i strony /wydarzenia/<id>. Jeden przebieg istniejącego licznika daje podział po limicie dziennym. Trasa etapowa sumuje zatwierdzone aktywności dopuszczone przez reguły akcji. Każdy zapisany uczestnik może ukończyć ją raz. Dla małych grup poniżej trzech uczestników ukryto bieżący wynik lub podział. Próg nie jest gwarancją anonimowości. Budynki co 25% celu pokazują bieżący stan po korektach. Dotychczasowe progi i archiwa pozostają odrębne. Kwoty sponsorów wyliczane w groszach z zaokrągleniem w dół i limitem są deklaracjami.
* codex/universe-dev i codex/universe-organizator 5bbeeeaacc1dcd4f0abb451bdc8f100c7d0975fc dodają lokalny rejestr wersji. Operatorem jest osoba z prawem do zapisu wydzielonej bazy. Nie udostępniaj bazy ani CLI przez HTTP.

## Obsługa wydarzenia

    node one/heritage/ulica-cli.mjs /tmp/ulice-test.sqlite audyt-universe/ulica.json --zatwierdz

Użyj nowej bazy w prywatnym katalogu. Próbka dotyczy 28–31 marca 2026 i wymaga zegara z próby lub dostosowania dat do lokalnego ćwiczenia. Do zmiany zwiększ wersja o jeden. publiczna=false wycofuje stronę. Zamknięcie wymaga publiczna=true, okno.zamknieta=true i zatwierdzonej wartości metryKoncowe. Po zamknięciu tylko przełączanie widoczności. Zapisuj wyłącznie nazwy publiczne. W rejestrze nie ma listy uczestników. Wycofaj publikację całej akcji, gdy jej zamrożony opis przestanie być publiczny.

Do uruchomienia stron host przekazuje rejestrUlic(db,{uczestnicy,odczyt,zegar}).publiczny jako dziewiąty argument serwer z aktywnym Heritage. Funkcja uczestnicy(org,id) zwraca stabilną listę upoważnionych uchwytów z polami publikacja, druzyna i bieg. Odczyt przez portAktywnosci wymaga zakresu akcja. Serwer ustala właściciela. Nie ufaj identyfikatorom z przeglądarki. publiczna.py pokazuje kompletne połączenie z syntetycznym dostawcą. Stałe podłączenie do list zgód organizatora i panel operatora w Genesis pozostają poza tym checkpointem.

## Regresja własna

    node --test --test-concurrency=2 one/heritage*.test.mjs one/serwer.test.mjs one/akcje.test.mjs one/world/test.mjs one/wyniki-world.test.mjs one/przypiecia.test.mjs one/srodowisko.test.mjs one/terminy.test.mjs audyt-universe/universe.test.mjs
    python3 audyt-universe/one.py run 960 720
    python3 audyt-universe/world.py run 390 844
    python3 audyt-universe/world.py run 960 600
    python3 audyt-universe/publiczna.py run 390 844

Wymagany pusty lokalny PostgreSQL (tu 16 przez izolowany pg16), Python z Playwright i BM_CHROMIUM wskazująca wykonywalny Chromium. Skrypty zapisują zrzuty obok testu. W finalnym przebiegu Node 154 zaliczone, 0 błędów, 0 pominiętych, 9,545 s. To wybrane zestawy, bez pełnej bramki RC3 i mutacji. Próby 800 m dotyczą silnika. Chromium sprawdza krótkie odcinki na Low z renderowaniem CPU. Bez kwalifikacji wydajności GPU, pomiarów sprzętowych ani odbioru na fizycznym telefonie.

Zachowano wcześniejsze próby. Pierwszy test World nie miał zależności lokalnego Next. Pierwszy przebieg Heritage pominął PostgreSQL, następnie bwrap nie uzyskał mapowania UID. Test bazy przeszedł w odrębnym uruchomieniu i w końcowej regresji. Dwie próby przejścia przez One przekroczyły limit oczekiwania na selektor roli przycisku konta. Próba według tekstu ekranu przeszła. Zrzut ARIA w one5.log potwierdza nazwę „↗ Zawodnik 02” ze strzałką dodaną przez CSS. Dokładne dopasowanie bez strzałki nie znajduje przycisku. Dostępność wymaga osobnego sprawdzenia. Logi wcześniejszych przebiegów nie zwiększają końcowego wyniku.
