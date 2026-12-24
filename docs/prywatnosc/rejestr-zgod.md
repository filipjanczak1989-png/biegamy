# Rejestr numerów zgód (tabela `zgody`, migracja 20261280)

Tabela przyjmuje numery 1 do 7. Jeden numer ma jedno znaczenie na zawsze. Nowy tekst tej samej zgody to nowa wersja, nie nowy numer.

| Nr | Znaczenie | Wersje tekstu | Kto zapisuje | Kto sprawdza | Stan |
|---|---|---|---|---|---|
| 1 | dane o zdrowiu w Analizie Czesława | `analiza-czeslawa-1` | karta „Analiza Czesława” (`js/zgoda-analizy.mjs`) | `czeslaw-analiza` | na produkcji |
| 2 | AI z danymi o zdrowiu w Analizie Czesława | `analiza-czeslawa-1` (jedno kliknięcie z nr 1) | jak wyżej | jak wyżej | na produkcji |
| 3 | wolny. Propozycja: dane o zdrowiu w dzienniku (tętno, sen, odczucia, ból) przy pierwszym użyciu | | | | do decyzji prawnika, czy potrzebna |
| 4 | wgląd trenera w dane o zdrowiu | `trener-zdrowie-1` (szkic, niezatwierdzony) | karta `js/zgoda-trenera.mjs` | `trener_ma_zgode_zdrowie` w regułach bazy, `ma_zgode(konto, 4)` w funkcjach Edge | gałąź `codex/biegamy-privacy-shield`, nie na produkcji |
| 5 | wolny | | | | |
| 6 | AI: raporty, briefy i plany trenera | lista pusta do zatwierdzenia tekstu | karty jeszcze nie ma | brama AI (`_shared/ai-brama.mjs`) | gałąź `codex/biegamy-run-prywatnosc-ai`, nie na produkcji |
| 7 | AI: zrzut treningu, zdjęcie albo opis posiłku | lista pusta do zatwierdzenia tekstu | karty jeszcze nie ma | brama AI | jak wyżej |

Uwagi:

- Komentarz w 20261280 rezerwował numery 3 do 7 „dla 627a/b/c”. W kodzie na `main` nikt ich nie używa (sprawdzone 24.12.2026). Migracja 20261291 dodatkowo sprawdza na bazie, że numer 4 nie jest zajęty przez inną wersję niż `trener-zdrowie-*`, i w razie czego odmawia.
- Zgody 4 i 6 to dwie różne rzeczy i obie są potrzebne: 4 pozwala **człowiekowi** (trenerowi) zobaczyć dane, 6 pozwala wysłać je do **modelu AI**, gdy trener generuje raport. Raport z danymi o zdrowiu dla trenera wymaga obu.
- Zgody spoza tabeli (ankieta startowa, flagi żywienia dla trenera, pokazywanie tras) są opisane w `do-konsultacji-prawnej-2026-12-24.md`, część 4.
- Kto dodaje numer albo wersję, dopisuje wiersz tutaj w tym samym commicie.
