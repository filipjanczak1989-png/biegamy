# Convergence Lab · kontrolowane połączenie Genesis, One i Heritage

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do main, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian.

## Mapa pochodzenia kodu

| Składnik | Gałąź | SHA | Jak trafił |
|---|---|---|---|
| One (integracja) | codex/biegamy-one-integration | 9a166b782901b8cc4aed8d580efbc2ec7979efd8 | zawarty w Heritage Preview jako przodek |
| Heritage IV + podłączenie do routera One | codex/heritage-integration-preview | b97042748189986f883a574913e12a216b6aa9da | punkt startowy tej gałęzi |
| Genesis | codex/biegamy-genesis-foundation | 025ebe6d41388a142e932fd8f22e30343395215a | merge bez konfliktów (tylko `one/genesis*`) |
| Heritage III | codex/biegamy-cloud-lab | 0bd5fc6a8794553c2bd0a58024d313ddce1e7996 | NIE włączony. Preview zawiera tę samą linię kodu w nowszej wersji (IV), łączenie obu dublowałoby zmiany |

Checkpointy według dokumentów wykonawców: One 9a166b78 to ostatni zamrożony stan z pełną regresją przypisaną do b219bbf8. Heritage IV b9704274 jest opisany w `one/heritage/FABLE.md` jako izolowany podgląd po poprawkach z audytu, z otwartą bramką zatwierdzania FIT (501).

Zmiany własne tej gałęzi poza katalogami Genesis:

- `one/serwer.mjs`: ósmy, opcjonalny parametr `tozsamosc` i trasa `genesis`. Bez parametru serwer działa dokładnie jak w Preview.
- `one/convergence/`: spoiwo tożsamości, wspólny start, środowisko prób, mutacje.
- `one/convergence-*.test.mjs`: router, scenariusz odbiorowy, Migration Lab.

## Jak to działa

- `tozsamosc(g,wzorzec)` buduje dane platformy One z Genesis i osłania platformę: logowanie, zmiana roli i każde żądanie sprawdzają rolę oraz rewizję konta w Genesis.
- Heritage dostaje tę samą osłoniętą platformę, więc korzysta z tej samej sesji. Nie ma osobnego logowania.
- Zmiana dostępu w Genesis (rola, relacja, zgoda, zawieszenie, odejście, zmiana trenera) zamyka sesje konta przy następnym żądaniu. Sesja, która sama wykonała zmianę i zachowała rolę, działa dalej.
- Operacje trenera w One wymagają zgody na właściwy zakres w Genesis: `plan` albo `treningi`.
- Polecenia One `zgoda` i `odwolaj` zapisują decyzję najpierw w Genesis. `przywrocDemo` jest zablokowane, bo nadawałoby role z pominięciem Genesis.
- Trasa `genesis`: `ja`, `zgody`, `udziel`, `cofnij`, `historia`, `opusc`, `zaloz`.
- Tryb demonstracyjny jest jawny: `node one/convergence/start.mjs --demo`. Bez flagi pusty Genesis nie jest zasilany i serwer nie rusza.

## Uruchomienie prób

```bash
export TZ=Europe/Warsaw
node one/instaluj.mjs
node --test one/convergence-*.test.mjs
node one/convergence/mutacje.mjs
node --test --test-concurrency=2 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs
```

## Stan dyrektyw

| Dyrektywa | Stan | Uwagi |
|---|---|---|
| Własność domen | wdrożone w `one/genesis/zrodla.mjs` | lista mechanizmów do wygaszenia w `doWygaszenia()` |
| Solo trener | wdrożone | `zalozOrganizacje`. One nie potrafi jeszcze obsłużyć nowej organizacji (zadanie A1) |
| Migracja zgód | wdrożone | tylko `plan` i `treningi`, reszta do potwierdzenia przez zawodnika |
| Wspólna sesja, zmiana organizacji i roli, wygaśnięcie, zawieszenie, zmiana trenera, odejście, wielokrotne członkostwo, restart | wdrożone i przetestowane | `convergence-router.test.mjs` |
| Operacje ochronne przy awarii innych modułów | potwierdzone dla Heritage IV | blokada, cofnięcie, prywatność działają przy oczekującym imporcie |
| Wspólny router | wdrożone na tej gałęzi | logowanie nadal kodem operatora, bez prawdziwego uwierzytelnienia |
| Jedna skrzynka | CZĘŚCIOWO | zdarzenia Heritage są w odpowiedzi skrzynki One, ale stan przeczytania nadal żyje w `heritage_odczyt`. Zdarzeń Genesis w skrzynce nie ma. Zawodnik bez trenera albo po cofnięciu zgody nie otwiera skrzynki One (zadania A2, C1) |
| Jeden dziennik | wdrożone w zakresie importu próbnego | zatwierdzanie FIT zwraca 501, bramka otwarta (zadanie A3) |
| Jedna kolekcja odznak | CZĘŚCIOWO | Heritage prowadzi 144 identyfikatory i historię. One nadal ma własne `medale` (zadanie A4). Proces rozjemcy istnieje w Heritage bez trasy i bez podłączenia uprawnień Genesis (zadanie C2) |
| Scenariusz odbiorowy | 20 z 20 kroków przechodzi, 5 z zastrzeżeniami | zastrzeżenia wypisuje sam test |
| Migration Lab | wdrożone | ponowienie, przerwanie, konflikt, wycofanie przez kopię pliku |

## Zadania dla wykonawców

Lokalna Astra (One):

- A1. Dynamiczne profile. `platforma.mjs` ma stałą mapę `zakresy` dla czterech profili próbnych. Nowy zawodnik lub nowa organizacja z Genesis nie ma serii ani importu. Potrzebny przydział zakresu po trwałym identyfikatorze konta i organizacji.
- A2. Skrzynka bez rozmowy. `klub.mjs` zwraca 403 dla `skrzynka`, gdy zawodnik nie ma trenera albo cofnął zgodę. Zdarzenia dostawców muszą być dostępne niezależnie od rozmowy z trenerem. Do tego: stan przeczytania zdarzeń dostawców po stronie One, klucz (org, konto, nr), z ponowną autoryzacją przy odczycie.
- A3. Port zatwierdzania importu FIT według `one/heritage/HERITAGE-IV.md` punkty 3 do 5.
- A4. Wygaszenie zdublowanych mechanizmów z `doWygaszenia()`: `medale`, `wyzwania`, `tablica`, `probaAkcji` jako źródła prawdy.
- A5. Zaczep do unieważnienia członkostwa. Po odejściu z organizacji lub zmianie trenera w Genesis dane w pamięci platformy są nieaktualne do restartu (sesje są zamykane, ale np. lista klientów studia zawiera dawnego członka). Potrzebna zaufana metoda odświeżenia tożsamości bez restartu.
- A6. Cel dystansu: brak polecenia zmiany celu w One. Heritage słusznie odmawia jego ustawiania.
- A7. Zakresy zgody: One ma jedną flagę. Po cofnięciu samego zakresu `treningi` One ukrywa też plan. Docelowo plan i raporty powinny pytać Genesis osobno.

Astra Cloud (Heritage):

- C1. Przenieść stan przeczytania z `heritage_odczyt` do skrzynki One, gdy powstanie A2. Do tego czasu nie dodawać nowych typów potwierdzeń.
- C2. Rozjemca odznak: przyjąć decyzję uprawnień z Genesis (`moze`) zamiast własnej funkcji autoryzacji i wystawić proces jako polecenie tylko dla roli zarządczej.
- C3. Polecenie `cele` nadal przechowuje sekundy i dni w `heritage_grupy`. Uzgodnić z One, czy to część domeny celów.
- C4. Autoryzację portów oprzeć na `one/genesis/most-heritage.mjs` w trybie bez platformy One (laboratorium).

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Prawdziwego uwierzytelnienia. Zachowania na danych rzeczywistych. Gotowości do Bety: kod Genesis i Convergence wymaga niezależnego audytu.

## Wyniki dla kodu 9203501c2b96bf32db4f29f9b8f37ae848d2ef69

Środowisko: Linux, 2 vCPU, 8 GB RAM, Node 24.12.0, TZ Europe/Warsaw, Chrome headless. Jedno uruchomienie każdej próby na czystym drzewie tego SHA. Wyników innych gałęzi nie sumowano.

| Próba | Wynik |
|---|---|
| Pełna regresja `tests/*.test.js`, `one/*.test.mjs`, World, Next | 5276 testów, 5274 zaliczone, 0 błędów, 2 pominięte (migracja gry, brak Deno), 180 s |
| Wszystkie `one/*.test.mjs` | 340/340 |
| Genesis | 29/29 |
| Heritage | 61/61 |
| Convergence (router, scenariusz, Migration Lab) | 11/11 |
| Mutacje Genesis | 35/35 |
| Mutacje Convergence | 14/14 |
| Mutacje Heritage | 25/25 |
| Mutacje One (trzy zestawy) | 32/32, 10/10, 132/132 |
| Restart trzech procesów One | OK |
| `one/heritage/odbior.mjs` | OK |
| `one/heritage/odbior.mjs --wymagaj-zatwierdzenia` | kod 1, zgodnie z oczekiwaniem: brak portu zatwierdzania FIT |
| Chromium Heritage `proba.py` | OK |
| Chromium One `proba.mjs`: domyślna, `--biegi --fit`, `--telefon`, `--wizyta --kolejka`, `--cykl`, `--podcast`, `--pokaz`, `--world` | 8/8 kod 0 |
| Wspólny start `start.mjs`: odmowa bez `--demo`, logowanie kodem, Genesis i Heritage w jednej sesji | OK |

Próby Chromium One i Heritage działają na serwerach bez wspólnej tożsamości (ich własne wejścia). Interfejs nie ma jeszcze ekranów dla trasy `genesis`. Wspólną tożsamość w przeglądarce sprawdzono tylko na poziomie HTTP.

Obserwacja do sprawdzenia przez lokalną Astrę (A8): podczas prób Chromium przeglądarka próbowała połączyć się z hostem Supabase projektu oraz z cdn.jsdelivr.net. W tym środowisku sieć je odrzuciła, więc żadne żądanie nie wyszło. Na komputerze z otwartą siecią ta sama próba mogłaby dotknąć produkcyjnej usługi. Trzeba wskazać, która próba ładuje te adresy, i odciąć je w teście.
