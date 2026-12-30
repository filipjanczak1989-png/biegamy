# Zasady pracy zespołu

## Kto za co odpowiada

| Osoba | Obszar | Pliki, w których decyduje |
|---|---|---|
| Klaudiusz I | architektura, integracja, wydania, hosting, ten katalog | `serwer.mjs`, `panel.mjs`, `klub.mjs`, `platforma.mjs`, `hosting/`, `genesis/`, `convergence/`, `koordynacja/` |
| Klaudiusz II | rozmowa Wiesława | `czeslaw/`, `human/` |
| Klaudiusz III | dziennik, plan, forma, analiza, trener | `widok-treningow.mjs`, `widok-planu.mjs`, `warsztat.mjs`, `forma*.mjs` |
| Klaudiusz IV | Studio OS i kluby | `studio/` |
| Klaudiusz V | postać i animacja Wiesława | `postac/`, paczka postaci |
| Astra Cloud I | automatyzacja prób i wydań | `.github/workflows/one-*.yml`, `convergence/proby.mjs` |
| Astra Cloud II | ekrany codzienne, język, dostępność | `pierwsze.mjs`, `design3/`, `heritage/wspolny.mjs` |
| Astra Cloud III | telefon, aktualizacje, praca bez sieci, World, Mirror | `alpha/mobile/`, `convergence/pwa.mjs`, `world/`, `mirror/` |
| Astra Cloud IV (Janusz) | niezależny odbiór | własna gałąź, nic w `one/` |
| Astra Lokalna | Windows, Centrum, dwa telefony, odsłuch | `one/delivery` na własnej gałęzi |
| Wicedyrektor | drugie spojrzenie, przegląd zmian na GitHubie, strategia | komentarz do wydania |
| Filip i Kasia | decyzje, prawdziwe używanie | |

Zmiana w cudzym pliku wymaga wiersza w `TASKS.md` z nazwą pliku i właściciela. Dwie osoby nie pracują naraz na jednym pliku.

## Jedna informacja, jedno miejsce

`STAN.md` mówi, gdzie jesteśmy. `REJESTR-WYDAN.json` mówi, które wydanie uruchamiać. `TASKS.md` mówi, kto co robi i od czego zależy. `KNOWN-ISSUES.md` mówi, co jest zepsute. Raport, który powtarza te dane w nowym pliku, nie powstaje. Dyrektor czyta tylko `STAN.md`.

## Gałęzie

- `codex/claudius-master-integration`: jedyna gałąź wspólna. Zapisuje na niej wyłącznie Klaudiusz I.
- Praca: `<osoba>/<numer zadania>-<słowo>`, od numeru podanego w zadaniu. Jedno zadanie, jedna gałąź, najwyżej kilka dni.
- Zamrożone wydania i cudze gałęzie są nietykalne. Bez force push. Kasowanie starych gałęzi tylko za zgodą Dyrektora.

## Radar Czesława

Zanim napiszemy nowy mechanizm, sprawdzamy, czy ktoś już go nie zrobił. Najpierw nasze repozytorium, bo połowa odpowiedzi leży u nas, potem gotowe projekty. Autor zadania odpowiada na pięć pytań w opisie dostawy:

1. Czy mamy to już w One albo na gałęzi innej osoby?
2. Czy licencja pozwala na płatny produkt? Osobno: kod, dane, zdjęcia, wagi modelu i materiał, na którym model uczono.
3. Czy działa bez sieci i bez wysyłania danych osób? Kto to utrzymuje i kiedy ostatnio wydał wersję?
4. Ile waży i ile pamięci bierze na naszym najsłabszym sprzęcie?
5. Jak to wyjąć bez utraty danych?

Odpowiedzi trafiają do `zewnetrzne.json`, a `node one/koordynacja/laboratorium.mjs` robi z nich `ZEWNETRZNE.md`. Pozycja bez kompletu nie wchodzi. Nowa technologia działa za przełącznikiem `BM_LAB_…`, domyślnie wyłączonym, tylko w laboratorium i na danych zmyślonych. „Brak zgodności licencji” i „nie wiem” znaczą to samo: nie włączamy.

## Warunki przed włączeniem

1. Zadanie istnieje w `TASKS.md`, a gałąź wychodzi z numeru, który tam stoi.
2. Test pokazuje błąd bez poprawki i przechodzi z poprawką.
3. `node one/przygotuj.mjs` bez błędów, testy zmienionego modułu zielone, `wzorce-usterek.test.mjs` zielony.
4. Opis podaje pliki wspólne, których dotyka zmiana, i sposób wycofania.
5. Nowe polecenie serwera ma wpis w rejestrach izolacji i uprawnień. Nowe dane osoby są w mapie danych i w projekcie polityki.

Brak któregokolwiek punktu oznacza odesłanie, a nie poprawianie za autora. Wyjątek to usterka P0 i P1.

## Wydanie

1. Integrator włącza zadania, podnosi `version` i `sequence` w `alpha/mobile/wydanie.json`, zapisuje commit. To jest zamrożony numer kandydata.
2. Pełne próby na tym numerze: testy, wszystkie próby w oknie, przesunięte godziny, celowe usterki, Windows.
3. Osobny commit wpisuje kandydata do `REJESTR-WYDAN.json`. Astra Cloud IV odbiera ten numer własnymi narzędziami.
4. PASS od Astry IV: stan `dopuszczone`, pole `biezace`. BLOCK: stan `odrzucone`, a integrator otwiera zadania.
5. Astra Lokalna uruchamia w Centrum to, co wskazuje `biezace`. Test na telefonach dotyczy tylko tego numeru.

Zgodny numer mówi tylko, co jest uruchomione. O rzeczywistych danych decyduje `node one/koordynacja/dopuszczenie.mjs dane <numer>`: potrzebny jest niezależny odbiór, brak otwartych blokad i zapisana zgoda Dyrektora z datą i zakresem.

Wynik przypisany do innego numeru jest nieważny. Skończony skrypt nie jest wynikiem PASS. Autor poprawki nie zamyka jej odbioru.

## Powrót do poprzedniej wersji

Powrót to nowe wydanie: ten sam kod, wyższa sekwencja, znacznik `rollback`. Numeru nie cofamy, bo telefon przyjmuje tylko wyższą sekwencję.

1. `node one/koordynacja/dopuszczenie.mjs manifest <numer poprzedniego>` wypisuje gotowy opis. Zapisz go jako `one/alpha/mobile/wydanie.json` na gałęzi wychodzącej z tamtego numeru i zrób commit. To jest nowy numer.
2. Na mojej gałęzi: `node one/koordynacja/dopuszczenie.mjs powrot <numer poprzedniego> <nowy numer> <powód>`. Polecenie odmawia, gdy zmieniło się cokolwiek poza opisem albo gdy tamto wydanie nie przeszło odbioru. Wpis staje na początku listy, a wycofane wydanie zostaje z powodem.
3. `node one/koordynacja/wydanie.mjs`, potem commit rejestru.

- Osobista Alfa: zmieniają się pliki aplikacji, a baza zostaje. Wydanie z migracją bazy nie ma takiego powrotu i musi to mieć napisane w rejestrze.
- Serwer: `one/hosting/VPS.md`, wymiana wydania z kopią baz tuż przed zmianą.

## Gdy przepadnie środowisko

1. Pobierz `codex/claudius-master-integration` i przeczytaj `STAN.md`, `TASKS.md` oraz rejestr wydań.
2. `git worktree add --detach <katalog> <numer z rejestru>`, `node one/instaluj.mjs`, `node one/przygotuj.mjs`.
3. Praca bez commita jest stracona, więc checkpoint na własnej gałęzi powstaje po każdym etapie i przed każdą próbą dłuższą niż kwadrans.
4. Klucze, bazy i profile telefonów nie leżą w repozytorium. Ma je Astra Lokalna i ich kopia jest jej obowiązkiem.
