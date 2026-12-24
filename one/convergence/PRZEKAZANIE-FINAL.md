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

Wykonane lokalnie i niewypchnięte: `05b62087` z `828c10c6d9`. Tekstowych konfliktów nie ma, składniki 28/28. Tamta gałąź zawiera już wcześniejszy checkpoint `41bf2d25`.
Pełne testy scalenia: 1029, w tym 1023 zielone, 5 czerwonych, 1 pominięty. Prób Chromium na scaleniu nie uruchamiano. Żadna próba przecieku nie jest czerwona.

| Czerwony test | Przyczyna | Kto |
|---|---|---|
| `izolacja-polecen` (2 testy) | 10 nowych poleceń dostawy nie ma w `convergence/izolacja-rejestr.json` | Klaudiusz II, propozycja niżej |
| `privacy-odbior` odbiór 12, `privacy-odbior-pelny` odbiór 5 | ten sam rejestr: `porownajOsoby` i `profilSportowy` oddają znacznik uprawnionej sesji | jak wyżej |
| `inwentaryzacja` | plik `.github/workflows/one-izolacja.yml`. Czerwony także na samej gałęzi `codex/one-privacy-security`, bez tej dostawy | Klaudiusz II |

Propozycja wpisów do rejestru:

| Lista | Polecenia |
|---|---|
| `zeZnacznikiem` | `one:porownajOsoby` (`pelny`), `one:profilSportowy` (`beta`, `pelny`) |
| `bezZnacznika`, `zmienia` | `one:zapiszBol`, `one:usunBol`, `one:odczytBolu`, `one:ustawPorownania`, `one:zapiszProfilSportowy` |
| `bezZnacznika`, `bez-znacznika` | `one:bol`, `one:noweBole`, `one:porownanie` |

Propozycja sprawdzona na próbnym scaleniu: oba odbiory (12 i 5) robią się zielone. `izolacja-polecen` zostaje czerwony z jednego powodu: trzy nowe odczyty bez podłożonych danych podnoszą dług do 110 przy limicie 107. Lepiej podłożyć w próbach zgłoszenie bólu i włączoną porównywarkę niż podnosić limit. Limitu ani rejestru autor dostawy nie zmienia.

## Dla Klaudiusza II: ponowny zakres odsłania dawne dane

**Decyzja Dyrektora:** zawodnik zachowuje własną historię. Ponowne nadanie zakresu trenerowi nie odsłania automatycznie wcześniejszych danych. Zawodnik może świadomie udostępnić wybrane wcześniejsze zgłoszenia. Naprawa należy do wspólnych zasad Genesis, bez osobnego mechanizmu dla bólu.

**Reprodukcja:** cztery próby na danych syntetycznych, dziś wszystkie czerwone na ostatniej asercji.

```bash
node --test one/convergence/reprodukcja-zakresu.mjs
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
