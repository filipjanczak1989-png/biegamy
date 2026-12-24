# Gałąź `codex/biegamy-run-prywatnosc-ai`: rozliczenie czterech uwag i podział zakresu (Privacy Shield II, pkt 2)

Stan gałęzi: commit `fae7579ae8dcd476030aceeac94ccafb355132c8`, jeden commit ponad `main` (`81b6d79`). Sprawdzałem ją w osobnym katalogu roboczym, bez zmian w niej samej.

## Co zmierzyłem na tej gałęzi

| Sprawdzenie | Wynik |
|---|---|
| `node tools/bramka-ai.js` | 21 miejsc na liście, żadnego poza nią |
| `node tools/bramka-ai.js --samokontrola` | 5 celowych naruszeń, każde złapane |
| `tests/blizna-645`, `646` | 17 z 17 |
| pełna suita | 4960 z 4965, 2 pominięte, 3 czerwone: te same trzy co na czystym `main` w moim środowisku (brak rsync, Node 22, katalog `_dane`) |
| `node tools/ai-co-wychodzi.js` (co faktycznie idzie do modelu bez zgody) | raport, brief, plan, przepis: żadnego pola o zdrowiu ani danych osoby; zrzut treningu i zdjęcie posiłku: odpowiedź 403, zero żądań do AI |
| próbne scalenie z gałęzią pierwszego Klaudiusza i z moją | bez konfliktów w każdej parze |
| wszystkie trzy gałęzie scalone próbnie w jednym katalogu (nic nie wypchnięte) | bramka prywatności, bramka AI i testy trzech gałęzi (638 do 646, 650 do 657) zielone, po jednej poprawce opisanej niżej |

Wniosek: gałąź robi to, co deklaruje, i zamyka ustalenie A1 z raportu (dane o zdrowiu do AI bez zgody).

## Cztery uwagi

**A2. Brakujący dokument. Potwierdzone, do poprawy na tamtej gałęzi.**
`_shared/ai-zgody.mjs` odsyła do `docs/prywatnosc-ai-2026-12-24.md`, a pliku w commicie nie ma. Poprawka: dodać ten dokument albo zmienić odsyłacz na `docs/prywatnosc/rejestr-zgod.md` (rejestr numerów jest na mojej gałęzi i obejmuje numery 6 i 7). Nie poprawiałem, bo to nie moja gałąź.

**A3. Puste listy wersji zgód. Zamierzone, ale ma skutek dla użytkowników, który trzeba zaplanować.**
Dopóki tekstów zgód nr 6 i 7 nie zatwierdzi prawnik, po scaleniu:

- raport, brief i plan powstają bez tętna, samopoczucia, snu, bólu, komentarzy i rozmów (trener dostanie uboższe raporty),
- **odczyt zrzutu treningu i rozpoznawanie posiłku ze zdjęcia przestają działać dla wszystkich** (odpowiedź 403), bo obraz bez zgody nie wychodzi wcale.

To jest poprawne i bezpieczne, tylko nie może być niespodzianką. Trzy drogi do decyzji Dyrektora: (1) scalić od razu i przyjąć przerwę w tych dwóch funkcjach do czasu kart zgody; (2) scalić razem z kartami zgody nr 6 i 7 po zatwierdzeniu tekstów; (3) scalić od razu, a kartę nr 7 dla zdjęć potraktować priorytetowo, bo zawodnik sam wysyła zdjęcie i zgoda jest tu prosta. Rekomenduję (3): A1 jest krytyczne, a przerwa dotyczy dwóch wygodnych funkcji, nie rdzenia aplikacji.

**A4. Miejsca „obok bramy”. Rozliczone czytaniem kodu, bez zastrzeżeń poza jednym dopiskiem.**

- Okienko: jedyne narzędzie, które czyta samopoczucie z treningów, to `moja_forma`, a ono jest na liście `SAMA_KARTA`: model dostaje tylko informację „odpowiedź jest na karcie”. Pozostałe narzędzia czytają dystans, czas i tempo. Pytania o zdrowie router zatrzymuje stałym zdaniem przed modelem i siecią, a w dzienniku zostaje sam znacznik. Wcześniejsze pytania o zdrowie nie idą jako tło rozmowy.
- Czesław (`czeslaw/index.ts`): pytanie wpisane albo wypowiedziane przez trenera lub testera, bez danych z bazy.
- Głos Czesława: tylko zdania z listy gotowych kwestii; odpowiedzi o konkretnych osobach nie są wysyłane do syntezy.
- Analiza Czesława: własne sprawdzenie zgód 1 i 2.
- Dopisek: uzasadnienia w `DRZWI` to opisy. Dla Okienka warto mieć jeden test, który przepuszcza przez `dlaModelu` wynik każdego narzędzia i sprawdza bramowym `poleZdrowia`, że nic nie zostało. Wtedy nowe narzędzie czytające tętno zaczerwieni test, a nie zależy od pamięci autora.

**A5. Konflikty plików. Brak.**
Gałąź zmienia `trener.html`, `nutrition.html`, `kalendarz.html`, sześć funkcji Edge i pliki Okienka. Gałęzie pierwszego Klaudiusza zmieniają `zawodnik.html`, `sw.js`, `intervals-sync`, `intervals-webhook`, `_shared/kolizja-importu.mjs`. Moja gałąź dodaje wyłącznie nowe pliki. Żaden plik nie występuje w dwóch gałęziach. Próbne scalenie każdej pary przechodzi bez konfliktu.

## Co wyszło przy próbnym scaleniu trzech gałęzi

Tekstowo konfliktów nie ma, ale przy pierwszej próbie bramka AI zaczerwieniła się na moim pliku: `tools/bramka-prywatnosc.js` miał w sobie listę zewnętrznych adresów, w tym adresy dostawców AI, a bramka AI szuka takich adresów w plikach kodu i traktuje je jako wywołanie spoza listy. Bramka miała rację co do zasady, więc poprawiłem swoją stronę: lista adresów jest teraz plikiem danych `tools/prywatnosc-hosty.json`, a w kodzie bramki prywatności nie ma żadnego adresu dostawcy. Po poprawce scalone drzewo przechodzi obie bramki z samokontrolą. Bez tej próby wyszłoby to dopiero na `main`.

## Jedna rzecz nowa, wynikająca z Fazy II

Brama AI pyta o zgodę nr 6 („można wysłać do modelu”). Wgląd trenera w dane o zdrowiu to zgoda nr 4 („człowiek może zobaczyć”). Raport dla trenera z danymi o zdrowiu wymaga obu. Dziś brama zna tylko nr 6. Po scaleniu obu gałęzi warunek „ze zdrowiem” w raporcie, briefie i planie powinien brzmieć: zgoda 6 **i** zgoda 4. To jedna zmiana w miejscu, gdzie brama wybiera zakres; opis w `zgoda-trenera-projekt.md`.

## Podział zakresu z pierwszym Klaudiuszem

Nie mam kanału rozmowy z pierwszym Klaudiuszem ani z autorem bramy AI; widzę tylko ich gałęzie. Poniżej propozycja podziału wynikająca z tego, co każdy już zmienił. Proszę o przekazanie jej dalej; jeśli pierwszy Klaudiusz odpowie w swoim dokumencie albo przez Dyrektora, dopasuję się.

| Obszar | Właściciel | Pliki | Numery |
|---|---|---|---|
| Integralność treningów, import, powtórki | pierwszy Klaudiusz, gałęzie `codex/biegamy-run-k2`, `-k2-skala`, `-powtorki` | `intervals-sync`, `intervals-webhook`, `_shared/kolizja-importu.mjs`, `zawodnik.html`, `sw.js`, `js/powtorki.mjs`, `js/odznaki-akcji.mjs`, `tools/lokalny-postgres.cjs` | migracja 20261285, blizny 638 do 643 |
| Brama AI | gałąź `codex/biegamy-run-prywatnosc-ai` | sześć funkcji Edge z AI, pliki Okienka, `_shared/ai-*.mjs`, `trener.html`, `nutrition.html`, `kalendarz.html`, `tools/bramka-ai.js` | blizny 645, 646; zgody nr 6 i 7 |
| Prywatność: usuwanie, zgoda trenera, eksport, retencja, akcje | ja, gałąź `codex/biegamy-privacy-shield` | tylko nowe pliki: migracje, `tools/bramka-prywatnosc.js`, `js/zgoda-trenera.mjs`, `js/eksport-danych.mjs`, testy, `docs/prywatnosc/` | migracje 20261290 do 20261294, blizny 650 do 657; zgoda nr 4 |

Miejsca styku i propozycja, kto co robi:

1. **`delete_my_account`.** Migracja 20261285 (powtórki) nie zmienia tej funkcji: tabela `powtorki_decyzje` wisi kaskadą na `training_logs`, które funkcja kasuje. Sprawdziłem moją bramką na próbnie scalonym drzewie: przechodzi. Zasada na przyszłość: nowa tabela wskazująca na osobę musi trafić do `delete_my_account` albo na listę wyjątków w `tools/bramka-prywatnosc.js`; bramka zatrzyma CI, jeśli nie.
2. **Lokalny PostgreSQL w testach.** Pierwszy Klaudiusz ma `tools/lokalny-postgres.cjs`, ja mam bliźniaczy `tests/_pg-lokalny.js` (osobny plik, żeby nie tworzyć konfliktu). Po scaleniu obu gałęzi zostaje jeden: proponuję jego, a ja przepinam swoje testy.
3. **`sw.js` i `zawodnik.html`.** Niczego tam nie zmieniam. Podpięcie karty zgody i eksportu wymaga wpisu w `sw.js`; zrobię to dopiero po scaleniu jego gałęzi, na jej stanie.
4. **`trener.html`.** Etap „kolumny zdrowotne w treningach” ze zgody trenera dotyka tego pliku. Robię go dopiero po scaleniu bramy AI.
5. **Kolejność scalania, którą proponuję Dyrektorowi:** najpierw gałęzie pierwszego Klaudiusza (naprawy importu), potem brama AI (zamyka A1), potem Privacy Shield. Moja gałąź nie zależy od pozostałych i nie blokuje ich.
6. **Numery.** Migracje 20261286 do 20261289 zostawiam wolne dla pierwszego Klaudiusza. Blizny 644, 647 do 649 wolne.

Czego pierwszy Klaudiusz może potrzebować ode mnie: jeśli naprawa importu kiedykolwiek zapisuje kopię treningu poza `training_logs` (jak kopia w `powtorki_decyzje`), ta kopia zawiera tętno i musi znikać z kontem. Dziś znika kaskadą; proszę o utrzymanie tej zasady.
