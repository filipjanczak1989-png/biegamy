# Privacy Shield: status wdrożeń

Dwie zgody, dwa osobne pola. **Zgoda techniczna** znaczy tylko: zmiana przeszła testy i niezależny audyt kodu. **Zgoda Dyrektora na produkcję** znaczy: Dyrektor zdecydował, że zmiana ma wejść na produkcję, i podał datę. Jedna nie zastępuje drugiej.

Trailer `Bramka-zatwierdzona:` w commicie **nie jest żadną z tych zgód**. To techniczny wymóg bramki commita (bez niego CI blokuje każdy plik w `supabase/migrations/`); zapisuje powód, dla którego plik migracji znalazł się w repo. O wdrożeniu nie mówi nic.

Wypełnia: kolumnę „Audyt niezależny” audytor (nie autor zmiany), kolumnę „Zgoda Dyrektora na produkcję” wyłącznie Dyrektor. Dopóki w kolumnie Dyrektora stoi `brak`, nikt niczego nie stosuje na produkcji. Test `blizna-656` pilnuje, żeby każda migracja Privacy Shield miała tu wiersz i żeby w repo nie pojawiła się zgoda bez daty.

## Migracje

| Migracja | Co robi | Testy autora | Audyt niezależny | Zgoda Dyrektora na produkcję | Zastosowana na produkcji |
|---|---|---|---|---|---|
| 20261290 | usunięcie konta kasuje dane społeczności. WSTRZYMANA: dubluje `one/naprawa-usuwania/`, nie stosować obu | lokalna baza: zielone | brak | brak | nie |
| 20261291 | zgoda nr 4: infrastruktura, niczego nie odbiera | lokalna baza: zielone | brak | brak | nie |
| 20261292 | trener czyta wellness i injuries tylko za zgodą nr 4 (odbiera dostęp) | lokalna baza: zielone | brak | brak | nie |
| 20261293 | kilometry akcji zostają po usunięciu konta, zapis na bieg traci imię | lokalna baza: zielone | brak | brak | nie |
| 20261294 | retencja: lista terminów, wszystkie wyłączone | lokalna baza: zielone | brak | brak | nie |

Kolejność, gdy przyjdą zgody: 20261290 i 20261293 są od siebie niezależne (różne kotwice w `delete_my_account`, sprawdzone razem testem `blizna-657` w obu kolejnościach); 20261291 przed 20261292; 20261292 dopiero po zebraniu zgód; 20261294 w dowolnej chwili.

## Stan po decyzji „Operation One” (24.12.2026)

Rozbudowa starego BiegaMy.run jest wstrzymana. Z tej gałęzi do starej aplikacji mogą trafić wyłącznie poprawki potwierdzonych krytycznych luk, każda po osobnym odbiorze i zgodzie Dyrektora. Podział: `one-przekazanie.md`. Migracje 20261291, 20261292 i 20261294 oraz moduły eksportu i karty zgody **nie są** takimi poprawkami i zostają na gałęzi jako materiał dla One.

## Decyzje poza migracjami

| Sprawa | Stan techniczny | Zgoda Dyrektora |
|---|---|---|
| tekst karty zgody nr 4 („trener-zdrowie-1”) | szkic w `js/zgoda-trenera.mjs`, moduł odmawia zapisu zgody | brak |
| podpięcie karty zgody nr 4 do stron | niepodpięta | brak |
| podpięcie eksportu danych do Ustawień | niepodpięty | brak |
| włączenie poszczególnych terminów retencji | wszystkie wyłączone | brak |
| harmonogram `retencja-doba` | nie założony | brak |
| wariant usuwania komentarzy (A, B albo C) | kod dziś odpowiada wariantowi A | brak |
| deklaracja sponsora przy usunięciu konta (wariant S1 albo S2) | kod dziś odpowiada S1 | brak |
| scalenie gałęzi `codex/biegamy-run-prywatnosc-ai` | testy tej gałęzi zielone, cztery uwagi rozliczone | brak |

## Jak Dyrektor zapisuje zgodę

W kolumnie „Zgoda Dyrektora na produkcję” wpisać `tak, RRRR-MM-DD` i zrobić z tego osobny commit albo przekazać decyzję w rozmowie; wtedy wpis robi agent, cytując wiadomość Dyrektora w treści commita. Wpis `tak` bez daty jest odrzucany przez test.
