# Operation One: przekazanie końcowej dostawy (24.12.2026)

Rozwój nowych funkcji jest zamrożony decyzją Dyrektora. Autor dostawy nie zaczyna kolejnych modułów i zostaje do napraw usterek z integracji i audytu.
Bez produkcji, prawdziwych danych i main.

## Dla Klaudiusza I: dostawa do wspólnego wydania

| | |
|---|---|
| Dostawa | `05b62087ae8a281e5b484a8d76ed27e79dee0a78`, gałąź `claude/sweet-hamilton-fh9lie` |
| Baza | `codex/biegamy-rc3-zlozenie` `f796a42fd0fddfb9a9e7c2f581530b960bbefd12` |
| Odbiór na dokładnym SHA dostawy | 1019 testów: 1018 zielonych, 0 czerwonych, 1 pominięty. Próby Chromium 31/31 |
| Opis, pomiary, styki, ograniczenia | `dokumenty/OPERATION-ONE.md`, `PARYTET.md`, `dokumenty/OGRANICZENIA-BETY.md` |

Commity późniejsze niż dostawa zawierają tylko ten dokument, reprodukcję i sprostowanie w projekcie zgody. Nie zmieniają kodu aplikacji.

### Próbne scalenie z `codex/one-privacy-security`

Wykonane lokalnie i niewypchnięte: ta gałąź z `e4053bc9a19b8d95adc12d48a686032458b0e366`, które zawiera już kod dostawy (`13e85d93`; `05b62087` dodaje do niego same dokumenty).
Konfliktów nie ma, składniki 28/28, testy 1031: 1030 zielonych, 0 czerwonych, 1 pominięty. Prób Chromium na scaleniu nie uruchamiano, należą do odbioru wspólnego wydania.

Wcześniejsza głowa `828c10c6` nie pasuje do dostawy: jej rejestr izolacji nie zna 10 nowych poleceń. Do złożenia brać `e4053bc9` albo nowszą.

## Dla Klaudiusza II: ponowny zakres odsłania dawne dane

**Decyzja Dyrektora:** zawodnik zachowuje własną historię. Ponowne nadanie zakresu trenerowi nie odsłania automatycznie wcześniejszych danych. Zawodnik może świadomie udostępnić wybrane wcześniejsze zgłoszenia. Naprawa należy do wspólnych zasad Genesis, bez osobnego mechanizmu dla bólu.

**Reprodukcja:** cztery próby na danych syntetycznych, dziś wszystkie czerwone na ostatniej asercji.

```bash
node --test one/zakres-ponowny.test.mjs      # po naprawie w Genesis plik przeniesiony do zestawu, wszystkie cztery próby zielone (Klaudiusz II)
```

Kroki: zawodnik zapisuje dane i pokazuje je trenerowi, cofa sam jeden zakres (trener nie widzi nic), daje ten sam zakres ponownie, a trener znów widzi dane sprzed cofnięcia.

| Zakres | Ponowny zakres odsłania dawne dane |
|---|---|
| `bol` | tak |
| `odczucia` | tak |
| `zywienie` | tak (w Becie wgląd trenera jest dziś zamknięty treścią zgody) |
| `tetno` | tak |
| `regeneracja` | nie sprawdzano: trener nie ma dziś polecenia, które czyta te dane |

**Przyczyna:** `genesis/most-one.mjs`, `daneOne`, liczy `a.okresy` tylko dla `ZAKRESY_TRENERSKIE`, czyli planu i treningów. Zakresy zdrowotne sprawdzamy wyłącznie jako „jest dziś albo nie ma”. Adres `odbiorcaOceny` w `platforma.mjs`, z którego korzystają ból i odczucia, zawiera okres samej zgody na treningi. Tętno i żywienie nie mają żadnego adresu.

**Czego naprawa powinna dopilnować:**

1. Cofnięcie i ponowne nadanie działa tak samo dla każdego zakresu zdrowotnego, także po restarcie i przy zmianie trenera.
2. Zawodnik nadal widzi całą swoją historię.
3. Ból: zgłoszenie da się pokazać na nowo. `zapiszBol` z zaznaczonym `dlaTrenera` i bez zmiany treści tworzy nową wersję, gdy zmienił się adres `dla`, więc po naprawie adresu wystarczy istniejący przycisk. Starsze wersje pozostają ukryte.
4. Cofnięcie jednego zakresu nie zamyka danych z innego.
5. Dane zapisane przed naprawą mają stary adres. Po aktualizacji mają być raczej zamknięte niż odsłonięte.

**Do rozstrzygnięcia:** `convergence-fit.test.mjs` („trener dostaje okrążenia przycięte do zgód”) oczekuje, że pierwsze nadanie zakresu `tetno` pokaże tętno z biegów wcześniejszych. Decyzja mówi o ponownym nadaniu. Czy pierwsze nadanie ma zachowywać się inaczej?

**Projekt zgody „Ból i dyskomfort”** (`PROJEKT-ZGODY-BOL.md`) pozostaje nieaktywny do konsultacji prawnej. Rozdziału nie ma w `dokumenty/ZGODY-ZDROWIE.md`, więc zapis bólu w Becie odpowiada 428.

## Dwie ostatnie poprawki (25.12.2026, Klaudiusz III)

Dla Klaudiusza I i Klaudiusza II. Gałąź `claude/sweet-hamilton-fh9lie` zawiera wspólne wydanie `56d0ecc9` i poprawki na nim, więc scala się bez konfliktów.

**1. Próba `historia`.** Przyczyna: dane próbne liczyły „60 i 61 dni temu” jako wielokrotność 24 godzin. 25.10.2026 doba ma 25 godzin. Przy starcie między 0:00 a 1:00 oba biegi wypadały tego samego dnia, a przy trzech zapisach One słusznie nie podpowiada, który zostawić. Produkt działał prawidłowo. Klaudiusz I doszedł do tego samego i przyjąłem jego kotwicę danych. Doszło jedno: próba rusza w czterech stałych chwilach (zwykłe południe, noc po zmianie czasu, przełom roku, przełom miesiąca), bo same dane przestałyby się wczytywać około maja 2027. Zegar podaje `convergence/zegar-proby.mjs`. Asercje bez zmian.

**2. Czas zapisu posiłku.** Kolumna `zdarzenia.zapisano`, zegar serwera, granica co do chwili, edycja jej nie przesuwa. Pełna tabela: `CYKL-ZGODY.md`, ostatni rozdział. Zmienione wobec wspólnego wydania:

- `widoczneOd` ma postać `{chwila,dzien}`,
- dnia zgody nie porównujemy z celem, bo trener może znać go częściowo (jedna asercja w `pierwsze-nadanie.test.mjs` zmieniona z tego powodu),
- posiłki zapisane przed aktualizacją bazy są dla trenera zakryte.

**3. Puste dni u trenera.** Ekran „Dieta zawodnika” podaje chwilę początku zgody i mówi, że pusty dzień sprzed niej nie oznacza dnia bez jedzenia. Nie zdradza, czy coś w nim jest.

**Mutacje tych zmian** (na `5d6277a7`, osobna kopia repozytorium): `convergence/mutacje-zgod.mjs 97-102` wykryte 6 z 6, `mutacje-wspolne.mjs 106-106` i `223-225` wykryte 4 z 4. Wszystkie 230 wzorców wspólnej listy nadal trafia w kod. Pełnych list nie powtarzano.

Dalsze zmiany wyglądu i strony publiczne: `PRZEKAZANIE-SIGNATURE.md`.
