# Integracja z One 1.4.7

Sprawdzone na One `add8fc5caa146801bdcacdcfcb502570959243de` w odizolowanej kopii. Do gałęzi One niczego nie wysłałem.

## Łatka

`latka/one-1.4.7.patch`, trzy pliki:

| Plik | Zmiana | Po co |
|---|---|---|
| `one/serwer.mjs` | blok po starcie Wiesława, działa tylko przy ustawionym `BM_POMOCNIK` | dokłada pomocnika; usunięcie konta w One usuwa jego pamięć |
| `one/klub.mjs` | `ochronaPomocnika: {stan, podnies}` | pomocnik może podnieść ochronę; zamknąć jej nie może |
| `one/czeslaw/silnik.mjs` | parametr `ulotna` | One nie zapisuje drugi raz słów rozmowy z pomocnikiem |

Gotowa kopia One z łatką (niczego nie zmienia w repozytorium):

```bash
node wieslaw-lab/pomocnik/przygotuj-one.mjs <nowy-katalog>
```

`tozsamosc.podlaczOdejscie` trzyma jedną funkcję, więc łatka woła w niej także dotychczasowe `przedUsunieciem`. Jeśli dojdzie trzeci użytkownik, trzeba je połączyć w tym samym miejscu.

## Ustawienia One

| Zmienna | Znaczenie |
|---|---|
| `BM_POMOCNIK` | pełna ścieżka do `pomocnik/one.mjs`; brak = One bez pomocnika |
| `BM_POMOCNIK_GNIAZDO` | gniazdo usługi; na Windows `\\.\pipe\biegamy-wieslaw` |
| `BM_POMOCNIK_PLIK` | mały plik z wyborem osób, poza bazami One |

Wiesław z reguł One (`wieslaw: true`) musi być włączony, bo pomocnik jest nakładką na niego. Usługa startuje osobno, na Windows przez `Usluga-dla-One.cmd`. Kolejność startu nie ma znaczenia.

## Jedna wypowiedź

1. Reguły One: zdrowie, granice, propozycje zmian.
2. One rozstrzygnęło, trwa ochrona albo osoba nie włączyła pomocnika: odpowiada One.
3. W pozostałych przypadkach odpowiada pomocnik.
4. Przy każdej awarii pomocnika człowiek widzi odpowiedź One z kroku 1.

Trener, właściciel, lustro, studio i World zawsze dostają samo One.

## Polecenia dla ekranu

Wszystkie działają sesją zawodnika i tylko dla niego.

| Polecenie | Treść | Wynik |
|---|---|---|
| `czeslawPomocnikStan` | `{}` | włączony, dostępny, zgody, ochrona, komunikat drugiego czytnika |
| `czeslawPomocnikUstaw` | `wlaczony`, `model`, `ochrona`, `trwala`, `kontekst`, `sport` (tak/nie); `pamiec: "usun"` razem z `wlaczony: false` | nowy stan |
| `czeslawPomocnikPamiec` | `{}` albo `{przywroc: id}` | wykaz tego, co Wiesław pamięta, i kosz |
| `czeslawPomocnikPamiecUsun` | `{id}` albo `{wszystko: true}`, zawsze z `potwierdzam: true` | `usunieto` albo `czeka` |
| `czeslawPomocnikPrzerwij` | `{}` | przerywa odpowiedź w drodze |

Odpowiedź polecenia `czeslaw` ma dodatkowe pole `pomocnik: {odpowiada: "one" | "pomocnik", wynik, stan, powod}`.

**Pięć zgód jest osobnych:** rozmowa z modelem (`model`), drugi czytnik zdrowia (`ochrona`), pamięć trwała (`trwala`), wspomnienia w rozmowie z modelem (`kontekst`), dane treningowe w rozmowie z modelem (`sport`). Ekran musi je opisać i pokazać osobno.

## Włączenie i wyłączenie

- **Osoba:** `czeslawPomocnikUstaw {wlaczony: true}` albo `false`. Wyłączenie działa od razu, także w połowie odpowiedzi. Pamięć zostaje, chyba że osoba wybierze jej usunięcie.
- **Po restarcie One** wybór zostaje, a zgody na model i drugi czytnik trzeba wyrazić ponownie.
- **Całe AI:** `node pomocnik/operator.mjs <gniazdo> ai wylacz`. Wiesław odpowiada wtedy tylko lokalnie. Zostaje po restarcie.
- **Cały pomocnik:** zatrzymanie usługi. One odpowiada samo.

## Wycofanie

1. Usuń `BM_POMOCNIK` i uruchom One ponownie. To wystarcza: bez tej zmiennej blok łatki się nie wykonuje.
2. Zatrzymaj usługę.
3. Jeśli kod ma wrócić do poprzedniego stanu: `git apply -R latka/one-1.4.7.patch`.

Bazy One nie zmieniają się przy włączeniu, więc nie ma czego cofać. Dane pomocnika leżą w jego własnym katalogu. **Przed skasowaniem tego katalogu zakończ zaległe usunięcia kont**, albo skasuj go w całości.

## Żywy model

Wymaga osobnej zgody Filipa. Dziś wyłączony. Usługa odmówi startu z `--live` bez `WIESLAW_LAB_PLATNE=tak-place` i klucza w środowisku procesu. Klucz nie trafia do pliku, One ani przeglądarki. Drugi czytnik wymaga dodatkowo `WIESLAW_CZYTNIK=tak`. Limity: [EKONOMIA.md](EKONOMIA.md).
