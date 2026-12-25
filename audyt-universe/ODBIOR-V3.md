# BiegaMy Universe 3.0 • przekazanie do odbioru

**Wersja rozwojowa. Próby wykonał autor zmian. Niezależny odbiór pozostaje otwarty.**

Poprzednia dostawa jest dostępna na GitHubie na [codex/universe-handover](https://github.com/filipjanczak1989-png/biegamy/tree/codex/universe-handover) pod SHA 1ab1912590f125095b154eb47288950a8379b856. Jej rodzic 5bbeeeaacc1dcd4f0abb451bdc8f100c7d0975fc jest ostatnim checkpointem kodu poprzedniej edycji.

Nowa gałąź rozwojowa codex/universe-3 ma SHA **2c3aab5018cee918d29548093e33dc5bb7bff8ea**. Gałąź codex/universe-3-qa służy wyłącznie do przekazania materiałów odbiorowych. Obie znajdują się w pakiecie przyrostowym. Nowej wersji nie publikowano na GitHubie. Nie utworzono PR, nie scalano, nie wdrażano.

## Lokalne odtworzenie

W kopii repozytorium z dostępem do gałęzi przekazania. Użyj nowych nazw katalogów. Polecenia nie przełączają bieżącej gałęzi. Zachowaj katalog pakietu i sprawdź w nim SHA256SUMS przed importem.

    git fetch origin refs/heads/codex/universe-handover
    git bundle verify /sciezka/Universe3.bundle
    git fetch /sciezka/Universe3.bundle refs/heads/codex/universe-3:refs/remotes/paczka/universe-3 refs/heads/codex/universe-3-qa:refs/remotes/paczka/universe-3-qa
    git worktree add --detach ../universe-odbior 2c3aab5018cee918d29548093e33dc5bb7bff8ea
    cd ../universe-odbior
    node -v
    node one/instaluj.mjs
    node one/przygotuj.mjs
    node one/universe-lab.mjs /sciezka/stadion.json

Otwórz http://127.0.0.1:8191/. Node.js 24.12.0, TZ Europe/Warsaw, Three.js 0.180.0 z lockfile, lokalny Next według one/INSTALACJA.md. W chmurze użyto posiadanych zależności i zweryfikowano 31 sum. Instalator może pobrać przypięte obiekty Git i Three.js. Nie wystawiaj serwera poza komputer. Aplikacja używa wyłącznie syntetycznych kont. Wspólny start laboratoryjny pracuje w pamięci, więc zatrzymanie procesu usuwa jego stan. Trwałość śladu i wznowienia w osobnym pliku SQLite sprawdza v3.test.mjs. Nie kopiuj baz innych wydań.

### Ścieżki odbioru

1. Zawodnik 02 → World → mapa. Wybierz 2,4 km, rower, symulator i czasówkę. Zwiększ kadencję. Od 600 m wskaż następny kierunek. Bez wyboru gra czeka na bramie. Po pełnym sektorze wróć do konta, ponownie wejdź w World, ustaw tę samą trasę, napęd i tryb. Sprawdź ducha, międzyczasy i przycisk wznowienia. Na słabszej maszynie wybierz Potato. Przy pauzie usuń przyczynę i wznów świadomie.
2. Wyzwania → sezon → wpisz wspólny kod zespołu, 3–18 wielkich liter ASCII, cyfr lub łączników. Po zatwierdzeniu pokażą się rekordy klubowe World. Usuń kod, aby wycofać udział. Nie publikuj danych prywatnych w kodzie. XP wynika z aktywnych dni rzeczywistych, po 10 XP dziennie i 50 XP na poziom. To reguła rozwojowa, bez pieniędzy, losowania nagród i zmiany odznak.
3. Miasto Dobra → ulica stadionowa. JSON jest syntetycznym projektem wyeksportowanym przez panel. Zaznacz zgodę na sumy. Oddzielnie wybierz udział w biegu i tablicy. Publiczny odczyt na /wydarzenia/stadion. Przy mniej niż trzech uczestnikach wynik bieżący jest ukryty. Próba publiczna.py używa trzech syntetycznych uczestników oraz kontrolowanego zegara i dostawcy. Nie jest pomiarem realnej zbiórki.
4. W osobnych sesjach tej samej instancji wybierz Studio • trzy role jako instruktora oraz Zawodnik 02 jako uczestnika. Arena → utwórz pokój → przekaż jego kod, zbierz zgody, rozpocznij. Uczestnik wybiera Do World i rozpoczyna po odliczeniu. Panel instruktora pokazuje postęp. Otwórz tryb obserwatora przez Obserwuj. Po ćwiczeniu zamknij pokój. Zrzuty przedstawiają kody wygasłych instancji.
5. Lokalny organizator znajduje się w one/heritage/panel-ulicy.html. Projekt przechodzi walidację po wywołaniu node one/heritage/ulica-cli.mjs :memory: /sciezka/stadion.json --zatwierdz. Dla kontroli wersji zamiast :memory: użyj nowej bazy rejestru wyłącznie na danych testowych. Formularz nie ma uprawnień publikacji. Płatności są wyłączone. Brak danych o potwierdzonych wpłatach nie oznacza zera.

## Chronologia i kontrakty

Szczegóły portów w audyt-universe/V3.md. Checkpointy są kolejnymi commitami, ze wspólną podstawą. Do integracji należy użyć przetestowanego końcowego SHA, bez osobnego scalania etapów.

| Etap | SHA | Dowód i granica |
|---|---|---|
| 1. Atlas | cb6604148fb0afc5457dd661a8563157bc25d098 | 1.png. Sześć stylizowanych środowisk, mapa, profil, światło, pogoda. Wyprawy 0,8–40 km składają się z połączonych sektorów po 800 m. |
| 2. Sport | e91df1231db1a8c9adb604703fbfd63db6c916d8 | 2.png. Partner tempa, duch, odcinki i trening z planu. Wcześniejsze e0876036233dc7bdb10f3f1d7ff2db135a7cdcfd ma błąd ładowania grafiki. |
| 3. Heritage | 454d9ae80ee70b5ee7dc689bce27bc2e156f6047 | 3.png. Sezony, zadania, drużyny i dobrowolny ranking wirtualny. Istniejące medale, historia i grafiki bez zmian. |
| 4. Miasto | 3740af9b4ab4818135bf1f6ac01c86d767437a93 | 4.png. Pierwszy łącznik Genesis, zgody, odłączenie sum i panel. |
| 5. Komentarz | e783db92179915718e3d0e8531c0dd79636d069f | 5.png. Moduł one/czeslaw/lokalne.mjs z 7afa3e8f2e0a81e26233ac44db3687a4228d02be, identyczny obiekt Git c4f5b7ed88d997af9465a76bfe97206603798c08. |
| 6. Arena | 1952b630b60d40185bce5172a2ca242b576bc3b4 | 6.png. Grupa, dwa studia, obserwator i wejście sygnałów. |
| 7. Skalowanie | 7fbd03e34530e92fc5e08ca0fc8463b4dacabc6d | 7.png. Pięć budżetów sceny. Próba 15 minut zaczęła się na kodzie tego etapu przed kolejnymi zmianami. |
| Rozjazdy w ruchu | 7154e249bac631a9e4fe2adffc6870ae3c71158b | kierunek.png i kolejny.png. Zmiana sektora, narastający dystans i czas. |
| Laboratorium | eed0fb52fee7d6ea09bf6fa6c612a0afe7019719 | miasto-udzial.png, arena-trener.png, arena-bieg.png. |
| Domknięcie | 2c3aab5018cee918d29548093e33dc5bb7bff8ea | dzielnice.png, organizator.png, final/. Rekordy 200 m, kontrola profilu CPU i miasta. |

## Regresja i nieudane próby

Końcowy przebieg Node na 2c3aab50 obejmuje **185 zaliczeń, 0 błędów, 0 pominięć**, 50,626 s. Jeden przebieg z lokalnym PostgreSQL 16, bez portu sieciowego. Wcześniejsze próby nie są doliczane. To wybrane zestawy dla Universe, bez ponowienia całej bramki RC3 i mutacji.

    node --test --test-concurrency=1 one/heritage*.test.mjs one/serwer.test.mjs one/akcje.test.mjs one/world/test.mjs one/wyniki-world.test.mjs one/przypiecia.test.mjs one/srodowisko.test.mjs one/terminy.test.mjs one/genesis-most.test.mjs one/genesis-integracja.test.mjs one/ra3-tydzien.test.mjs audyt-universe/*.test.mjs
    node audyt-universe/dlugie.mjs
    python3 audyt-universe/lab.py /istniejacy-katalog-wynikow
    python3 audyt-universe/stanowisko.py run 900 820
    python3 audyt-universe/wyprawa.py run 830 840
    python3 audyt-universe/wyprawa.py run 830 840 rozwidlenie
    python3 audyt-universe/publiczna.py run 420 900
    python3 audyt-universe/obciazenie.py run 640 440

Playwright Python i BM_CHROMIUM ze ścieżką do Chromium. Próby przeglądarkowe uruchamiają własny serwer na losowym porcie pętli zwrotnej. Zrzuty trafiają obok skryptów, poza lab.py. Narzędzie organizator.py z pakietu QA udostępnia tylko formularz na porcie lokalnym.

Zachowano pierwotne błędy. W próbie 2 powtórzono nazwę materiału, co unieruchomiło start. Poprawkę sprawdzono w browser2b.log. Pierwsza próba czasu liczyła zakończony sektor ponownie dokładnie na granicy symulacji. Naprawiono rachunek testu bez zmiany gry. Test przypięć wykazał, że nowego modułu Czesława brakowało na liście kontroli. Dodano go do obowiązkowych sum. Wstępny przebieg pominął PostgreSQL, a końcowy użył izolowanego pg16. Chromium zablokował file:// dla panelu. Próba po HTTP ujawniła pomyłkę w ścieżce asercji JSON, poprawiono ją na okno.celM. CLI przyjęło eksport.

## Granice i przekazanie

- Klaudiusz V otrzymuje punkty integracji w one/world/swiat.mjs, atlas.mjs oraz trasy.mjs. Scena jest wymieniana na granicy sektora, bez bezszwowego strumieniowania otwartego świata. Wioski są opisane punktami trasy. Geometria i pogoda są proceduralne. Wymagany odbiór artystyczny i profilowanie sprzętowe.
- Klaudiusz II może sprawdzić użycie komentarzWorld. Symulator dodaje instrukcje wynikające z aktualnej fazy. Nie ma połączenia z modelem. Po przeładowaniu odtwarzany jest sektor, bez pełnego kursora treningu.
- Astra lokalna i Klaudiusz IV otrzymują port BM_STUDIO.obserwuj oraz protokół arena. Pomiary testowe są syntetyczne. Serwer przyjmuje tylko adres lokalny. Dwa konteksty Chromium korzystają z jednego procesu. Nie uruchomiono nasłuchu LAN, testów na fizycznych stanowiskach ani rzeczywistej sieci między studiami. Nie ma autorytatywnej weryfikacji wyników turniejowych.
- Udział i usunięcie konta zbadano na syntetycznym hoście w pamięci. Przed trwałym użyciem potrzebne są obsługa cyklu danych Genesis, odtwarzanie kopii, trwała retencja zgód oraz niezależna weryfikacja uprawnień. Nie uruchomiono produkcji ani migracji na rzeczywistych danych.
- Nie nawiązano bezpośredniej sesji z pozostałymi agentami. Dokument i paczka są przeznaczone do przekazania. Nie ma ich akceptacji ani niezależnego audytu.

## Dodatkowe dowody

Na końcowym SHA Chromium ukończył syntetyczny sektor 800 m w 86,64 s i odczytał rekord po przeładowaniu. Po wyborze Iten licznik pokazał 817 m. W osobnej próbie wyboru kierunku w ruchu po zmianie sektora było 827 m. Nie przejechano całej wyprawy 40 km w Chromium. Próbę bramy, automatyczny rozjazd, panel i uczestnika Areny dokumentuje katalog final/. W stanowisko.py trzy sztuczne sygnały, bieżni, roweru i Kinect, poruszyły zawodnikiem i po zaniku wywołały pauzę z przyczyną sygnal. Nie używano fizycznych czujników.

Próba miasto.test.mjs wykorzystuje rzeczywiste moduły migracji testowego schematu, Genesis, One i dziennika w pamięci. Zapis 3200 m w One, osobna zgoda, wycofanie i ponowne dołączenie, anonimowa suma 3200 m po usunięciu konta, ponowienie bez przyrostu. Bez przenoszenia sumy na inne konto i bez publicznego pokazywania wyniku pojedynczej osoby.

Osobno wykonano trzy testy autora z gałęzi QA w granice.test.mjs. Dają trzy zaliczenia i nie są doliczone do 185. Weryfikują odrzucenie starej sesji w Arenie, atomowe cofnięcie zapisu po błędzie międzyczasu, zgodę na publikację i wycofanie tablicy. Testy w QA uruchamia się osobno poleceniem node --test audyt-universe/granice.test.mjs. Test organizator.py z gałęzi QA używa lokalnego HTTP i zapisuje syntetyczny stadion.json obok skryptu.

## Wydajność

Próba 15 minut faktycznego Chromium trwała 900.01 s przy 640 × 440 na profilu Potato. Uzyskano 600 m wirtualnego dystansu. W 90 próbkach co 10 sekund mediana wskazań HUD wyniosła **33 FPS**, zakres 12–60 FPS. Nie wykryto pauzy. „Pauza” w logu jest etykietą przycisku w trakcie ruchu. Przy zatrzymaniu zmienia się na „Wznów”. Raportowana sterta JS wyniosła 14.2–24.8 MiB, na końcu 14.7 MiB. To pomiar wyrywkowy, bez pełnego RSS przeglądarki i pamięci GPU. Współbieżnie działały inne próby, więc rozrzutu FPS nie można przypisać wyłącznie grze. Wynik dotyczy renderera programowego SwiftShader. Brak wyniku sprzętowego GPU.

Próby 15, 30, 60 i 120 minut w dlugie.log są przyspieszoną symulacją zegara logiki z krokiem 1/60 s, bez klatek Chromium. Ostatnia objęła 36 sektorów i 28 800 m. Nie ma pomiarów 30, 60 ani 120 minut rzeczywistego renderowania.
