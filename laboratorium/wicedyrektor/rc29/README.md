# RC XXIX • Czarny poniedziałek

**Integralność po awarii procesu przeszła próbę. Opóźnienia przy raportach wymagają uwagi.** One robocze 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Poniedziałek 6 lipca 2026 o 18 w Polsce, zegar symulowany. 500 syntetycznych zawodników i 10 trenerów. Lokalny HTTP i pięć baz SQLite. Bez wdrożenia, sprzętu mobilnego i usług zewnętrznych.

## XXIX-01 • czy zgłoszenie bólu musi czekać na raport?

| Sposób wysłania raportów | Zapisane zgłoszenia | p95 od wysłania do odbioru JSON |
|---|---:|---:|
| Bez raportów | 30/30 | 65 ms |
| Dziesięć równolegle | 30/30 | 1571 ms |
| Dziesięć po kolei | 30/30 | 80 ms |

Pierwsze dziesięć raportów zwróciło po 50 osób. W trzeciej próbie klient uruchamiał kolejny raport po zakończeniu poprzedniego, a zgłoszenia wysłał przy pierwszym. Nie zmieniano serwera. Jeden pomiar na wariant, różne grupy osób, kolejność stała, 29. obserwacja z 30 po sortowaniu. Wstępna próba bez awarii dała 62 i 1597 ms dla pierwszych dwóch wariantów. Wyniki dotyczą zapisu, nie czasu powiadomienia trenera.

Rekomendacja dla integratora — sprawdzić ograniczenie współbieżności raportów na serwerze i pierwszeństwo zapisów. Zmierzyć także czas oczekiwania ostatniego trenera i ponownie sprawdzać uprawnienia przed realizacją raportu.

## Awaria i odzyskanie

1. Po 500 pierwszych biegach zamknięto serwer i skopiowano katalog baz. Po starcie wykonano trzy powyższe próby.
2. Wysłano kolejne 10 raportów, 500 biegów i 100 zgłoszeń. Przez Genesis cofnięto trenerowi zgody na treningi i ból dla 10 osób. Dziewięć raportów zwróciło 200, jeden 401. Po potwierdzeniu cofnięć i otrzymaniu 100 odpowiedzi na zapisy zakończono lokalny proces serwera sygnałem SIGKILL.
3. Po starcie na tych samych bazach odnaleziono 83/83 potwierdzone biegi i 17/17 zgłoszeń. Pozostałe 417 biegów i 83 zgłoszenia bez potwierdzenia nie były zapisane. Tester ponowił je po odczycie, następnie powtórzył celowo 60 operacji. To procedura testera, automatyka aplikacji offline pozostaje do sprawdzenia.
4. Po kolejnym uruchomieniu każdy zawodnik miał dokładnie dwa oczekiwane dystanse. Trenerzy odczytali te same pary u 490 osób. Sprawdzono dokładnie po jednym właściwym opisie zgłoszenia u 190 osób i u ich trenerów. Próby odczytu obu zakresów u 10 osób po cofnięciu dały 20/20 odmów HTTP 403 przed i po kolejnym restarcie.
5. Oddzielnie odtworzono zimną kopię. Potwierdzono 500/500 pierwotnych biegów. Kopia poprzedza późniejsze wpisy i cofnięcia zgód. W laboratorium ponowiono cofnięcia ręcznie przez Genesis. Przed udostępnieniem odzyskanego systemu trzeba uzgodnić późniejsze zmiany uprawnień i wpisy. Nie badano automatycznego odtwarzania do chwili awarii.

W osobnej próbie dwie sesje jednej osoby wysłały różne dystanse z tą samą wersją. Odpowiedzi 200 i 409, po powtórzeniu pozostał jeden zwycięski wpis. W innej próbie lokalny pośrednik zerwał połączenie po przyjęciu zapisu przez One. Ponowienie po restarcie pozostawiło jeden wpis.

## Powtórzenie

W kopii gałęzi wicedyrektor/rc29 w tym katalogu, Node 24.22.3. Zachowaj oryginalne dowody przed nowym przebiegiem, który nadpisze CSV i JSON. Liczba odpowiedzi w chwili awarii może się zmienić.

```sh
node verify.mjs
node devices.mjs
node run.mjs
node verify.mjs
```

[Przebieg](run.log) · [Operacje podczas awarii](ledger.csv) · [Fale HTTP](summary.json) · [Czasy](requests.csv) · [Dwie sesje i zerwanie odpowiedzi](devices.log)

CSV obejmuje fale mierzone przez tester. Pomija logowania, sterowanie procesem oraz indywidualnie wysyłane raporty w wariancie szeregowym. Sprawdzenia treści wykonywane są w run.mjs. verify.mjs kontroluje spójność dowodów. Próba dotyczy procesu serwera, nie zaniku zasilania ani awarii całego hosta. Nie stanowi nominacji ani odbioru wydania.
