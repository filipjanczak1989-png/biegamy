# Hosting BiegaMy One: architektura i dowody

Decyzja produktowa: Beta działa na hostingu. Ten dokument opisuje jak, a obok leżą gotowe narzędzia sprawdzone na komputerze próbnym. **Niczego nie kupiłem, nie wdrożyłem i nie podłączyłem do produkcji.** Tryb `beta` jest zamknięty w kodzie (`BETA_DOZWOLONA=false`) i otwiera go dopiero osobny commit po zgodzie dyrektora.

## Dlaczego jeden mały serwer

One to jeden proces Node i pięć plików SQLite. Potrzebuje trwałego dysku i jednej działającej kopii. Usługi, które usypiają aplikację, uruchamiają kilka kopii naraz albo nie mają trwałego dysku, zepsułyby dane. Zwykły serwer w Unii Europejskiej wystarcza dla zamkniętej Bety z dużym zapasem.

```
przeglądarka ──HTTPS──> Caddy (443) ──> One (127.0.0.1:8191) ──> 5 plików SQLite
     │                     │
     │                     └─ /zdrowie ─> nadzór (127.0.0.1:8192)
     └──HTTPS──> logowanie BiegaMy.run (hasło nie przechodzi przez One)

One ──co 6 h i przed każdą aktualizacją──> kopie na serwerze ──co godzinę, zaszyfrowane──> druga lokalizacja
```

## Serwer i koszt

Wymagania: 2 rdzenie, 4 GB pamięci, 40 GB dysku, Debian 12 lub 13, lokalizacja w UE. Ceny sprawdzone 22.12.2026, do potwierdzenia w dniu zakupu:

| Oferta | Cena | Uwaga |
|---|---|---|
| [OVHcloud VPS-1](https://www.ovhcloud.com/pl/vps/): 2 rdzenie, 4 GB, 40 GB NVMe | od 20,07 zł brutto miesięcznie | Polska faktura. Codzienna kopia dostawcy trwa 24 h |
| [Hetzner CX23](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/): 2 rdzenie, 4 GB, 40 GB | 5,99 EUR netto z adresem IPv4 | [Jesienią 2026 stale niedostępny do zamówienia](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/) |

Do tego mała przestrzeń u **innego** dostawcy na drugą lokalizację kopii i subdomena, na przykład `one.biegamy.run`. Rekordy DNS obecnej strony się nie zmieniają.

**Kopia całego serwera u dostawcy** leży poza naszym czyszczeniem po usunięciu konta. Musi być wyłączona albo trwać najwyżej dobę. Wariant siedmiodniowy odpada. Politykę prywatności trzeba napisać zgodnie z tym, co faktycznie włączymy.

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
- Druga lokalizacja (`druga-lokalizacja.sh`): szyfrowanie kluczem publicznym, klucz prywatny trzyma Filip poza serwerem. Lustro usuwa u siebie to, czego nie ma już na serwerze.
- Odtworzenie nigdy nie nadpisuje istniejących baz i ponawia usunięcia kont z rejestru.

Najwięcej, co można stracić przy całkowitej awarii serwera: **6 godzin** z kopii na dysku, a gdy przepadnie cały serwer, do **7 godzin** (kopia co 6 h i wysyłka co godzinę). Jeśli to za dużo, wystarczy zmienić jedną liczbę.

## Nadzór (`nadzor.mjs`)

`https://…/zdrowie` odpowiada `ok` (200) albo `uwaga` (503). Zewnętrzna usługa pyta co minutę i wysyła powiadomienie, gdy odpowiedź jest inna lub jej nie ma, więc wykryje też wyłączony serwer. „Uwaga" oznacza jedno z: kopia nieudana lub starsza niż 8 godzin, niedokończone usunięcie konta, kopie czekające na czyszczenie, nieaktualne klucze logowania, mniej niż 10 % wolnego miejsca, opóźnienie odpowiedzi ponad pół sekundy.

Szczegóły widać tylko na serwerze: `curl 127.0.0.1:8192/szczegoly`. Nadzór i dziennik usługi nie zawierają nazw, adresów ani numerów kont.

## Aktualizacje i wycofywanie (`wydania.mjs`)

1. Każde wydanie to osobny katalog z kodem jednego commita.
2. **Próba na kopii:** nowe wydanie uruchamia się na świeżej kopii danych, na innych portach. Jeśli nie wstanie, działająca usługa nie jest nawet zatrzymywana.
3. Zatrzymanie, kopia `przed-aktualizacja`, przełączenie dowiązania, start.
4. Jeśli nowe wydanie nie zgłosi zdrowia, wraca poprzednie. Automatycznie.
5. Gdy nowa wersja zmieniła budowę bazy, stary kod jej nie otworzy. Wtedy wracają też dane z kopii sprzed aktualizacji, a raport mówi, od kiedy brakuje zapisów. Nowsze bazy są odkładane na 7 dni, a nie kasowane.

## Co jest sprawdzone, a co nie

| Sprawdzone tutaj | Niesprawdzone |
|---|---|
| Prawdziwy Caddy z tym plikiem, certyfikat z lokalnego urzędu | Certyfikat publiczny dla prawdziwej domeny |
| Kopie, uszkodzenia, odtworzenie na pustym „serwerze", lustro i odszyfrowanie | Wysyłka do prawdziwej drugiej lokalizacji |
| Aktualizacja, odrzucenie zepsutego wydania, automatyczne wycofanie z danymi | Uruchomienie pod systemd. Plik usługi przeszedł tylko sprawdzenie składni i ocenę zabezpieczeń (1,5, „OK") |
| Usunięcie konta w bazach, kopiach i lustrze | Zachowanie pod obciążeniem. One ma dziś limit 100 jednoczesnych sesji |
| Logowanie u próbnego wydawcy | Prawdziwy projekt Supabase |

```bash
node --test one/hosting-*.test.mjs     # kopie, gospodarz, wydania
node one/hosting/proba.mjs             # HTTPS, lustro, nadzór: wymaga caddy, age i rsync
# to samo w przestrzeni, w której jądro nie ma żadnej sieci poza 127.0.0.1
unshare -rn python3 one/hosting/bez-sieci.py node one/hosting/proba.mjs
```

## Uruchomienie na serwerze, gdy przyjdzie zgoda

1. Serwer: Debian, logowanie kluczem SSH, zapora przepuszcza tylko 22, 80 i 443, automatyczne poprawki bezpieczeństwa, użytkownik `biegamy-one` bez powłoki.
2. Programy: Caddy, age, rsync i Node 24.12.0 w `/opt/biegamy-one/node`.
3. Wydanie powstaje z pełnej kopii repozytorium (`node one/instaluj.mjs`), a na serwer trafia gotowy katalog bez historii git, do `/opt/biegamy-one/wydania/<sha>`.
4. `konfiguracja.przyklad.json` jako `/etc/biegamy-one/konfiguracja.json`, `biegamy-one.service`, `Caddyfile` i zmienne `BIEGAMY_ONE_DOMENA`, `BIEGAMY_ONE_EMAIL`.
5. Rekord DNS subdomeny. Start, `/zdrowie`, pierwsza kopia, próbne odtworzenie na drugim katalogu.
6. Pierwszy operator: `polecenie.mjs operator <bazy> <numer konta>`.
7. Raz na kwartał próbne odtworzenie z drugiej lokalizacji. Kopia, której nikt nie odtworzył, jest tylko nadzieją.

## Decyzje dla Filipa

1. Dostawca serwera i drugi dostawca na kopie.
2. Subdomena.
3. Czy strata do 6 godzin zapisów jest do przyjęcia w Becie.
4. Kto poza Filipem dostanie powiadomienie, gdy Filip nie odbiera.
5. Gdzie leży klucz prywatny do kopii i kto ma jego odpis. Bez niego kopie są bezużyteczne.
