# Wiesław, opcjonalny pomocnik One

THE REAL WIESŁAW • Cloud III • laboratorium • integruje wyłącznie Klaudiusz I

One działa w całości bez Wiesława. Każda osoba włącza go sama i może go wyłączyć w dowolnej chwili, także słowami „wyłącz się”.

## Uruchomienie

| Chcę | Jak |
|---|---|
| Zobaczyć i porozmawiać na Windows | `Start-Wieslaw.cmd`, potem wybór 1, 2 albo 3 |
| Podłączyć do One | [INTEGRACJA.md](INTEGRACJA.md) |
| Uruchomić samą usługę | `node pomocnik/usluga.mjs <gniazdo> --katalog <folder>` |
| Złożyć pakiet Windows | `node pomocnik/pakiet.mjs <nowy-katalog>` |
| Powtórzyć próby | [ODBIOR.md](ODBIOR.md) |

Wymagany Node.js 24. Domyślnie działa symulator: bez klucza, bez internetu i bez kosztów.

## Co obowiązuje

Jeden spis jest w kodzie: `OBOWIAZUJE` w `silnik.mjs`. Usługa podaje go operacją `wersja`. Wszystko inne w `wieslaw-lab` zostaje tylko do regresji.

| Rola | Plik |
|---|---|
| Silnik rozmowy | `lets-talk/lab.mjs` + `dusza/umysl.mjs` |
| Sterownik audio | `one-button/sterownik.mjs` + `pomocnik/glos.mjs` |
| Pamięć | `dusza/pamiec.mjs` |
| Narzędzia sportowe | `sports-brain/most8.mjs`, kopia Cloud II `53f581b3` w `sports-brain-8/` |
| Bezpieczeństwo | straż One jest właścicielem; `ochrona-9/` może tylko podnieść poziom |
| Kontrakt z One | `towarzysz/kontrakt.mjs`, `wieslaw-towarzysz-v1` |
| Adapter One | `pomocnik/one.mjs` + `pomocnik/latka/one-1.4.7.patch` |
| Rozliczenia | `pomocnik/kasa.mjs` |

## Dokumenty

[INTEGRACJA](INTEGRACJA.md) • [Kontrakt głosu dla Astry II](KONTRAKT-GLOS.md) • [Kontrakt eskalacji](KONTRAKT-ESKALACJI.md) • [Ograniczenia](OGRANICZENIA.md) • [Ekonomia](EKONOMIA.md) • [Odbiór](ODBIOR.md)
