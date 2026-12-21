# Genesis · wspólna tożsamość BiegaMy One

Fundament na gałęzi `codex/biegamy-genesis-foundation`, baza `9a166b78` (integracja One). Wyłącznie dane syntetyczne, bez połączenia z produkcją i bez zmian w plikach One oraz Heritage.

## Co jest

| Plik | Zakres |
|---|---|
| `zdarzenia.mjs` | Wspólny kontrakt zdarzeń: stała koperta, zamknięty katalog 12 typów, dziennik dopisywany z łańcuchem skrótów |
| `genesis.mjs` | Konta, organizacje, role, relacje zawodnik–trener, wersjonowane zgody, decyzja `moze`, historia członkostwa, rewizja dostępu |
| `zrodla.mjs` | Mapa autorytatywnych źródeł danych dla Genesis, One i Heritage |
| `migracja.mjs` | Próbna migracja rekordów syntetycznych z One i laboratorium Heritage |
| `most-one.mjs` | Most do platformy One: dane One odtwarzane z Genesis oraz straż sesji wiążąca sesję z rewizją konta i zakresami zgód |
| `mutacje.mjs` | 29 mutacji reguł, wszystkie muszą być wykryte przez testy |

## Zasady modelu

- Jedno konto ma dowolnie wiele ról w dowolnie wielu organizacjach. Rola `operator` istnieje tylko w organizacji `platforma`.
- Każda zmiana to jedno lub kilka zdarzeń i projekcja w jednej transakcji SQLite. Projekcje są funkcją dziennika: `odtworz()` buduje je od zera i porównuje z bieżącymi.
- Zgody udziela wyłącznie zawodnik, osobno dla zakresów `plan`, `treningi`, `tetno`, `odczucia`, `zywienie`, `wizyty`, ze wskazaniem wersji tekstu. Każde udzielenie i cofnięcie to nowa wersja.
- Koniec relacji lub utrata roli cofa zależne zgody. Przywrócenie roli lub relacji niczego nie wskrzesza.
- Rola zarządcza (właściciel, administrator, operator) nie daje wglądu w dane sportowe zawodnika.
- Każda zmiana dostępu podnosi `rewizja` konta po obu stronach. Sesja One ma wiązać się z tą wartością przy logowaniu.
- Klucz ponowienia: ta sama operacja jest obojętna, inna treść pod tym samym kluczem zwraca 409.

## Decyzje do podjęcia przez właściciela produktu

1. Mapa źródeł oznacza sześć domen jako `proponowane`: skrzynka, cele, społeczność, odznaki, wyzwania, dobroczynność. Dziś One i Heritage trzymają je równolegle.
2. Dane One mają organizację `klub` bez właściciela oraz zawodnika `f1` przypisanego do konta bez roli trenera. Migracja tego nie zgaduje: pomija rekord z powodem albo przyjmuje jawną decyzję operatora.
3. Pojedyncza flaga `zgoda` z One jest przenoszona jako zgoda na wszystkie sześć zakresów z tekstem `one-zgoda-trener-v1`.

## Uruchomienie

```bash
node one/instaluj.mjs
node --test one/genesis-*.test.mjs
node one/genesis/mutacje.mjs
```

Wymaga Node 24.12.0 i strefy Europe/Warsaw, jak reszta One.

## Czego jeszcze nie ma

Logowania (zostaje w One), trasy HTTP, podłączenia do Heritage, prawdziwych danych, usuwania kont i retencji. Most działa obok One: `serwer.mjs` nadal tworzy platformę z `dane.mjs`. Podłączenie wymaga jednej zmiany po stronie integracji One: budowania danych przez `daneOne` i kierowania żądań przez `straz`.

## Ograniczenia mostu

- One zna jednego trenera i jedną flagę zgody na zawodnika. Dwóch trenerów w Genesis zatrzymuje `daneOne` z kodem 409.
- Flaga `zgoda` w danych One odpowiada zakresowi `treningi`. Zakres `plan` egzekwuje dopiero straż sesji.
- Dane One są migawką. Po zmianie w Genesis straż zamyka sesję, a nową platformę trzeba zbudować z aktualnych danych.
