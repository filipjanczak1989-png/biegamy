# Brama AI: dane o zdrowiu wychodzą tylko za zgodą (24.12.2026)

Gałąź `codex/biegamy-run-prywatnosc-ai`, podstawa `main` 81b6d790. Nie scalona, nie wdrożona. Testy: `tests/blizna-645` (brama), `646` (prawdziwy kod funkcji).
Pomiar: `node tools/ai-co-wychodzi.js` (bez zgody), z `--zgoda` (ze zgodą). Pilnuje: `tools/bramka-ai.js`.

## Co się zmienia

Raport, brief dnia, plan, zrzut treningu, posiłek i przepis rozmawiają z modelem jedną drogą, przez `_shared/ai-brama.mjs`. Brama robi cztery rzeczy: pyta bazę o zgodę, przepuszcza tylko
dozwolony zakres, zamienia osobę na znacznik i czyści całe żądanie tuż przed wysłaniem.

| Funkcja | Bez zgody | Ze zgodą, tylko dane tej osoby | Nigdy |
|---|---|---|---|
| Raport trenera | plan, dystans, czas, tempo, porównanie kilometrów | tętno, sen, HRV, odczucia, ból, komentarze, rozmowa, cel, notatki trenera | imię, nazwisko, identyfikatory, zdjęcia, dane innych osób |
| Raport wołany przez zawodnika | to samo | to samo bez notatek trenera, jego briefu i dawnych raportów | jak wyżej, a do tego wszystko, co trener zapisał dla siebie |
| Brief dnia | to samo, osoby jako OS1, OS2 | jak raport, a z ankiety startowej urazy, choroby, leki i motywacja | jak wyżej, dane kandydatów (idzie sama liczba) |
| Plan | plan, dystans, czas, tempo, neutralne ograniczenie przy zgłoszonym bólu | tętno, strefy, HRV, ból z notatką, cel, rozmowa, notatki | jak wyżej, miasto, opisy pisane innym zawodnikom |
| Zrzut treningu, zdjęcie albo opis posiłku | nic nie wychodzi, odpowiedź 403 | sam obraz albo opis | konto i imię |
| Przepis | wielkość posiłku do 50 kcal i nastawienie | to samo | cel, waga, białko, trening |

- Zgłoszony ból działa zawsze. Bez zgody model dostaje samo ograniczenie, a ostrzeżenie dopisuje kod. Przy bólu na poziomie 3 plan bez zgody nie powstaje (409).
- Błąd odczytu zgody to 503. Nic wtedy nie wychodzi.
- Logi tych funkcji nie niosą danych osób. Przy błędzie zostaje rodzaj, kod i długość odpowiedzi, bez treści, imion i numerów kont. Tak samo odpowiedź na ekranie: przy nieoczekiwanym błędzie mówi, co się stało, bez cytowania danych.
- Okienko na pytania o zdrowie odpowiada stałym zdaniem przed modelem i siecią, a treści takiego pytania nie zapisuje. Wyniki narzędzi idą do modelu bez nazwisk, opisów i formy.

## Zgody

| Nr | Co obejmuje | Kto jej wymaga |
|---|---|---|
| 6 (`trener`) | raport, brief dnia i plan z danymi o zdrowiu | `generate-athlete-report`, `generate-coach-brief`, `generate-training-plan` |
| 7 (`zdjecia`) | zrzut treningu, zdjęcie albo opis posiłku | `ocr-training-screen`, `food-recognize` |

**Listy zatwierdzonych wersji są puste, więc dziś nikt nie ma tych zgód.** Zgoda na Analizę Czesława (1 i 2) mówi tylko o analizie i tu nie wystarcza.

Zgoda nr 6 mówi o wysłaniu do modelu. Czy trener może te dane zobaczyć, rozstrzyga zgoda nr 4 z gałęzi `codex/biegamy-privacy-shield`. Po scaleniu obu gałęzi raport, brief i plan ze zdrowiem
powinny wymagać obu: 6 i 4. To jedna zmiana w miejscu, w którym funkcja wybiera zakres.

Włączenie po decyzji prawnika i Filipa:

1. Potwierdzić, że numery 6 i 7 są wolne (rezerwacja 3 do 7 stoi w migracji 20261280).
2. Dopisać wersję tekstu w dwóch miejscach naraz: `ZGODY_AI` w `_shared/ai-zgody.mjs` i `ZATWIERDZONE` w `tools/bramka-ai.js`. Zmiana w jednym zatrzyma CI.
3. Zrobić kartę na wzór `js/zgoda-analizy.mjs`: zapis przez `zgody_wyraz`, wycofanie w Profilu.
4. Wdrożyć pięć funkcji z tabeli.

### Szkice tekstów, do oceny prawnika

**Nr 6, „Pomoc AI dla Twojego trenera”**

> Gdy trener przygotowuje raport, plan albo przegląd dnia, może mu w tym pomóc AI. Za Twoją zgodą wyślemy wtedy firmie Anthropic (USA) Twoje tętno, sen, HRV, odczucia, zgłoszenia bólu, komentarze
> i rozmowy z trenerem, jego notatki o Tobie oraz urazy, choroby i leki z ankiety startowej. Bez Twojego imienia i nazwiska, bez zdjęć.
> Bez zgody trener prowadzi Cię tak samo, a AI dostaje tylko plan, kilometry, czas i tempo. Zgodę wycofasz w każdej chwili w Profilu.
>
> [Zgadzam się] [Nie teraz] Więcej

**Nr 7, „Odczyt zdjęcia przez AI”**

> Żeby odczytać zrzut treningu albo posiłek, wyślemy to zdjęcie lub opis firmie Anthropic (USA). Na zrzucie z zegarka bywa tętno, a na zdjęciu wszystko, co obejmie kadr. Nie dołączamy Twojego
> imienia ani konta. Możesz też wpisać dane z ręki. Zgodę wycofasz w każdej chwili w Profilu.
>
> [Zgadzam się] [Nie teraz] Więcej

Pytania do prawnika: czy krótka karta z odnośnikiem „Więcej” spełnia wymóg zgody wyraźnej i poinformowanej, czy zgodę nr 6 dzielić na rodzaje danych, co z osobami poniżej 16 lat, jak opisać przekazanie
do USA i czy każdy raport ma być oznaczony jako przygotowany z pomocą AI.

## Co odczują ludzie, zanim powstaną karty

- Trener dostaje krótsze raporty, briefy i plany: bez tętna, samopoczucia, snu i komentarzy. Ekran trenera mówi o tym wprost.
- Zawodnik nie odczyta zrzutu treningu ani zdjęcia posiłku. Wpisze dane z ręki, komunikat to mówi.

Dlatego kolejność ma znaczenie: albo najpierw karty z zatwierdzonym tekstem, albo świadoma decyzja, że do tego czasu te dwie rzeczy nie działają.

## Czego brama nie robi

- Nie rozpozna każdego imienia w tekście pisanym przez człowieka. Imię tej osoby znika zawsze, imiona innych osób znikają, gdy są w słowniku imion albo wśród częstych zdrobnień.
- Nie ocenia treści zdjęcia. Na zrzucie może być imię albo mapa, dlatego obraz wymaga osobnej zgody.
- Nie obejmuje miejsc z drogą „wprost” na liście w `tools/bramka-ai.js`: tam nie idą dane zawodnika z bazy albo jest osobna zgoda. Powód stoi przy każdym.
- Nie zmienia tego, co już wysłano, ani umów z dostawcami.

## Wdrożenie i wycofanie (po odbiorze i zgodzie, ręką Filipa)

Push na main wdraża strony, funkcji nie. Po scaleniu, z aktualnego main, każda funkcja osobno:

```bash
for f in generate-athlete-report generate-coach-brief generate-training-plan ocr-training-screen food-recognize generate-recipe okienko okienko-v2; do
  supabase functions deploy $f --project-ref afqojgkaveykxbltxzwm --use-api
done
```

Migracji nie ma, tabela `zgody` już istnieje. Funkcje są od siebie niezależne, więc można zacząć od jednej. `generate-athlete-report` jest najmniejszym krokiem: nie zmienia ekranów zawodnika.
Wycofanie: te same polecenia z katalogu `git worktree add ../biegamy-przed-brama 81b6d790`.

## Sprawdzone

- Prawdziwy kod siedmiu wywołań na danych zmyślonych, z przechwyconym żądaniem do modelu: bez zgody żadnego pola o zdrowiu, imienia ani identyfikatora; ze zgodą tylko dane tej osoby.
- Każde narzędzie Okienka, także dopisane później, przechodzi przez test na bazie pełnej danych o zdrowiu i nazwisk (`blizna-645`, test 8).
- Każde celowe uszkodzenie bramy i funkcji ma test, który je łapie. Liczby stoją w karcie odbioru.
- Nie sprawdzano: wdrożonych wersji funkcji, produkcyjnej bazy, jakości raportów bez danych o zdrowiu w rękach trenera.
