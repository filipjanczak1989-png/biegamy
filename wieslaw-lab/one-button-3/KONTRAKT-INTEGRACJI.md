# Kontrakt integracji • ONE BUTTON III dla Klaudiusza I

Integracja pozostaje wyłącznie u Klaudiusza I. Niczego we wspólnym produkcie, `main` ani zamrożonym 1.4.5 nie zmieniałem. Poniżej to, co trzeba podłączyć, i to, czego nie wolno pominąć.

## 1. Co jest czym

| Część | Pliki | Zależy od |
|---|---|---|
| Charakter | `dusza/dna.mjs`, `WIESLAW-DNA.md` | niczego |
| Pamięć | `dusza/pamiec.mjs`, `dusza/tekst.mjs` | `node:sqlite` (ten sam plik bazy co pokój) |
| Dobór źródła, kontekst, diagnostyka | `dusza/umysl.mjs` | pamięć, kontrola, silnik modelu |
| Kontrola odpowiedzi modelu | `dusza/kontrola.mjs` | niczego |
| Podłączenie do pokoju | `lets-talk/lab.mjs` (opcja `soul`), `lets-talk/server.mjs` (opcja `routes`) | — |
| Widok | `one-button-3/` | sterownik z `one-button/` |

Bez opcji `soul` pokój zachowuje się jak w ONE BUTTON II. To jest droga odwrotu: jedna linia.

## 2. Zaczep w pokoju

    lab({..., soul: dusza({konfiguracja:'dluga'})})

Pokój woła duszę w dwóch miejscach, zawsze **po** ochronie zdrowotnej, STOP, alarmie, kalkulatorze i propozycjach:

1. `przed({text,voice,held})` — polecenia pamięci, lokalnie, bez modelu. Przy aktywnym alarmie przechodzi tylko zapominanie i cofnięcie zgody.
2. `odpowiedz({text,voice,detail,brief,consent,offline,readerDown,intent,sport,evidence,fallback,signal,alive,spend})` — w miejscu, w którym II wołało model. `fallback` to gotowa odpowiedź lokalna pokoju; `alive()` mówi, czy tura nie została unieważniona.

Pozostałe wywołania: `cofnietoZgode()` przy `revoke`, `zapomnijRozmowe()` przy `forget`, `przerwano()` przy `cancel`, `zamknij()` przy `finish` i po 30 minutach ciszy.

Każda odpowiedź `run()` niesie `diag` (źródło, kod, powód, użyta pamięć, rozmiar kontekstu, tokeny, koszt, tryby, zmiany pamięci, odrzucenie, poprawki stylu, czas). `diag` nie zawiera treści rozmowy poza 70-znakowymi skrótami użytych wspomnień; nie wolno go pisać do zwykłych logów.

## 3. Kolejność, której nie wolno zmienić

1. Ochrona zdrowotna i STOP (rdzeń, lokalnie).
2. Drugi czytnik, jeśli włączony; może tylko podnieść ochronę.
3. **Sprawdzenie, czy tura nadal obowiązuje** (`seen!==revision` → `{stale:true}`). To poprawka XXII-01: cofnięcie zgody, usunięcie rozmowy, STOP i przerwanie w trakcie odczytu czytnika unieważniają turę przed wysłaniem do modelu.
4. Polecenia pamięci.
5. Kalkulator, propozycje, One.
6. Dopiero potem dusza i model.
7. Kontrola bezpieczeństwa odpowiedzi; bez ponawiania.

## 4. Kontrakt pamięci

Wpis: `{id, konto, rodzaj, tresc, cytat, zrodlo, od, zmiana, poprawiono, wazneDo, stan, jawne, lokalne, uzycia}`.

- `rodzaj`: `fakt`, `zainteresowanie`, `preferencja`, `watek`, `zart`, `epizod`.
- `zrodlo`: `polecenie`, `rozmowa`, `podsumowanie`, `model`, `ekran`.
- `stan`: `aktywne`, `czeka` (sprawa wrażliwa zapisana na polecenie, do potwierdzenia na ekranie), `kosz` (10 minut).
- `lokalne`: powiedziane bez zgody na model; nie trafia do API, dopóki właściciel nie odblokuje.
- Retencja: fakt, zainteresowanie, preferencja bezterminowo; żart 365 dni; wątek 60; epizod 180; wpis wywnioskowany bez polecenia 90, odnawiany przy użyciu.
- Zdrowie nie jest zapisywane nigdy, także na polecenie. Alarmy i uprawnienia zostają w swoim magazynie.
- Usunięcie i poprawka czyszczą także epizody i listę wartości odwołanych (30 dni), żeby stara wartość nie wróciła z podsumowania.
- Klucz konta: w laboratorium nazwa profilu. W One musi to być identyfikator z uprawnionej sesji, a plik pamięci musi przejść do magazynu konta (`trwalosc/magazyn.mjs`) z jego wersjonowaniem i szyfrowaniem. Dziś plik jest jawny.

Trzy zgody, osobne i domyślnie wyłączone: `trwala`, `kontekst`, `sport`. Zgoda na rozmowę z modelem (`consent`) jest czwartą, istniejącą. `revoke` wyłącza `kontekst` i `sport` i czyści bieżącą rozmowę; `trwala` cofa się osobno i przenosi wspomnienia do kosza.

## 5. Trasa `/memory` (ekran pamięci)

`POST /memory {account, action, ...}` z tym samym tokenem i kontrolą pochodzenia co `/turn`. Nie dopisuje tury do rozmowy.

| `action` | Pola | Przy aktywnej ochronie |
|---|---|---|
| `list` | — | tak (bez danych sportowych) |
| `summary` | — → `{text, held}` | zwraca `{text:'', held:true}` |
| `consent` | `name`, `value` | tylko wyłączanie |
| `edit` | `id`, `text` | nie |
| `delete` | `id` | tak |
| `restore`, `confirm`, `share`, `finish` | `id`, `value` | nie |
| `deleteAll` | `confirm:true` | tak |
| `export` | — | tak |

## 6. Uzgodnienie z Astrą II (`3b4d114d`, `alive146`)

Nie tworzyłem drugiej twarzy ani drugiego widoku pamięci. Strona III wystawia to, czego jej `persona(root, liteButton)` i `memoryView({read, canOpen})` potrzebują:

- `data-stan` i `data-ochrona` na `body`, bez zmian nazw i wartości;
- `data-ton="zart"` ustawiane wyłącznie z rozpoznanej intencji (`diag.zamiar`), nie z analizy tekstu. Dziś pokój rzadko podaje tę intencję; do czasu jej uzupełnienia mimika żartu się nie włączy. To świadomy brak, nie błąd widoku;
- `read` dla `memoryView` = `POST /memory {action:'summary'}` → `{text, held}`. Odpowiedź na jej otwarte pytanie: **tak, osobny odczyt bez dopisywania tury**;
- widok pamięci zamyka się przy ukryciu karty i zmianie konta; przy STOP i alarmie ekran pamięci przechodzi w tryb „tylko usuwanie”;
- przejęte z jej przeglądu: konto przeżywa F5, stan ochrony widoczny od razu, STOP pokazuje potwierdzenie albo jego brak, brak przewijania w poziomie przy 360 px i 200% tekstu, liczniki kosztów schowane.

Mój `pamiec.html` jest ekranem roboczym do odbioru funkcji. Wygląd docelowy należy do Astry II; kontraktem jest trasa `/memory`.

## 7. Poprawki audio Astry III (`032a091b`, `check146`)

Jej `audio.patch` jest nałożony bez zmian na `one-button/sterownik.mjs`, `rozmowa.mjs`, `usta-chrome.mjs` (pliki z `37a9e981`). Jej 20 niezależnych testów przechodzi na tych plikach. Moje wcześniejsze własne poprawki tych samych pięciu błędów wycofałem, żeby nie dublować pracy. Na wierzchu są dwie moje zmiany w `sterownik.mjs`: milczenie jako odpowiedź (`silent`) i przekazanie `diag` do zapisu.

Uwaga do odbioru: jej łatka ustawia `przerywanieGlosem:true` z polem „Mam słuchawki”. Przerywanie głosem trzeba próbować osobno od przerywania przyciskiem i tylko w słuchawkach (`INSTRUKCJE.md`, krok 10).

## 8. Czego integracja nie może zgubić

- Model nie zapisuje pamięci, nie zdejmuje alarmu, nie zatwierdza planu.
- Wypowiedź o zdrowiu nie idzie do modelu ani do pamięci.
- Liczba sportowa w odpowiedzi modelu musi mieć pokrycie w danych One przekazanych w tej turze albo w słowach rozmówcy.
- Kontekst dla modelu budowany jest po filtrze konta; nie ma wspólnego indeksu.
- Limit 100 wywołań i limity dolarowe zostają; rezerwacja jest zwalniana, gdy transport odmówi lokalnie (XXI-01).
- Streszczenie rozmowy przez model (jedno wywołanie na koniec rozmowy, tylko przy żywym modelu i obu zgodach) można wyłączyć: `dusza({refleksjaModelu:false})`.

## 9. Otwarte decyzje dla integratora i Dyrektora

1. Fałszywe alarmy zdrowotne na zwrotach potocznych (`PRZED-PO.md`, punkt 7). Propozycja jest, zmiany nie ma.
2. Intencja `zart` z pokoju dla mimiki Astry II.
3. Magazyn pamięci w One (szyfrowanie, kopia, usuwanie konta).
4. Zmiany zachowania względem II: `dokumenty/ZMIANY-SPECYFIKACJI.md`.
