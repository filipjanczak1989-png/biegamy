# Serwer One krok po kroku

Instrukcja dla Filipa. Kolejność od zgody do pierwszych zaproszeń: `BETA.md`. Instalator robi prawie wszystko sam, Ty odpowiadasz na kilka pytań. **Nic nie zostało kupione ani uruchomione.** Zaczynamy od środowiska testowego bez prawdziwych osób. Beta czeka na Twoją osobną zgodę i osobny commit.

## Jaki serwer

Najmniejszy sensowny wystarczy, także dla 100 osób.

| Osób naraz | Zwykły ruch | Wszyscy w tej samej sekundzie | Procesor | Pamięć One | Bazy | Kopia zatrzymuje One na | Wystarcza |
|---|---|---|---|---|---|---|---|
| 20 | 54 ms | 0,9 s | 5 % jednego rdzenia | 0,4 GB | 7 MB | 0,1 s | 1 rdzeń, 2 GB |
| 50 | 52 ms | 1,9 s | 11 % | 0,4 GB | 16 MB | 0,2 s | 1 rdzeń, 2 GB |
| 100 | 54 ms | 3,9 s | 18 % | do 1 GB, działa też przy 0,55 GB | 31 MB | 0,4 s | 2 rdzenie, 4 GB |

Pomiar: `node one/hosting/pomiar.mjs`, prawdziwy serwer One, 2 rdzenie 2,3 GHz, każda osoba z historią 300 biegów z zegarka. „Zwykły ruch" to czas, w którym mieści się 95 % odpowiedzi, gdy każdy co kilka sekund otwiera inny ekran. „Wszyscy w tej samej sekundzie" to najcięższy ekran, czyli dziennik sportowy. „Naraz" znaczy z otwartym One w tej samej minucie. Sto zaproszonych osób prawie nigdy nie będzie naraz. Zdjęcia nie były mierzone: każde zajmuje do 1 MB w bazach i w każdej kopii.

Skąd zalecenie 4 GB, skoro One potrzebuje mniej: na jednym serwerze stoją dwa środowiska, a podczas aktualizacji przez chwilę działa trzecie, próbne. Więcej rdzeni nic nie da, bo One to jeden proces. Gdy zabraknie miejsca albo pamięci, dostawca powiększa serwer bez przenoszenia danych.

| | Najmniej | Zalecane |
|---|---|---|
| Rdzenie | 1 | 2 |
| Pamięć | 2 GB (instalator nie ruszy na mniejszym) | 4 GB |
| Dysk | 20 GB | 40 GB NVMe |
| System | Debian 12, Debian 13 albo Ubuntu 24.04 | Debian 13 |
| Miejsce | Unia Europejska | Polska albo Niemcy |

Ceny z 22.12.2026 są w `HOSTING.md`: od około 20 zł brutto miesięcznie.

## Zanim zaczniesz

1. **Serwer** z powyższej tabeli. W panelu dostawcy wybierz logowanie kluczem SSH. Automatyczną kopię całego serwera wyłącz albo ustaw najwyżej na dobę: leży poza naszym czyszczeniem po usunięciu konta.
2. **Druga lokalizacja** na zaszyfrowane kopie, u innego dostawcy: konto z dostępem przez SSH i rsync w wersji 3.2.3 lub nowszej. Kilka gigabajtów wystarczy na długo. Migawki tak samo: wyłączone albo najwyżej doba.
3. **Świadek usunięć**: adres `https`, który przyjmuje krótką wiadomość i pokazuje ją Tobie. Najprościej prywatny temat w aplikacji ntfy z długą, losową nazwą. Przychodzi tam linijka w rodzaju `17:4f0c…` po każdym usunięciu konta i raz na dobę na znak życia. Nie zawiera danych osób. Liczy się ostatnia.
4. **Subdomena**: rekord A `test.one.biegamy.run` z adresem IP serwera. Strona biegamy.run zostaje tam, gdzie jest.
5. **Plik logowania** z pustego projektu testowego Supabase (`one/supabase-test/SUPABASE-TEST.md`).
6. Menedżer haseł na zestaw awaryjny.

## Instalacja

Zaloguj się na serwer (`ssh root@ADRES`) i wpisz, podstawiając numer wydania podany w raporcie:

```bash
SHA=<40 znaków numeru wydania>
curl -fsSL "https://raw.githubusercontent.com/filipjanczak1989-png/biegamy/$SHA/one/hosting/vps/instaluj.sh" -o instaluj.sh
bash instaluj.sh --srodowisko test --domena test.one.biegamy.run --email TWÓJ@EMAIL --wydanie "$SHA" --logowanie logowanie-test.json
```

Instalator sprawdza system, włącza zaporę (tylko SSH, HTTP, HTTPS) i automatyczne poprawki bezpieczeństwa, zakłada osobne konto usługi, pobiera kod jednego wydania i Node z podpisem wydawcy, ustawia HTTPS. Można go uruchomić ponownie: danych, kluczy ani ustawień nie rusza.

One jeszcze nie wystartuje. Czeka na drugą lokalizację:

```bash
biegamy-one druga-lokalizacja test
```

Program zapyta o adresy z punktów 2 i 3, pokaże klucz do dodania na koncie w drugiej lokalizacji i **jeden raz** wypisze klucz prywatny kopii. Zapisz go w menedżerze haseł. Na serwerze go nie ma, a bez niego kopii nie otworzy nikt.

```bash
biegamy-one zestaw test                 # drugi wpis do menedżera haseł
biegamy-one zapros test                 # link dla Ciebie
```

Otwórz link, zaloguj się i utwórz profil. Numer konta zobaczysz na ekranie Konto (zaczyna się od `k`).

```bash
biegamy-one operator test <numer konta> # jesteś operatorem platformy
biegamy-one proba-odtworzenia test      # czy kopia spoza serwera naprawdę działa
biegamy-one gotowosc test               # czego jeszcze brakuje i co z tym zrobić
```

Na koniec w dowolnej usłudze sprawdzającej strony ustaw co minutę adres `https://test.one.biegamy.run/zdrowie`, z powiadomieniem, gdy odpowiedź jest inna niż 200.

## Sprawdzenie na telefonie

Raz na Androidzie, raz na iPhonie, na serwerze testowym:

1. Otwórz link z zaproszenia, zaloguj się i zaznacz „Zapamiętaj mnie na tym urządzeniu".
2. Dodaj One do ekranu głównego. Android: menu przeglądarki, „Zainstaluj aplikację". iPhone: w Safari „Udostępnij", „Do ekranu początkowego".
3. Zamknij aplikację i otwórz ją z ikony. Ma wejść bez hasła.
4. „Moje konto", zakładka Zegarek: połącz zegarek i sprawdź, czy trening trafia do dziennika.
5. W tej samej zakładce włącz plan na zegarek. Trener zadaje bieg na jutro: ma pojawić się na prawdziwym zegarku po synchronizacji. Potem trener zmienia dystans i odwołuje trening, a zegarek ma pokazać najpierw zmianę, a potem brak treningu. Na końcu wyłącz plan i sprawdź, że własne treningi z kalendarza zegarka zostały.
6. Historia: wczytaj jeden prawdziwy plik FIT.
7. Dodaj zdjęcie do wpisu i jedno w rozmowie z drugą osobą.
8. „Moje konto", zakładka Zgody: cofnij zgodę trenerowi i sprawdź na jego telefonie, że dane zniknęły.

## Na co dzień

| Chcę | Polecenie |
|---|---|
| sprawdzić, czy wszystko działa | `biegamy-one stan` |
| zobaczyć, czego brakuje przed zaproszeniem ludzi | `biegamy-one gotowosc beta` |
| zaprosić pięciu testerów | `biegamy-one zapros beta 5` |
| zobaczyć, ile miejsc zostało | `biegamy-one zaproszenia beta` |
| cofnąć link, który poszedł nie tam, gdzie miał | `biegamy-one cofnij-zaproszenie beta <kod>` |
| zaktualizować One | `biegamy-one wydaj beta <numer wydania>` |
| wrócić do poprzedniego wydania | `biegamy-one cofnij beta`. Poprzednie wydanie najpierw wstaje na kopii obecnych danych. Gdy ich nie otworzy, powrót oddaje dane z chwili aktualizacji. Polecenie najpierw o tym mówi i czeka, aż dopiszesz `z-danymi` |
| zobaczyć organizacje i ich numery | `biegamy-one organizacje beta` |
| pozwolić organizacji zatwierdzać biegi z pliku FIT | `biegamy-one dopusc-fit test <organizacja>`, cofnięcie: `cofnij-fit`. W Becie dopiero po Twojej osobnej decyzji (`one/convergence/KANDYDAT-BETA.md`) |
| odciąć konto bez usuwania danych, na przykład po zgubieniu telefonu | `biegamy-one zawies beta <numer konta>`, potem `przywroc` |
| wyznaczyć drugiego operatora | `biegamy-one operator beta <numer konta> kolejny` |
| usunąć konto na pisemny wniosek | `biegamy-one usun beta <numer konta>` |
| cofnąć zgodę na dane o zdrowiu na pisemny wniosek | `biegamy-one cofnij-zgode beta <numer konta> <tetno, odczucia albo zywienie>` |
| usunąć profil kogoś, kto skasował już konto w BiegaMy.run | `biegamy-one usun beta <jego identyfikator z BiegaMy.run>` |
| zobaczyć, co się dzieje | `biegamy-one logi beta` |
| przekazać błędy serwera komuś, kto naprawia | `biegamy-one diagnostyka beta`. Powstaje jeden plik bez danych osób (`one/hosting/DIAGNOSTYKA.md`) |
| podłączyć zegarki | `biegamy-one zegarek beta` |
| przejść ze starego BiegaMy.run | `biegamy-one przejscie` i `biegamy-one strona`, po kolei według `one/hosting/przejscie/DZIEN-PRZEJSCIA.md` |

Plików bazy na działającym serwerze nie otwieraj innym programem. One czeka wtedy z zapisem i staje dla wszystkich. Do obejrzenia danych służy kopia.

Aktualizacja najpierw uruchamia nowe wydanie na kopii danych. Gdy tam nie wstanie, polecenie wypisuje powód, a działające One nie jest nawet zatrzymywane. Gdy zawiedzie później, wraca poprzednie. Samo.

## Ustawienia wpisywane ręcznie

Trzy ustawienia w `/etc/biegamy-one/<środowisko>/konfiguracja.json`. Po zmianie: `systemctl restart biegamy-one@<środowisko>`. Zostają przy zmianie logowania i zegarków.

| Ustawienie | Co robi |
|---|---|
| `"offline": false` | wyłącza stronę bez internetu i sprząta telefony, które ją mają (`one/convergence/PWA.md`) |
| `"strona": {"tresc": "/etc/biegamy-one/beta/tresci", "indeksuj": true}` | teksty stron publicznych z katalogu poza wydaniem, więc zmiana tekstu nie wymaga aktualizacji (`one/tresci/TRESCI.md`). `indeksuj` wpuszcza wyszukiwarki i działa tylko w Becie. Bez tego ustawienia strony mają teksty z wydania i są zamknięte dla wyszukiwarek |
| `"wylaczone": ["world"]` | wyłącza moduł niezależny, a reszta One działa dalej (`one/convergence/MODULY.md`). Nieznana nazwa zatrzymuje start, żeby literówka nie zostawiła modułu włączonego |

## Gdy coś się stanie

- **One nie odpowiada.** Po trzech minutach ciszy serwer uruchamia je ponownie. `biegamy-one stan` powie, na co czeka.
- **„Druga lokalizacja nie odpowiada."** One nie otworzy danych, dopóki nie sprawdzi, czy nikt nie usunął konta. Pracujące One działa dalej jeszcze trzy godziny. Sprawdź konto u drugiego dostawcy.
- **„Dane są cofnięte."** Serwer wrócił do starego obrazu. Użyj `biegamy-one odtworz beta`.
- **Serwer przepadł.** Kup nowy, uruchom instalator z opcją `--klucz-kopii` (plik z zestawu awaryjnego), potem `biegamy-one odtworz beta`. Potrzebne są: zestaw awaryjny, klucz prywatny kopii i ostatnia linijka od świadka. Stracisz najwyżej ostatnie 7 godzin zapisów.
- **Świadek przepadł.** Kopię da się odtworzyć tylko do kwarantanny. Otworzy ją dopiero świadoma, podpisana decyzja.

Raz na kwartał: `biegamy-one proba-odtworzenia beta`. Kopia, której nikt nie odtworzył, jest tylko nadzieją.

## Co sprawdziłem, a czego nie

| Sprawdzone na tym komputerze (`vps/proba-instalatora.mjs`, 19 kroków) | Dopiero na prawdziwym serwerze |
|---|---|
| Cała instalacja, powtórna instalacja, dwa środowiska obok siebie | Kupiony serwer i jego system |
| Pytania w prawdziwym terminalu, prawdziwe SSH i rsync, świadek przez HTTPS | Drugi dostawca i Twój telefon |
| Zaproszenia, aktualizacja, odrzucenie zepsutego wydania, powrót, także do wydania o innej budowie baz | Certyfikat dla prawdziwej domeny |
| Beta w swoim prawdziwym trybie: przed zgodą odmawia, po jednym commicie rusza, wpuszcza z zaproszeniem i regulaminem, aktualizuje się i cofa | Prawdziwi testerzy |
| Usługa, która żyje i nie odpowiada; wniosek o usunięcie konta | Sam systemd. One działa za to w tych samych ograniczeniach, które on nakłada: osobne konto, żadnych uprawnień, system tylko do odczytu, ten sam filtr wywołań (`vps/proba-piaskownicy.mjs`) |
| Utrata serwera i przeniesienie na nowy: usunięte konto nie wraca | Prawdziwy projekt logowania |
| Podmieniony albo obcy Node nie zostaje zainstalowany | Repozytorium Caddy (tu pakiet podstawiony) |
