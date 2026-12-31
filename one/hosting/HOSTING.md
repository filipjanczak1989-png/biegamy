# Hosting BiegaMy One: architektura i dowody

Decyzja produktowa: Beta działa na hostingu. Ten dokument opisuje jak, a obok leżą gotowe narzędzia sprawdzone na komputerze próbnym. **Niczego nie kupiłem, nie wdrożyłem i nie podłączyłem do produkcji.** Instrukcja dla Filipa z instalatorem: `VPS.md`.

Trzy granice leżą w kodzie (`decyzje.mjs`), a nie w konfiguracji, więc zmienia je tylko osobny commit po zgodzie dyrektora: tryb `beta` jest zamknięty, środowisko testowe nie przyjmie produkcyjnego projektu Supabase, a miejsc w Becie jest 20. Nowy profil One powstaje wyłącznie z jednorazowym zaproszeniem.

Zmyślone biegi do prób istnieją tylko w trybie `proba`. W `test` i `beta` serwer ich nie przyjmie (403), a ekrany nie mówią o danych testowych.

## Dlaczego jeden mały serwer

One to jeden proces Node i pięć plików SQLite. Potrzebuje trwałego dysku i jednej działającej kopii. Usługi, które usypiają aplikację, uruchamiają kilka kopii naraz albo nie mają trwałego dysku, zepsułyby dane. Zwykły serwer w Unii Europejskiej wystarcza dla zamkniętej Bety z dużym zapasem.

```
przeglądarka ──HTTPS──> Caddy (443) ──> One (127.0.0.1:8191) ──> 5 plików SQLite
     │                     │
     │                     └─ /zdrowie ─> nadzór (127.0.0.1:8192)
     └──HTTPS──> logowanie BiegaMy.run (hasło nie przechodzi przez One)

One ──co 6 h i przed każdą aktualizacją──> kopie na serwerze ──co godzinę, zaszyfrowane──> druga lokalizacja
 └──przy każdym usunięciu konta──> rejestr usunięć ──od razu, zaszyfrowany──> druga lokalizacja i świadek (trzecie miejsce)
```

Ile organizacji mieści jeden serwer, co rośnie razem z nimi i co trzeba zrobić, zanim wejdą obce studia, kluby i trenerzy: `WIELE-ORGANIZACJI.md`.

## Serwer i koszt

Wymagania: 2 rdzenie, 4 GB pamięci, 40 GB dysku, Debian 12, 13 albo Ubuntu 24.04, lokalizacja w UE. Pomiar dla 20, 50 i 100 osób jest w `VPS.md` i `POMIAR.json`. Ceny sprawdzone 22.12.2026, do potwierdzenia w dniu zakupu:

| Oferta | Cena | Uwaga |
|---|---|---|
| [OVHcloud VPS-1](https://www.ovhcloud.com/pl/vps/): 2 rdzenie, 4 GB, 40 GB NVMe | od 20,07 zł brutto miesięcznie | Polska faktura. Codzienna kopia dostawcy trwa 24 h |
| [Hetzner CX23](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/): 2 rdzenie, 4 GB, 40 GB | 5,99 EUR netto z adresem IPv4 | [Jesienią 2026 stale niedostępny do zamówienia](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/) |

Do tego mała przestrzeń u **innego** dostawcy na drugą lokalizację kopii i subdomena, na przykład `one.biegamy.run`. Rekordy DNS obecnej strony się nie zmieniają. Zmienią się dopiero przy przejściu wszystkich na One: `przejscie/DZIEN-PRZEJSCIA.md`.

**Kopia całego serwera u dostawcy** oraz migawki drugiej lokalizacji leżą poza naszym czyszczeniem po usunięciu konta. Muszą być wyłączone albo trwać najwyżej dobę. Wariant siedmiodniowy odpada. Politykę prywatności trzeba napisać zgodnie z tym, co faktycznie włączymy.

## HTTPS (`Caddyfile`)

- Certyfikat uzyskuje i odnawia Caddy. HTTP tylko przekierowuje.
- One przyjmuje zapisy wyłącznie z własnego adresu lokalnego. Caddy najpierw sprawdza prawdziwy `Origin` przeglądarki, a dopiero potem zamienia go na lokalny. Obca strona, brak `Origin` i inne metody odpadają przed One.
- Bez dziennika dostępu. W dzienniku błędów nie ma adresów IP ani nagłówków.
- Panel administracyjny Caddy jest wyłączony.

Próba znalazła tu prawdziwy błąd: pierwsza wersja pliku przechodziła walidację, a mimo to przepuszczała zapis z obcej strony, bo Caddy sam układa kolejność dyrektyw. Naprawia to blok `route`, a `proba.mjs` pilnuje, żeby tak zostało.

## Kopie zapasowe (`kopie.mjs`)

- Pięć baz w jednym nieprzerwanym kroku serwera, więc kopia jest spójna między plikami.
- Każda kopia ma manifest: skróty plików, wersje baz, stan dziennika. Jest sprawdzana zaraz po wykonaniu i drugi raz przed odtworzeniem. Kopia uszkodzona, niepełna lub podmieniona nie zostanie użyta.
- Co 6 godzin. Wszystkie z ostatnich dwóch dób, potem jedna na dobę przez 14 dni. Ostatnia sprawna nie znika nigdy.
- Usunięcie konta czyści wszystkie zachowane kopie, w osobnym procesie, bez zatrzymywania użytkowników.
- Druga lokalizacja (`lustro.mjs`): szyfrowanie kluczem publicznym, klucz prywatny trzyma Filip poza serwerem. Najpierw wychodzi rejestr usunięć i świadek, potem kopie. Lustro usuwa u siebie to, czego nie ma już na serwerze. Nie rusza niczego, gdy serwer nie ma sprawnej kopii, nie zna świeżej kopii z drugiej lokalizacji albo ma starszy rejestr, czyli gdy to serwer stracił dane.
- Kopie i rejestr podpisuje klucz serwera. Kto dostanie się do drugiej lokalizacji, nie podłoży własnych.
- Odtworzenie nigdy nie nadpisuje istniejących baz. Bez pewności, że rejestr usunięć jest aktualny, odmawia, zanim cokolwiek wgra.

## Świadek: starsze bazy nie cofają decyzji ani treningów (`swiadek.mjs`, `swiadek-planow.mjs`, `swiadek-wpisow.mjs`, `ochrona/zapas.mjs`)

- Katalog `<kopie>/ochrona`. Zapisuje go działający serwer, po każdej decyzji. Nie kasuj go razem z bazami.
- Przy starcie serwer dopisuje bazom to, czego im brakuje. Gdy nie da się tego rozstrzygnąć, nie wstaje i mówi dlaczego.
- Wtedy człowiek sprawdza stan i podaje własne oświadczenie: `node one/hosting/polecenie.mjs uzgodnij <bazy> <kopie> "<oświadczenie>"`. Plany osób czekają potem na ponowny zapis trenera.
- Treningi, inne aktywności, poprawki i wiadomości z ostatnich 90 dni wracają do starszej bazy przy starcie, po jednym razie. Dziennik usługi mówi ile: `wpisy-od-swiadka`. Gdy ten świadek nie działa, One pracuje dalej i mówi o tym `swiadek-wpisow`.
- Nie wracają: oceny, notatki, ból, jedzenie, zdjęcia, starty, siłownia, studio i społeczność zapisane po kopii. Odznaki liczą się na nowo z treningów. Ostatni wpis sprzed samej awarii może nie zdążyć do świadka, jeśli proces zginie między bazą a świadkiem. Jest wtedy w bieżącej bazie, ale nie w kopii.
- Czego nie ma: świadek nie wychodzi jeszcze do drugiej lokalizacji. Trzeba to dopisać do `lustro.mjs`, zanim na serwer trafi pierwsza prawdziwa osoba.

## Usunięte konto nie wraca (`usuniecia.mjs`, `kopie.mjs`, `lustro.mjs`)

Pełny opis i dowody: `one/convergence/ZERO-DUCHOW.md`. Dla obsługi ważne są trzy rzeczy:

1. **Świadek** to linijka w postaci `17:skrót`, przysyłana w trzecie miejsce po każdym usunięciu konta i raz na dobę na znak życia, na przykład na telefon Filipa. Jest też w tytule wiadomości, bo dłuższą treść aplikacje potrafią uciąć. Ostatnia jest potrzebna przy odtwarzaniu po utracie serwera. Starsze można kasować.
2. **Przed każdym startem** One czeka z otwarciem baz na potwierdzenie rejestru przez drugą lokalizację (`lustro.mjs <ustawienia> --start`): z tego uruchomienia maszyny i nie starsze niż trzy godziny. Zwykły przebieg `lustro.mjs <ustawienia>` co godzinę odnawia je i wysyła kopie. Brak łączności oznacza czekanie, a nie start na niepewnych danych. Gdy druga lokalizacja zna usunięcie, którego serwer nie zna, pracujące One samo się zamyka. Pierwszy raz: `--pierwszy`.
3. **Klucz podpisu** (`klucz-kopii`, 64 znaki szesnastkowe) leży obok konfiguracji, a jego odpis w zestawie awaryjnym razem z kluczem prywatnym. Bez niego kopii nie da się odtworzyć.

Odtworzenie po utracie serwera:

```bash
export BIEGAMY_ONE_KLUCZ_KOPII=…            # z zestawu awaryjnego
# rejestr i kopię z drugiej lokalizacji odszyfrowuje klucz prywatny (age -d -i klucz-prywatny.txt …)
node one/hosting/polecenie.mjs odtworz <katalog kopii> <pusty katalog baz> <katalog z rejestrem> <kopie nowego serwera> <świadek>
```

Bez świadka polecenie przyjmuje słowo `bez-swiadka`. Bazy trafiają wtedy do kwarantanny, której serwer nie otworzy, dopóki nie znajdzie się świadek albo ktoś nie podpisze się pod decyzją (`zwolnij`).

Najwięcej, co można stracić przy całkowitej awarii serwera: **6 godzin** z kopii na dysku, a gdy przepadnie cały serwer, do **7 godzin** (kopia co 6 h i wysyłka co godzinę). Jeśli to za dużo, wystarczy zmienić jedną liczbę.

## Nadzór (`nadzor.mjs`)

`https://…/zdrowie` odpowiada `ok` (200) albo `uwaga` (503). Zewnętrzna usługa pyta co minutę i wysyła powiadomienie, gdy odpowiedź jest inna lub jej nie ma, więc wykryje też wyłączony serwer. „Uwaga" oznacza jedno z: kopia nieudana lub starsza niż 8 godzin, niedokończone usunięcie konta, usunięcie niepotwierdzone przez świadka po pół godzinie, druga lokalizacja starsza niż 26 godzin, kopie czekające na czyszczenie, nieaktualne klucze logowania, mniej niż 10 % wolnego miejsca, opóźnienie odpowiedzi ponad pół sekundy, brak programu do przerabiania zdjęć (`python3-pil`), więcej niż 20 błędów serwera w godzinie, dziennik błędów, który nie zapisuje.

Błędy serwera mają osobny dziennik, bez danych osób: [`DIAGNOSTYKA.md`](DIAGNOSTYKA.md). Nadzór podaje z niego same liczby, ostrzega przy więcej niż 20 błędach w godzinie i wtedy, gdy sam dziennik nie zapisuje.

Szczegóły widać tylko na serwerze: `curl 127.0.0.1:8192/szczegoly`. Nadzór i dziennik usługi nie zawierają nazw, adresów ani numerów kont.

## Aktualizacje i wycofywanie (`wydania.mjs`)

1. Każde wydanie to osobny katalog z kodem jednego commita.
2. **Próba na kopii:** nowe wydanie uruchamia się na świeżej kopii danych, na innych portach. Jeśli nie wstanie, działająca usługa nie jest nawet zatrzymywana.
3. Zatrzymanie, kopia `przed-aktualizacja`, przełączenie dowiązania, start.
4. Jeśli nowe wydanie nie zgłosi zdrowia, wraca poprzednie. Automatycznie.
5. Gdy nowa wersja zmieniła budowę bazy, stary kod jej nie otworzy. Wtedy wracają też dane z kopii sprzed aktualizacji, a raport mówi, od kiedy brakuje zapisów. Nowsze bazy są odkładane na 7 dni, a nie kasowane.
6. **Świadomy powrót** (`cofnij`) najpierw uruchamia stare wydanie obok, na kopii obecnych danych. Gdy ich nie otworzy, pyta: zapisy z czasu po aktualizacji znikną z aplikacji. Po zgodzie stare wydanie wstaje na odtworzonej kopii obok, a dopiero potem serwer się przełącza. Wszystkie trzy drogi powrotu, z poleceniami i tym, co może zginąć: `POWROT.md`.
7. **Każda kopia zostaje w budowie swojego wydania.** Usunięte konto znika także z kopii zrobionych przed aktualizacją, a czyszczenie nie podnosi w nich wersji bazy. Dzięki temu stare wydanie nadal je otworzy.
8. **Mapa danych pilnuje aktualizacji.** Wydanie, którego mapa nie zna tabeli albo kolumny w bazie, odpada przy próbie na kopii, bo nie umiałoby usunąć ani wydać tych danych.

## Co jest sprawdzone, a co nie

| Sprawdzone tutaj | Niesprawdzone |
|---|---|
| Prawdziwy Caddy z tym plikiem, certyfikat z lokalnego urzędu. One, Kalendarz i World w przeglądarce przez HTTPS | Certyfikat publiczny dla prawdziwej domeny, prawdziwy telefon |
| Kopie, uszkodzenia, odtworzenie na pustym „serwerze", lustro i odszyfrowanie, utrata całego serwera, serwer cofnięty do starego obrazu | Wysyłka do prawdziwej drugiej lokalizacji i na prawdziwy telefon ze świadkiem |
| Aktualizacja, odrzucenie zepsutego wydania, automatyczne wycofanie z danymi | Aktualizacja prawdziwego środowiska |
| Cały instalator w osobnym katalogu, z prawdziwym SSH i terminalem | Kupiony serwer |
| One w ograniczeniach nakładanych przez plik usługi, razem ze zdjęciem, kopią i usunięciem konta | Sam systemd |
| Ruch 20, 50 i 100 osób naraz | Zachowanie po miesiącach zdjęć w bazie |
| Logowanie u próbnego wydawcy | Prawdziwy projekt Supabase |

```bash
node --test one/hosting-*.test.mjs                 # kopie, gospodarz, wydania
node one/hosting/proba.mjs                         # HTTPS, lustro, nadzór: wymaga caddy, age i rsync
unshare -rn python3 one/hosting/bez-sieci.py node one/hosting/proba.mjs   # to samo bez żadnej sieci poza 127.0.0.1
python3 one/hosting/proba-https.py                 # One w Chromium za Caddy: wymaga caddy i Playwright
node one/hosting/vps/proba-instalatora.mjs         # instalator, zaproszenia, aktualizacja, utrata serwera: wymaga też sshd i gpg
node one/hosting/vps/proba-piaskownicy.mjs         # usługa bez uprawnień: wymaga roota, systemd-analyze i python3-seccomp
node one/hosting/pomiar.mjs                        # 20, 50 i 100 osób naraz
```

Cztery błędy, które wyszły dopiero w tych próbach i są naprawione: Kalendarz i World wymieniały w polityce bezpieczeństwa adres lokalny, więc za HTTPS przeglądarka blokowała ich skrypty, Caddy przepuszczał zapis z obcej strony, instalator nie instalował programu do zdjęć (każde kończyłoby się komunikatem o złym pliku), a pierwsza wysyłka na nowym serwerze zgłaszała błąd, bo nie było jeszcze kopii.

## Znane granice

- Kopia zatrzymuje One na ułamek sekundy: 0,4 s przy 100 osobach. Czas rośnie z rozmiarem baz. Gdy przez zdjęcia urosną do gigabajtów, będą to sekundy, a nadzór pokaże opóźnienie. Wtedy zdjęcia trzeba wynieść z bazy.
- Najcięższy ekran (dziennik sportowy) liczy się od nowa przy każdym otwarciu: 40 ms przy 300 biegach, 0,4 s przy 2500.
- Logowanie przyjmuje najwyżej 120 wejść na minutę. Pierwszego dnia zaproszenia lepiej wysyłać partiami.

## Decyzje dla Filipa

1. Dostawca serwera i drugi dostawca na kopie.
2. Subdomena.
3. Czy strata do 6 godzin zapisów jest do przyjęcia w Becie.
4. Kto poza Filipem dostanie powiadomienie, gdy Filip nie odbiera.
5. Gdzie leży zestaw awaryjny: klucz prywatny do kopii i klucz podpisu, i kto ma odpis. Bez nich kopie są bezużyteczne.
6. Dokąd przychodzi świadek usunięć. Musi to być miejsce niezależne od serwera i od drugiej lokalizacji.
7. Czy 90 dni dla rejestru usunięć jest właściwym okresem.
