# Convergence Lab II · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do main, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian. Poprzedni checkpoint: kod `9203501`, wyniki `9bdab9e`.

## Mapa pochodzenia kodu

| Składnik | Gałąź | SHA | Jak trafił |
|---|---|---|---|
| One (integracja) | codex/biegamy-one-integration | 9a166b782901b8cc4aed8d580efbc2ec7979efd8 | przodek Heritage Preview |
| Heritage V z podłączeniem do routera One | codex/heritage-integration-preview | f4bdc01f144e289e7aa1f9cba412f2a6da678db6 | merge na checkpoint IV (b9704274 jest jego przodkiem) |
| Genesis | codex/biegamy-genesis-foundation | cb92d1a22e474eb2de8e051e39fd2efb1d4f8f28 | merge, tylko `one/genesis*` |
| Heritage V Cloud Lab | codex/biegamy-cloud-lab | a893bcfb | NIE włączony. Preview deklaruje zgodność z tym SHA, a HERITAGE-V.md zakazuje nakładania obu gałęzi |
| One, nowsza głowa | codex/biegamy-one-integration | 708dd1c6 | NIE włączony. Heritage V jest zbudowany i odebrany na 9a166b78 |

Zmiany tej gałęzi w plikach wykonawców, wykonane tylko tutaj jako próba kontraktu:

| Plik | Zmiana | Dla kogo zadanie |
|---|---|---|
| `one/serwer.mjs` | parametr `tozsamosc`, trasy `genesis`, `zdarzenia`, `wygaszanie`, strony `/genesis`, bramka zakresów dla operacji usług, skrzynka bez rozmowy z trenerem, jeden port stanu przeczytania | lokalna Astra |
| `one/platforma.mjs` | `dane.tozsamosc`: numery profili z zewnątrz, zgoda i role z Genesis zamiast z migawki, profile przychodzą i odchodzą z członkostwem | lokalna Astra |
| `one/oryginal.mjs` | usunięcie wskazówek `preconnect` z kopii strony wejściowej podawanej próbie | lokalna Astra |

Bez parametru `tozsamosc` i bez `dane.tozsamosc` oba moduły zachowują się jak w Preview. Pliki Heritage są nietknięte.

## Co działa

- **Dynamiczna tożsamość.** One obsługuje organizacje i konta dostarczone przez Genesis. Organizacja spoza wzorca powstaje z pustego szablonu, nowy zawodnik dostaje profil i trwały numer składowania z tabeli `one_profile` (własność One). Nie ma drugiej bazy tożsamości.
- **Zgody per zakres.** Flaga One oznacza tylko "trener ma jakikolwiek zakres trenerski". O każdej operacji trenera rozstrzyga Genesis: `plan` albo `treningi`, operacja spoza mapy wymaga obu. Bramka stoi w routerze, więc obejmuje też usługi wywoływane poza `platforma.wykonaj` (kalendarz biegów, pomiary).
- **Aktywna rola (G5).** Uprawnienia wynikają wyłącznie z aktywnej roli sesji, także w poleceniach zarządczych trasy `genesis`.
- **Wspólna skrzynka.** `skrzynka` One zwraca zdarzenia Heritage i Genesis. Stan przeczytania jest jeden: tabela `one_odczyt_zdarzenia` z portu One dostarczonego w Heritage V. Zawodnik bez trenera albo po cofnięciu zgody ma skrzynkę zdarzeń. Trasa `zdarzenia` służy każdej roli.
- **Genesis Control Center.** `/genesis`: konto, aktywna rola, organizacje, członkowie, relacje trenerskie, zgody per zakres, historia, odejście, zmiana trenera, powiadomienia. Wszystko przez rzeczywiste polecenia serwera.
- **Wygaszanie duplikatów.** `one/convergence/wygaszanie.mjs`: 11 mechanizmów, etapy `aktywny` → `tylko-odczyt` → `wygaszony`. Siedem jest zastąpionych w Convergence, cztery (tablica, medale, wyzwania, akcje One) pozostają aktywne do potwierdzenia przez właścicieli. Polecenia ochronne działają do samego wygaszenia.
- **Izolacja sieciowa.** `one/convergence/siec.mjs` i `proby.mjs`: Chrome biegnie przez lokalnego pośrednika, który blokuje i zapisuje wszystko poza 127.0.0.1. Wynik w `SIEC.json`.

## Źródło żądań do Supabase i CDN

`index.html` (wiersze 114 i 115) zawiera `<link rel="preconnect">` do `cdn.jsdelivr.net` i hosta Supabase. Próba `one/proba.mjs` w wariancie domyślnym i `--telefon` ładuje tę stronę przez `one/oryginal.mjs`. Przechwytywanie żądań i CSP nie obejmują wskazówek połączeń, więc przeglądarka otwierała po dwa połączenia do każdego hosta. Były to same połączenia, bez żądań HTTP i bez danych. Poprawka jest po stronie próby (kopia w pamięci), plik produkcyjny pozostaje bez zmian. Regresja: `one/convergence-siec.test.mjs` oraz `node one/convergence/proby.mjs`.

## Scenariusz odbiorowy

`one/convergence-odbior.test.mjs`, nowa organizacja `gorka` i nowe konta `tomasz`, `ania`, `ela`, `marta`. 19 z 20 kroków zaliczonych. Krok 8 (zatwierdzenie FIT) pozostaje **niezaliczony**: One nie ma portu zatwierdzania importu, polecenie zwraca 501. Test wymaga, żeby niezaliczony był dokładnie ten jeden krok, więc 501 nie da się zamaskować. Krok 9 korzysta z próbnego importu One po decyzji o duplikacie i mówi o tym wprost.

Krok 11 zalicza aktualizację celu czasu i regularności (tabela One). Zmiana dystansu celu nadal nie ma polecenia w One.

## Znane ograniczenia

- Zmiany ról i relacji z Genesis obowiązują od razu dla sesji i decyzji, ale lista osób w pamięci One odświeża się przy restarcie. Nowy członek loguje się do One po restarcie.
- Migawka One traci zapis profilu, którego właściciel odszedł z organizacji, przy następnym utrwaleniu.
- Pakiet nowej organizacji jest stały (`plus`). Przydział pakietu należy do One.
- One zna jednego trenera na zawodnika.
- Logowanie to nadal kod operatora. Prawdziwego uwierzytelnienia nie ma.
- Próba Heritage `proba.py` używa własnego Chromium i nie przechodzi przez pośrednika izolacji.
- Port Heritage `genesis-port.mjs` woła `moze` bez aktywnej roli. Po poprawce G5 jego audyt G2 nie przechodzi, dopóki port nie przekaże `rola` (sprawdzone na kopii: po tej jednej zmianie G1 do G4 przechodzą).

## Zadania dla wykonawców

Lokalna Astra (One):

- A1. Przyjąć kontrakt `dane.tozsamosc` i `dane.zakresy` w `platforma.mjs` oraz parametr `tozsamosc` w `serwer.mjs` według tej gałęzi.
- A2. Zaufana metoda odświeżenia tożsamości bez restartu (role, trener, nazwa, nowy profil).
- A3. Port zatwierdzania importu FIT według `one/heritage/HERITAGE-IV.md` punkty 3 do 5. To jedyny niezaliczony krok scenariusza.
- A4. Zakresy w samej platformie: plan i raporty powinny pytać o osobne zakresy zamiast jednej flagi.
- A5. Polecenie zmiany dystansu celu.
- A6. Usunąć `preconnect` z kopii w `oryginal.mjs` i uruchamiać próby Chromium przez `one/convergence/proby.mjs`.
- A7. Decyzja o etapach wygaszania `medale`, `wyzwania`, `tablica`, `probaAkcji`.
- A8. Przydział pakietu i struktury studia dla nowej organizacji.

Astra Cloud (Heritage):

- C1. `genesis-port.mjs`: przekazywać `rola` do `moze` (aktywna rola sesji, dla zgody `trener`). Bez tego G2 nie przechodzi, a G4 przechodzi pusto.
- C2. Dopisać przypadki G5 i G6 do `audyt-genesis.mjs`. W opublikowanym pliku są tylko G1 do G4.
- C3. Rozjemca odznak na uprawnieniach Genesis i jako polecenie roli zarządczej.
- C4. Potwierdzić odpowiedniki dla tablicy, medali, wyzwań i akcji One, żeby można było przejść do etapu `tylko-odczyt`.
- C5. Próbę `proba.py` uruchamiać z blokadą ruchu wychodzącego.

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node --test one/convergence-*.test.mjs
node one/convergence/mutacje.mjs
node one/convergence/proby.mjs --zapisz
python3 one/convergence/proba.py
node one/convergence/start.mjs --demo     # potem http://127.0.0.1:PORT/genesis
```

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Prawdziwego uwierzytelnienia. Zachowania na danych rzeczywistych. Gotowości do Bety: Genesis i Convergence czekają na niezależny audyt.

## Wyniki dla kodu 927bc9ac75c5c1d51e903ba08ff3ba01644848dd

Środowisko: Linux, 2 vCPU, 8 GB RAM, Node 24.12.0, TZ Europe/Warsaw, Chrome headless. Jedno uruchomienie każdej próby na czystym drzewie tego SHA. Wyników innych gałęzi nie sumowano.

| Próba | Wynik |
|---|---|
| Pełna regresja `tests/*.test.js`, `one/*.test.mjs`, World, Next | 5305 testów, 5303 zaliczone, 0 błędów, 2 pominięte (migracja gry, brak Deno), 176 s |
| Wszystkie `one/*.test.mjs` | 369/369 |
| Genesis | 35/35 |
| Heritage V | 73/73 |
| Convergence (router, scenariusz, Migration Lab, izolacja) | 22/22 |
| Scenariusz odbiorowy | 19 z 20, krok 8 niezaliczony (FIT 501) |
| Mutacje Genesis | 46/46 |
| Mutacje Convergence | 33/33 |
| Mutacje Heritage | 25/25 |
| Mutacje One (trzy zestawy) | 32/32, 10/10, 132/132 |
| Restart trzech procesów One | OK |
| `one/heritage/odbior.mjs` | OK |
| `one/heritage/odbior.mjs --wymagaj-zatwierdzenia` | kod 1: brak portu zatwierdzania FIT |
| Audyt Genesis Astry Cloud (`audyt-genesis.mjs`) | G1, G3, G4 przechodzą, G2 nie: port woła `moze` bez aktywnej roli (zadanie C1) |
| Chromium One, 8 prób przez pośrednika izolacji | 8/8, zero nieoczekiwanych hostów, lista w `SIEC.json` |
| Chromium Heritage `proba.py` | OK (bez pośrednika) |
| Chromium Genesis Control Center `proba.py` | OK, z blokadą ruchu poza 127.0.0.1 |

Pozostały ruch w `SIEC.json`: `appassets.androidplatform.net` (wirtualny host WebView, obsługiwany lokalnie przez próbę) i `redirector.gvt1.com` (sama przeglądarka). Oba zablokowane.
